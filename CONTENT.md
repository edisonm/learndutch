# Learning content

This document explains where the learning content comes from, how it is
organised, and how to add to it.

## Licence

All learning content in this repository is licensed under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The source
code is MIT-licensed. See [`LICENSE`](LICENSE) and
[`LICENSE-CONTENT`](LICENSE-CONTENT).

## Provenance

The curriculum, unit descriptions, can-do statements, grammar explanations,
example sentences and vocabulary selections were written for this project. No
text is copied or adapted from a published course book.

Individual content items carry a `source` marker:

| Marker | Meaning |
| --- | --- |
| `original` | Written for this project (CC BY-SA 4.0). |
| `user` | Imported by a user; private to that account, not part of the open content. |
| `ai` | Generated at runtime by the configured language model; not stored in this repository. |

The larger sources these materials draw on are listed in
[`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) and in
[`src/content/sources.ts`](src/content/sources.ts). Spelling and verb forms can
be checked against Wiktionary, which is CC BY-SA 4.0.

## Structure

| File | Contents |
| --- | --- |
| `src/content/types.ts` | Shared content types (`BandId`, `CefrLevel`, `UnitId`, `Unit`). |
| `src/content/bands.ts` | The four CEFR bands. |
| `src/content/units.ts` | The 38 units: title, summary, can-do statements, grammar topics, situations. |
| `src/content/vocab.ts` | Vocabulary cards grouped by unit. |
| `src/content/grammar.ts` | Grammar lessons and exercises, assigned to a unit. |
| `src/content/verbs.ts` | The built-in irregular verb list. |
| `src/content/prepositions.ts` | Fixed verb + preposition combinations with example sentences. |
| `src/content/custom-list.ts` | Import/export format for user lists. |
| `src/content/sources.ts` | Machine-readable provenance list. |

Unit ids follow the pattern `<band>-<number>`, for example `a2-b1-03`. A unit's
`level` is the level the learner is working towards. Grammar lessons reference
their unit with `unit: "a2-b1-03"`; vocabulary cards use `deck: "a2-b1-03"`.
The entry band has the internal id `a0-a1` (units `a0-a1-01`, …) but is
presented as "A1 · First steps"; its units target level A1.

### Adding a unit

1. Add the unit to `src/content/units.ts` (unique id, band, number, level,
   localised title and summary, can-do statements, grammar topics and
   situations).
2. Add vocabulary to `src/content/vocab.ts` with `deck` set to the unit id.
3. Add one or more lessons to `src/content/grammar.ts` with `unit` set to the
   unit id.
4. Run `npm run lint` and `npm run build`.

Keep exercises short, use everyday Dutch, and write new sentences rather than
reusing sentences from other courses.

## Custom list formats

Custom lists are private user data. They are stored in IndexedDB, included in
backups and sync, and **never** sent to the AI.

### Verbs (JSON)

```json
{
  "format": "learndutch-list",
  "version": 1,
  "kind": "verbs",
  "name": "My verbs",
  "description": "Optional",
  "items": [
    {
      "infinitive": "gaan",
      "past": ["ging"],
      "pastPlural": ["gingen"],
      "aux": ["zijn"],
      "participle": "gegaan",
      "gloss": { "en": "to go", "es": "ir" }
    }
  ]
}
```

`past`, `pastPlural` and `aux` are arrays. `aux` may contain `hebben`, `zijn`
or both. `gloss` needs `en` and `es`.

### Verbs (CSV/TSV)

The first row is a header. These columns are required:

```
infinitive,past,pastPlural,aux,participle,en,es
```

Use `/` to give several forms in one cell (`wilde/wou`). The delimiter may be
a comma, semicolon or tab.

### Prepositions (JSON)

```json
{
  "format": "learndutch-list",
  "version": 1,
  "kind": "prepositions",
  "name": "My prepositions",
  "items": [
    {
      "id": "wachten-op",
      "combination": "wachten op",
      "gloss": { "en": "to wait for", "es": "esperar", "nl": "wachten op" },
      "prepositions": ["op"],
      "sentences": [
        {
          "prompt": "Ik wacht ___ de bus.",
          "accepted": ["op"],
          "translation": { "en": "I am waiting for the bus.", "es": "Estoy esperando el autobús." }
        }
      ]
    }
  ]
}
```

`id` is optional and is derived from `combination` if omitted. Each sentence
needs a `___` blank and at least one accepted answer.

## Copyright checks for contributors

- Do not copy exercises, texts or word lists from a course book, even in
  translation.
- Do not paste content from websites unless its licence allows reuse and you
  add attribution.
- AI-generated content is accepted only if it is original and has been
  reviewed; do not submit AI output that imitates a specific book.
- When in doubt, write the exercise yourself.
