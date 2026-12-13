import type { Localized } from "@/i18n/locales";

/** The progression bands shown in the course picker. */
export type BandId = "a0-a1" | "a1-a2" | "a2-b1" | "b1-b2";

export type CefrLevel = "A1" | "A2" | "B1" | "B2";

/** Unit ids look like `a2-b1-03`. */
export type UnitId = `${BandId}-${string}`;

/**
 * A unit is one themed step inside a band. It is the replacement for the old
 * chapter model: units are ordered by CEFR progression, not by a textbook.
 */
export type Unit = {
  id: UnitId;
  band: BandId;
  /** Target level of the unit. */
  level: CefrLevel;
  /** Position within the band, starting at 1. */
  number: number;
  title: Localized<string>;
  summary: Localized<string>;
  /** Short, original "can do" statements for this unit. */
  canDo: Localized<string>[];
  /** Grammar topics that the lessons and AI generator may cover. */
  grammar: string[];
  /** Situations used for generated reading and conversation practice. */
  situations: string[];
};
