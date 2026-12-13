import type { Localized } from "@/i18n/locales";
import type { PrepositionCombination } from "./prepositions";
import type { Verb } from "./verbs";

export type CustomListKind = "verbs" | "prepositions";

export type CustomListItem = Verb | PrepositionCombination;

/**
 * A user-owned list of verbs or preposition combinations.
 *
 * Custom lists are personal practice material. They are stored with the rest
 * of the account data and are not part of the project's CC BY-SA content.
 */
export type CustomList = {
  id: string;
  name: string;
  kind: CustomListKind;
  description?: string;
  items: CustomListItem[];
  createdAt: number;
  updatedAt: number;
};

export const CUSTOM_LIST_FORMAT = "learndutch-list";
export const CUSTOM_LIST_VERSION = 1;
const MAX_ITEMS = 1000;
const MAX_NAME = 120;
const MAX_TEXT = 400;

export type CustomListImport = {
  name: string;
  kind: CustomListKind;
  description?: string;
  items: CustomListItem[];
};

export type ParseResult = { ok: true; value: CustomListImport } | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown, max = MAX_TEXT): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > max) return null;
  return trimmed;
}

function textList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => text(item)).filter((item): item is string => item !== null);
  }
  if (typeof value === "string") {
    return value
      .split("/")
      .map((item) => text(item))
      .filter((item): item is string => item !== null);
  }
  return [];
}

function gloss(value: unknown, fallbackNl?: string): Localized<string> | null {
  if (!isRecord(value)) return null;
  const en = text(value.en);
  const es = text(value.es);
  if (!en || !es) return null;
  const nl = text(value.nl) ?? fallbackNl ?? null;
  if (!nl) return null;
  return { en, es, nl };
}

function simpleGloss(value: unknown): { en: string; es: string } | null {
  if (!isRecord(value)) return null;
  const en = text(value.en);
  const es = text(value.es);
  if (!en || !es) return null;
  return { en, es };
}

export function normalizeVerb(value: unknown): Verb | null {
  if (!isRecord(value)) return null;
  const infinitive = text(value.infinitive, 80);
  const participle = text(value.participle, 80);
  const itemGloss = simpleGloss(value.gloss);
  if (!infinitive || !participle || !itemGloss) return null;

  const past = textList(value.past);
  const pastPlural = textList(value.pastPlural);
  if (past.length === 0 || pastPlural.length === 0) return null;

  const rawAux = textList(value.aux);
  const aux = rawAux.filter((a): a is "hebben" | "zijn" => a === "hebben" || a === "zijn");
  if (aux.length === 0) return null;

  return {
    infinitive,
    past,
    pastPlural,
    aux,
    participle,
    gloss: { en: itemGloss.en, es: itemGloss.es },
    source: "user",
  };
}

export function normalizePreposition(value: unknown): PrepositionCombination | null {
  if (!isRecord(value)) return null;
  const combination = text(value.combination, 120);
  if (!combination) return null;
  const itemGloss = gloss(value.gloss, combination);
  if (!itemGloss) return null;

  const prepositions = textList(value.prepositions).map((p) => p.toLowerCase());
  if (prepositions.length === 0) return null;

  const rawSentences = Array.isArray(value.sentences) ? value.sentences : [];
  const sentences = rawSentences
    .map((entry) => {
      if (!isRecord(entry)) return null;
      const prompt = text(entry.prompt);
      const accepted = textList(entry.accepted).map((p) => p.toLowerCase());
      const translation = isRecord(entry.translation)
        ? { en: text(entry.translation.en) ?? "", es: text(entry.translation.es) ?? "" }
        : { en: "", es: "" };
      if (!prompt || accepted.length === 0) return null;
      return { prompt, accepted, translation };
    })
    .filter((s): s is PrepositionCombination["sentences"][number] => s !== null);

  if (sentences.length === 0) return null;

  const id =
    text(value.id, 120) ??
    `user-${combination.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")}`;

  return {
    id,
    combination,
    gloss: itemGloss,
    prepositions,
    sentences,
    source: "user",
  };
}

