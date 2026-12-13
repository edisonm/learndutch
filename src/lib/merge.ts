import type { Conversation } from "./db";
import {
  conversationIsNewer,
  type Snapshot,
} from "./snapshot";

function mergeByKey<T>(
  a: T[],
  b: T[],
  key: (row: T) => string,
  isNewer: (incoming: T, current: T) => boolean,
): T[] {
  const map = new Map<string, T>();
  for (const row of a) map.set(key(row), row);
  for (const row of b) {
    const k = key(row);
    const current = map.get(k);
    if (!current || isNewer(row, current)) map.set(k, row);
  }
  return [...map.values()].sort((x, y) => key(x).localeCompare(key(y)));
}

function mergeMax<T>(a: T[], b: T[], key: (row: T) => string, value: (row: T) => number): T[] {
  return mergeByKey(a, b, key, (incoming, current) => value(incoming) > value(current));
}

/**
 * Combines two snapshots row by row. `server` wins ties except where a row
 * carries a timestamp that can decide which copy is newer; `local` wins the
 * (UI-only) locale preference.
 */
export function mergeSnapshots(server: Snapshot, local: Snapshot): Snapshot {
  const deletedCustomLists = mergeByKey(
    server.deletedCustomLists,
    local.deletedCustomLists,
    (row) => row.id,
    (incoming, current) => incoming.deletedAt > current.deletedAt,
  );
  const deletedListAt = new Map(deletedCustomLists.map((row) => [row.id, row.deletedAt]));
  const customLists = mergeByKey(
    server.customLists,
    local.customLists,
    (row) => row.id,
    (incoming, current) => incoming.updatedAt > current.updatedAt,
  ).filter((row) => row.updatedAt > (deletedListAt.get(row.id) ?? 0));

  return {
    cards: mergeMax(server.cards, local.cards, (row) => row.id, (row) => row.lastReviewed),
    activity: mergeMax(server.activity, local.activity, (row) => row.date, (row) => row.count),
    quizResults: mergeByKey(server.quizResults, local.quizResults, (row) => row.uid, (a, b) => a.at > b.at),
    writings: mergeByKey(server.writings, local.writings, (row) => row.uid, (a, b) => a.at > b.at),
    conversations: mergeByKey<Conversation>(
      server.conversations,
      local.conversations,
      (row) => row.uid,
      conversationIsNewer,
    ),
    generatedCards: mergeByKey(server.generatedCards, local.generatedCards, (row) => row.id, () => false),
    generatedLessons: mergeByKey(server.generatedLessons, local.generatedLessons, (row) => row.id, () => false),
    lessonProgress: mergeMax(
      server.lessonProgress,
      local.lessonProgress,
      (row) => row.id,
      (row) => row.completedAt,
    ),
    readings: mergeByKey(server.readings, local.readings, (row) => row.id, () => false),
    readingProgress: mergeMax(
      server.readingProgress,
      local.readingProgress,
      (row) => row.id,
      (row) => row.completedAt,
    ),
    customLists,
    deletedCustomLists,
    locale: local.locale ?? server.locale,
  };
}
