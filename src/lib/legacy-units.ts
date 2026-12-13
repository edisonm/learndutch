import type { UnitId } from "@/content/types";

/**
 * Mapping from the old chapter ids to the closest unit in the new CEFR
 * curriculum. Used once when upgrading stored progress and generated content.
 */
export const LEGACY_CHAPTER_UNIT: Record<string, UnitId> = {
  ch01: "a2-b1-01",
  ch02: "a2-b1-03",
  ch03: "a2-b1-07",
  ch04: "a2-b1-06",
  ch05: "a2-b1-04",
  ch06: "a2-b1-05",
  ch07: "a2-b1-05",
  ch08: "a2-b1-08",
  ch09: "a2-b1-09",
  ch10: "a2-b1-10",
  ch11: "b1-b2-02",
};

export function legacyChapterToUnit(value: string | null | undefined): UnitId | undefined {
  return value ? LEGACY_CHAPTER_UNIT[value] : undefined;
}
