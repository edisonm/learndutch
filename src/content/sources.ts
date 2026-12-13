/**
 * Provenance for the learning content that ships with the app.
 *
 * The project's own content is licensed CC BY-SA 4.0. Third-party sources keep
 * their own licences and are listed in THIRD_PARTY_NOTICES.md.
 */

export type SourceKind = "original" | "open" | "public-domain" | "user";

export type ContentSource = {
  id: string;
  kind: SourceKind;
  title: string;
  url?: string;
  license: string;
  attribution?: string;
  notes?: string;
};

export const sources: ContentSource[] = [
  {
    id: "original",
    kind: "original",
    title: "Original LearnDutch curriculum and exercises",
    license: "CC BY-SA 4.0",
    attribution: "Edison Mera and contributors",
    notes:
      "Unit structure, can-do statements, vocabulary selections, grammar lessons and example sentences written for this project.",
  },
  {
    id: "cefr",
    kind: "open",
    title: "Common European Framework of Reference for Languages (CEFR)",
    url: "https://www.coe.int/en/web/common-european-framework-reference-languages",
    license: "Council of Europe copyright; level labels used descriptively",
    attribution: "Council of Europe",
    notes:
      "Only the level labels A1, A2, B1 and B2 are used. The official descriptor tables are not reproduced.",
  },
  {
    id: "wiktionary",
    kind: "open",
    title: "Wiktionary",
    url: "https://en.wiktionary.org/",
    license: "CC BY-SA 4.0",
    notes: "Used to verify spelling and principal parts of Dutch verbs.",
  },
  {
    id: "opentaal",
    kind: "open",
    title: "OpenTaal Dutch word list",
    url: "https://github.com/OpenTaal/opentaal-wordlist",
    license: "BSD-3-Clause / CC BY 3.0",
    notes: "Optional cross-check for official Dutch spelling.",
  },
  {
    id: "tatoeba",
    kind: "open",
    title: "Tatoeba",
    url: "https://tatoeba.org/",
    license: "CC BY 2.0 FR (some sentences CC0)",
    notes: "Optional source of additional example sentences; individual authors must be credited.",
  },
];

export function sourceById(id: string): ContentSource | undefined {
  return sources.find((source) => source.id === id);
}
