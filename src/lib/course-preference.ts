import { useSyncExternalStore } from "react";
import { DEFAULT_UNIT, isUnitId } from "@/content/units";
import type { UnitId } from "@/content/types";
import type { CustomListKind } from "@/content/custom-list";
import { readScoped, writeScoped } from "./current-user";
import { legacyChapterToUnit } from "./legacy-units";

const UNIT_KEY = "unit";
const LEGACY_CHAPTER_KEY = "learndutch.chapter";
const LEGACY_UNIT_KEY = "learndutch.unit";
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((callback) => callback());
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function legacyUnit(): UnitId | null {
  try {
    const fromScoped = legacyChapterToUnit(readScoped("chapter"));
    if (fromScoped) return fromScoped;
    const fromChapter = legacyChapterToUnit(localStorage.getItem(LEGACY_CHAPTER_KEY));
    if (fromChapter) return fromChapter;
    const stored = localStorage.getItem(LEGACY_UNIT_KEY);
    return isUnitId(stored) ? stored : null;
  } catch {
    return null;
  }
}

function getUnit(): UnitId {
  const stored = readScoped(UNIT_KEY);
  if (isUnitId(stored)) return stored;
  return legacyUnit() ?? DEFAULT_UNIT;
}

function setUnit(id: UnitId) {
  writeScoped(UNIT_KEY, id);
  notify();
}

export function useCoursePreference(): [UnitId, (id: UnitId) => void] {
  const unit = useSyncExternalStore(subscribe, getUnit, () => DEFAULT_UNIT);
  return [unit, setUnit];
}

function listKey(kind: CustomListKind): string {
  return `list-${kind}`;
}

function getList(kind: CustomListKind): string {
  return readScoped(listKey(kind)) ?? "builtin";
}

function setList(kind: CustomListKind, id: string) {
  writeScoped(listKey(kind), id);
  notify();
}

/** Selected verb/preposition list. `"builtin"` means the curated list. */
export function useListPreference(kind: CustomListKind): [string, (id: string) => void] {
  const id = useSyncExternalStore(
    subscribe,
    () => getList(kind),
    () => "builtin",
  );
  return [id, (next: string) => setList(kind, next)];
}
