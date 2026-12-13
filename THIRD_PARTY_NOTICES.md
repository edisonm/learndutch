# Third-party notices

LearnDutch is MIT-licensed (code) and CC BY-SA 4.0-licensed (learning
content). This file lists the third-party software and reference material the
project relies on.

## Runtime software

| Package | License |
| --- | --- |
| [Next.js](https://nextjs.org/) | MIT |
| [React](https://react.dev/) | MIT |
| [React DOM](https://react.dev/) | MIT |
| [Dexie.js](https://dexie.org/) | Apache-2.0 |
| [Serwist](https://serwist.pages.dev/) | MIT |

The full dependency tree, including transitive dependencies, is recorded in
`package-lock.json`. Most transitive packages are MIT, ISC, BSD or Apache-2.0
licensed.

Notable transitive dependencies:

| Package | License | Notes |
| --- | --- | --- |
| `sharp` / `libvips` (optional, via Next.js) | Apache-2.0 / LGPL-3.0-or-later | Used only for server-side image optimisation. `libvips` is dynamically linked; if you redistribute a built server image, keep its licence and offer the corresponding source as required by the LGPL. |
| `caniuse-lite` | CC BY 4.0 | Browser support data, data only. |

Run `npx license-checker --summary` (or a similar tool) before shipping a
binary distribution to confirm the current dependency tree.

## Reference material

The learning content is written for this project. The following openly
licensed references were consulted to check spelling, principal parts and
usage; no text is reproduced from them.

| Source | License | Use |
| --- | --- | --- |
| [Wiktionary](https://en.wiktionary.org/) | CC BY-SA 4.0 | Verifying Dutch spelling and verb forms. |
| [OpenTaal word list](https://github.com/OpenTaal/opentaal-wordlist) | BSD-3-Clause / CC BY 3.0 | Optional cross-check of official Dutch spelling. |
| [Tatoeba](https://tatoeba.org/) | CC BY 2.0 FR / CC0 | Optional source of additional example sentences, with per-sentence attribution. |
| [CEFR](https://www.coe.int/en/web/common-european-framework-reference-languages) | Council of Europe copyright | Only the level labels A1, A2, B1 and B2 are used descriptively. The official descriptor tables are not reproduced. |

If you add content based on another source, record it in `CONTENT.md` and add
the source to `src/content/sources.ts`.
