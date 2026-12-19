import Dexie, { type Table } from "dexie";
import { vocab, type VocabCard } from "@/content/vocab";
import type { UnitId } from "@/content/types";
import type { Lesson } from "@/content/grammar";
import type { CustomList, CustomListKind } from "@/content/custom-list";
import type { Localized } from "@/i18n/locales";
import { newId } from "./snapshot";
import { activeUserId } from "./current-user";
import { legacyChapterToUnit } from "./legacy-units";

export type CardProgress = {
  id: string;
  ease: number;
  interval: number;
  reps: number;
  due: number;
  lastReviewed: number;
};

export type Activity = { date: string; count: number };

export type QuizResult = { id?: number; uid: string; at: number; score: number; total: number };

export type WritingAttempt = { id?: number; uid: string; at: number; input: string; feedback: string };

export type ChatMessage = { role: "user" | "assistant"; content: string };

export type Conversation = { id?: number; uid: string; at: number; updatedAt?: number; messages: ChatMessage[] };

export type LessonProgress = { id: string; score: number; total: number; completedAt: number };

export type ReadingQuestion = {
  question: string;
  options: string[];
  answer: number;
  explanation: Localized<string>;
};

export type Reading = {
  id: string;
  unit: UnitId;
  title: string;
  text: string;
  questions: ReadingQuestion[];
};

export type ReadingProgress = { id: string; score: number; total: number; completedAt: number };

/** Tombstone so a deletion of a custom list also propagates through sync. */
export type DeletedCustomList = { id: string; deletedAt: number };

export class LearnDutchDB extends Dexie {
  cards!: Table<CardProgress, string>;
  activity!: Table<Activity, string>;
  quizResults!: Table<QuizResult, number>;
  writings!: Table<WritingAttempt, number>;
  conversations!: Table<Conversation, number>;
  generatedCards!: Table<VocabCard, string>;
  generatedLessons!: Table<Lesson, string>;
  lessonProgress!: Table<LessonProgress, string>;
  readings!: Table<Reading, string>;
  readingProgress!: Table<ReadingProgress, string>;
  customLists!: Table<CustomList, string>;
  deletedCustomLists!: Table<DeletedCustomList, string>;

  constructor(name = "learndutch") {
    super(name);
    this.version(1).stores({
      cards: "id, due",
      activity: "date",
      quizResults: "++id, at",
      writings: "++id, at",
      conversations: "++id, at",
    });
    this.version(2).stores({
      generatedCards: "id, deck",
    });
    this.version(3).stores({
      generatedLessons: "id, chapter",
    });
    this.version(4).stores({
      lessonProgress: "id",
    });
    this.version(5).stores({
      readings: "id, chapter",
      readingProgress: "id",
    });
    this.version(6)
      .stores({
        quizResults: "++id, at, &uid",
        writings: "++id, at, &uid",
        conversations: "++id, at, &uid",
      })
      .upgrade(async (tx) => {
        for (const name of ["quizResults", "writings", "conversations"] as const) {
          await tx
            .table(name)
            .toCollection()
            .modify((row: { uid?: string }) => {
              if (!row.uid) row.uid = newId();
            });
        }
      });
    // Chapters became CEFR units. Old rows are mapped to the closest unit so
    // existing progress stays visible after the upgrade.
    this.version(7)
      .stores({
        generatedLessons: "id, unit",
        readings: "id, unit",
        customLists: "id, kind, updatedAt",
        deletedCustomLists: "id",
      })
      .upgrade(async (tx) => {
        for (const name of ["generatedLessons", "readings"] as const) {
          await tx
            .table(name)
            .toCollection()
            .modify((row: { chapter?: string; unit?: string }) => {
              if (!row.unit && row.chapter) {
                const mapped = legacyChapterToUnit(row.chapter);
                if (mapped) row.unit = mapped;
                delete row.chapter;
              }
            });
        }
        await tx
          .table("generatedCards")
          .toCollection()
          .modify((row: { deck?: string }) => {
            const mapped = legacyChapterToUnit(row.deck);
            if (mapped) row.deck = mapped;
          });
      });
  }
}

export async function loadVocab(): Promise<VocabCard[]> {
  return [...vocab, ...(await getDb().generatedCards.toArray())];
}

export async function loadGeneratedLessons(unit: UnitId): Promise<Lesson[]> {
  return getDb().generatedLessons.where("unit").equals(unit).toArray();
}

export async function loadLessonProgress(): Promise<Record<string, LessonProgress>> {
  const rows = await getDb().lessonProgress.toArray();
  return Object.fromEntries(rows.map((r) => [r.id, r]));
}

export async function loadReadings(unit: UnitId): Promise<Reading[]> {
  return getDb().readings.where("unit").equals(unit).reverse().toArray();
}

export async function loadReadingProgress(): Promise<Record<string, ReadingProgress>> {
  const rows = await getDb().readingProgress.toArray();
  return Object.fromEntries(rows.map((r) => [r.id, r]));
}

export async function loadCustomLists(kind?: CustomListKind): Promise<CustomList[]> {
  const table = getDb().customLists;
  const rows = kind ? await table.where("kind").equals(kind).toArray() : await table.toArray();
  return rows.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function loadCustomList(id: string): Promise<CustomList | undefined> {
  if (id === "builtin") return undefined;
  return getDb().customLists.get(id);
}

export async function deleteCustomList(id: string): Promise<void> {
  const db = getDb();
  const deletedAt = Date.now();
  await db.transaction("rw", db.customLists, db.deletedCustomLists, async () => {
    await db.customLists.delete(id);
    await db.deletedCustomLists.put({ id, deletedAt });
  });
}

let instance: LearnDutchDB | undefined;
let instanceName: string | undefined;

/** Dedicated local database for guest mode (never synced to the server). */
export const GUEST_DB = "learndutch-anonymous";

/**
 * Opens the database for the signed-in account, or the guest database when
 * signed out. Each account gets its own IndexedDB, so two people sharing a
 * device can never see each other's progress (and the sync merge cannot copy
 * one user's history into another's). The guest database is separate from the
 * legacy `learndutch` database that backup import reads manually.
 */
export function getDb(): LearnDutchDB {
  if (typeof window === "undefined") {
    throw new Error("IndexedDB is only available in the browser");
  }
  const id = activeUserId();
  const name = id ? `learndutch-${id}` : GUEST_DB;
  if (!instance || instanceName !== name) {
    instance = new LearnDutchDB(name);
    instanceName = name;
  }
  return instance;
}

export function todayKey(d = new Date()): string {
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

export async function logActivity(n = 1): Promise<void> {
  const db = getDb();
  const key = todayKey();
  await db.transaction("rw", db.activity, async () => {
    const row = await db.activity.get(key);
    await db.activity.put({ date: key, count: (row?.count ?? 0) + n });
  });
}

export async function getTodayCount(): Promise<number> {
  const row = await getDb().activity.get(todayKey());
  return row?.count ?? 0;
}

export async function getStreak(): Promise<number> {
  const rows = await getDb().activity.toArray();
  const days = new Set(rows.filter((r) => r.count > 0).map((r) => r.date));
  const d = new Date();
  if (!days.has(todayKey(d))) d.setDate(d.getDate() - 1);
  let streak = 0;
  while (days.has(todayKey(d))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}