function normalizeItem(kind: CustomListKind, value: unknown): CustomListItem | null {
  return kind === "verbs" ? normalizeVerb(value) : normalizePreposition(value);
}

export function parseListFile(value: unknown): ParseResult {
  if (!isRecord(value)) return { ok: false, error: "The file is not a JSON object." };
  if (value.format !== CUSTOM_LIST_FORMAT) {
    return { ok: false, error: `Unknown list format. Expected "${CUSTOM_LIST_FORMAT}".` };
  }
  if (value.version !== CUSTOM_LIST_VERSION) {
    return { ok: false, error: `Unsupported list version. Expected ${CUSTOM_LIST_VERSION}.` };
  }
  if (value.kind !== "verbs" && value.kind !== "prepositions") {
    return { ok: false, error: "The list kind must be \"verbs\" or \"prepositions\"." };
  }
  const name = text(value.name, MAX_NAME);
  if (!name) return { ok: false, error: "The list needs a name." };
  if (!Array.isArray(value.items)) return { ok: false, error: "The list needs an items array." };
  if (value.items.length === 0 || value.items.length > MAX_ITEMS) {
    return { ok: false, error: `The list must contain between 1 and ${MAX_ITEMS} items.` };
  }

  const kind = value.kind;
  const items = value.items.map((item) => normalizeItem(kind, item)).filter((item): item is CustomListItem => item !== null);
  if (items.length === 0) {
    return { ok: false, error: "No valid items were found. Check the required fields." };
  }

  const description = text(value.description, MAX_NAME) ?? undefined;
  return {
    ok: true,
    value: { name, kind, description, items },
  };
}

/** Parses the simple spreadsheet format for verbs. */
export function parseVerbCsv(textValue: string, name = "Imported verbs"): ParseResult {
  const lines = textValue
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"));
  if (lines.length < 2) {
    return { ok: false, error: "The file needs a header row and at least one verb." };
  }

  const delimiter = lines[0].includes("\t") ? "\t" : lines[0].includes(";") ? ";" : ",";
  const header = lines[0].split(delimiter).map((h) => h.trim().toLowerCase());
  const index = (key: string) => header.indexOf(key);
  const required = ["infinitive", "past", "pastplural", "aux", "participle", "en", "es"];
  const missing = required.filter((key) => index(key) === -1);
  if (missing.length > 0) {
    return { ok: false, error: `Missing columns: ${missing.join(", ")}.` };
  }

  const items: Verb[] = [];
  for (const line of lines.slice(1)) {
    const cells = line.split(delimiter);
    const get = (key: string) => cells[index(key)]?.trim() ?? "";
    const verb = normalizeVerb({
      infinitive: get("infinitive"),
      past: get("past"),
      pastPlural: get("pastplural"),
      aux: get("aux"),
      participle: get("participle"),
      gloss: { en: get("en"), es: get("es") },
    });
    if (verb) items.push(verb);
  }

  if (items.length === 0) {
    return { ok: false, error: "No valid verbs were found. Check the columns and values." };
  }
  return { ok: true, value: { name: text(name, MAX_NAME) ?? "Imported verbs", kind: "verbs", items } };
}

export function buildListFile(list: CustomList): Record<string, unknown> {
  return {
    format: CUSTOM_LIST_FORMAT,
    version: CUSTOM_LIST_VERSION,
    kind: list.kind,
    name: list.name,
    ...(list.description ? { description: list.description } : {}),
    items: list.items,
  };
}

function csvCell(value: string): string {
  return /[",\n\r]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

/** Serialises a verb list to the same CSV format that import accepts. */
export function buildVerbCsv(list: CustomList): string {
  const header = "infinitive,past,pastPlural,aux,participle,en,es";
  const rows = (list.items as Verb[]).map((verb) =>
    [
      verb.infinitive,
      verb.past.join("/"),
      verb.pastPlural.join("/"),
      verb.aux.join("/"),
      verb.participle,
      verb.gloss.en,
      verb.gloss.es,
    ]
      .map(csvCell)
      .join(","),
  );
  return [header, ...rows].join("\n") + "\n";
}

export function newListId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `list-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
