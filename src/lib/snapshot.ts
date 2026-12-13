import type { VocabCard } from "@/content/vocab";
import type { Lesson } from "@/content/grammar";
import type { CustomList } from "@/content/custom-list";
import { isLocale, type Locale } from "@/i18n/locales";
import type {
  Activity,
  CardProgress,
  Conversation,
  DeletedCustomList,
  LessonProgress,
  QuizResult,
  Reading,
  ReadingProgress,
  WritingAttempt,
} from "./db";

/** The part of the local database that is backed up and synced. */
export type Snapshot = {
  cards: CardProgress[];
  activity: Activity[];
  quizResults: QuizResult[];
  writings: WritingAttempt[];
  conversations: Conversation[];
  generatedCards: VocabCard[];
  generatedLessons: Lesson[];
  lessonProgress: LessonProgress[];
  readings: Reading[];
  readingProgress: ReadingProgress[];
  customLists: CustomList[];
  deletedCustomLists: DeletedCustomList[];
  locale?: Locale;
};

export const SNAPSHOT_ARRAY_KEYS = [
  "cards",
  "activity",
  "quizResults",
  "writings",
  "conversations",
  "generatedCards",
  "generatedLessons",
  "lessonProgress",
  "readings",
  "readingProgress",
  "customLists",
  "deletedCustomLists",
] as const;

export type SnapshotArrayKey = (typeof SNAPSHOT_ARRAY_KEYS)[number];

export function emptySnapshot(): Snapshot {
  return {
    cards: [],
    activity: [],
    quizResults: [],
    writings: [],
    conversations: [],
    generatedCards: [],
    generatedLessons: [],
    lessonProgress: [],
    readings: [],
    readingProgress: [],
    customLists: [],
    deletedCustomLists: [],
  };
}

/** Stable id for records that use an auto-incrementing local key. */
export function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function conversationIsNewer(a: Conversation, b: Conversation): boolean {
  if (a.messages.length !== b.messages.length) return a.messages.length > b.messages.length;
  return (a.updatedAt ?? a.at) > (b.updatedAt ?? b.at);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Validates an untrusted snapshot (from the server or a backup file) and
 * fills in missing `uid` values for tables that use local auto-increment ids.
 */
export function sanitizeSnapshot(value: unknown): Snapshot | null {
  if (!isRecord(value)) return null;

  const rows = emptySnapshot() as unknown as Record<SnapshotArrayKey, unknown[]>;
  for (const key of SNAPSHOT_ARRAY_KEYS) {
    const list = value[key];
    if (list === undefined) continue;
    if (!Array.isArray(list)) return null;
    rows[key] = list.filter(isRecord);
  }

  const snapshot = rows as unknown as Snapshot;
  for (const row of snapshot.quizResults) row.uid ||= newId();
  for (const row of snapshot.writings) row.uid ||= newId();
  for (const row of snapshot.conversations) row.uid ||= newId();
  snapshot.customLists = snapshot.customLists.filter(
    (row) =>
      typeof row.id === "string" &&
      row.id.length > 0 &&
      row.id.length <= 100 &&
      typeof row.name === "string" &&
      row.name.trim().length > 0 &&
      row.name.length <= 120 &&
      (row.kind === "verbs" || row.kind === "prepositions") &&
      Array.isArray(row.items) &&
      typeof row.createdAt === "number" &&
      typeof row.updatedAt === "number",
  );
  snapshot.deletedCustomLists = snapshot.deletedCustomLists.filter(
    (row) => typeof row.id === "string" && row.id.length > 0 && typeof row.deletedAt === "number",
  );

  if (typeof value.locale === "string" && isLocale(value.locale)) {
    snapshot.locale = value.locale;
  }
  return snapshot;
}
