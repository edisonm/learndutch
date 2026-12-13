import type { Table } from "dexie";
import type { Locale } from "@/i18n/locales";
import { getDb } from "./db";
import { conversationIsNewer, sanitizeSnapshot, type Snapshot } from "./snapshot";

export const BACKUP_FORMAT = "learndutch-backup";
export const BACKUP_VERSION = 2;
/** Version 1 had no custom lists; it is still accepted on import. */
const SUPPORTED_VERSIONS = [1, BACKUP_VERSION];

export type BackupFile = Snapshot & {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  exportedAt: string;
  locale: Locale;
};

/** Reads the whole local database into a serialisable snapshot. */
export async function readSnapshot(): Promise<Snapshot> {
  const db = getDb();
  const [
    cards,
    activity,
    quizResults,
    writings,
    conversations,
    generatedCards,
    generatedLessons,
    lessonProgress,
    readings,
    readingProgress,
    customLists,
    deletedCustomLists,
  ] = await Promise.all([
    db.cards.toArray(),
    db.activity.toArray(),
    db.quizResults.toArray(),
    db.writings.toArray(),
    db.conversations.toArray(),
    db.generatedCards.toArray(),
    db.generatedLessons.toArray(),
    db.lessonProgress.toArray(),
    db.readings.toArray(),
    db.readingProgress.toArray(),
    db.customLists.toArray(),
    db.deletedCustomLists.toArray(),
  ]);

  return {
    cards,
    activity,
    quizResults,
    writings,
    conversations,
    generatedCards,
    generatedLessons,
    lessonProgress,
    readings,
    readingProgress,
    customLists,
    deletedCustomLists,
  };
}

/** Merges a snapshot into the local database, keeping local auto-increment ids. */
export async function applySnapshot(snapshot: Snapshot): Promise<void> {
  const db = getDb();
  await db.transaction(
    "rw",
    [
      db.cards,
      db.activity,
      db.quizResults,
      db.writings,
      db.conversations,
      db.generatedCards,
      db.generatedLessons,
      db.lessonProgress,
      db.readings,
      db.readingProgress,
      db.customLists,
      db.deletedCustomLists,
    ],
    async () => {
      await db.cards.bulkPut(snapshot.cards);
      await db.activity.bulkPut(snapshot.activity);
      await db.generatedCards.bulkPut(snapshot.generatedCards);
      await db.generatedLessons.bulkPut(snapshot.generatedLessons);
      await db.lessonProgress.bulkPut(snapshot.lessonProgress);
      await db.readings.bulkPut(snapshot.readings);
      await db.readingProgress.bulkPut(snapshot.readingProgress);
      await db.customLists.bulkPut(snapshot.customLists);
      await db.deletedCustomLists.bulkPut(snapshot.deletedCustomLists);
      for (const tombstone of snapshot.deletedCustomLists) {
        const existing = await db.customLists.get(tombstone.id);
        if (existing && existing.updatedAt <= tombstone.deletedAt) {
          await db.customLists.delete(tombstone.id);
        }
      }
      await upsertByUid(db.quizResults, snapshot.quizResults, (a, b) => a.at > b.at);
      await upsertByUid(db.writings, snapshot.writings, (a, b) => a.at > b.at);
      await upsertByUid(db.conversations, snapshot.conversations, conversationIsNewer);
    },
  );
}

async function upsertByUid<T extends { id?: number; uid: string }>(
  table: Table<T, number>,
  rows: T[],
  isNewer: (incoming: T, current: T) => boolean,
): Promise<void> {
  if (rows.length === 0) return;
  const current = new Map((await table.toArray()).map((row) => [row.uid, row]));
  for (const row of rows) {
    const existing = current.get(row.uid);
    if (!existing) {
      const copy = { ...row };
      delete copy.id;
      await table.add(copy);
    } else if (isNewer(row, existing)) {
      await table.put({ ...row, id: existing.id });
    }
  }
}

export function buildBackup(snapshot: Snapshot, locale: Locale): BackupFile {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    ...snapshot,
    locale,
  };
}

export function parseBackup(value: unknown): Snapshot | null {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  if (record.format !== BACKUP_FORMAT) return null;
  if (typeof record.version !== "number" || !SUPPORTED_VERSIONS.includes(record.version)) return null;
  return sanitizeSnapshot(record);
}
