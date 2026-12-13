import { applySnapshot } from "./backup";
import { LearnDutchDB } from "./db";
import type { Snapshot } from "./snapshot";

/** The pre-multi-user database, still present on browsers used before the upgrade. */
const LEGACY_DB = "learndutch";

/** Whether a legacy single-user database with data exists on this browser. */
export async function legacyDataExists(): Promise<boolean> {
  if (typeof window === "undefined" || !("databases" in indexedDB)) return false;
  try {
    const names = (await indexedDB.databases()).map((entry) => entry.name);
    if (!names.includes(LEGACY_DB)) return false;
  } catch {
    return false;
  }

  const db = new LearnDutchDB(LEGACY_DB);
  try {
    const counts = await Promise.all([
      db.cards.count(),
      db.activity.count(),
      db.quizResults.count(),
      db.writings.count(),
      db.conversations.count(),
      db.generatedCards.count(),
      db.generatedLessons.count(),
      db.lessonProgress.count(),
      db.readings.count(),
      db.readingProgress.count(),
      db.customLists.count(),
      db.deletedCustomLists.count(),
    ]);
    return counts.some((count) => count > 0);
  } catch {
    return false;
  } finally {
    db.close();
  }
}

async function readLegacySnapshot(): Promise<Snapshot> {
  const legacy = new LearnDutchDB(LEGACY_DB);
  try {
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
      legacy.cards.toArray(),
      legacy.activity.toArray(),
      legacy.quizResults.toArray(),
      legacy.writings.toArray(),
      legacy.conversations.toArray(),
      legacy.generatedCards.toArray(),
      legacy.generatedLessons.toArray(),
      legacy.lessonProgress.toArray(),
      legacy.readings.toArray(),
      legacy.readingProgress.toArray(),
      legacy.customLists.toArray(),
      legacy.deletedCustomLists.toArray(),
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
  } finally {
    legacy.close();
  }
}

/**
 * Copies the pre-upgrade local database into the signed-in account's database.
 * It is deliberately manual: on a shared device an automatic import would give
 * the second user the first user's history.
 */
export async function importLegacyData(): Promise<boolean> {
  if (!(await legacyDataExists())) return false;

  const snapshot = await readLegacySnapshot();
  await applySnapshot(snapshot);
  return true;
}

/** Deletes the legacy database after a successful import. */
export async function deleteLegacyData(): Promise<void> {
  if (!(await legacyDataExists())) return;
  await new Promise<void>((resolve) => {
    const request = indexedDB.deleteDatabase(LEGACY_DB);
    request.onsuccess = () => resolve();
    request.onerror = () => resolve();
    request.onblocked = () => resolve();
  });
}
