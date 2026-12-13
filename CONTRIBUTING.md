# Contributing

Thanks for your interest in LearnDutch. Bug reports, fixes, new exercises and
translations are all welcome.

## Ground rules

- Be respectful and constructive.
- Only submit content you wrote yourself or that is compatibly licensed.
- Do not copy text, exercises or word lists from course books, paywalled
  sites or other copyrighted material. See [`CONTENT.md`](CONTENT.md).
- By contributing code you agree to license it under the MIT License. By
  contributing learning content you agree to license it under CC BY-SA 4.0.

## Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Before opening a pull request:

```bash
npm run lint
npm run build
```

Keep changes focused. Match the existing structure, naming and style.

## Content changes

- Units live in `src/content/units.ts`, vocabulary in `src/content/vocab.ts`,
  grammar in `src/content/grammar.ts`.
- Use the source markers described in `CONTENT.md`.
- Write original example sentences in natural, everyday Dutch.
- If you add a new external source, add it to `src/content/sources.ts` and
  `THIRD_PARTY_NOTICES.md`.

## Interface translations

The interface is available in English, Spanish and Dutch. Strings live in
`src/i18n/messages.ts`; add the same key to all three locales.

## Reporting bugs

Open an issue with the steps to reproduce, what you expected and what happened.
For security issues, follow [`SECURITY.md`](SECURITY.md) instead of opening a
public issue.
