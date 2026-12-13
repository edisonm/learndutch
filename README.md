# LearnDutch

A self-hosted web app for learning Dutch as a second language (NT2). It
combines a curated CEFR curriculum with spaced-repetition flashcards, grammar
practice, readings, listening, speaking and writing exercises, and an optional
AI tutor.

The course is standalone: it is **not** a companion to any textbook and does
not reproduce any published course. The curriculum is original and organised
in four CEFR bands:

| Band | Units | Target level |
| --- | --- | --- |
| A1 · First steps | 8 | A1 |
| A1 → A2 | 10 | A2 |
| A2 → B1 | 10 | B1 |
| B1 → B2 | 10 | B2 |

Every unit has its own theme, can-do statements, grammar topics, situations and
vocabulary deck.

## Features

- **Flashcards** — spaced repetition on the built-in vocabulary, plus
  AI-generated cards on the current unit's theme.
- **Grammar** — short lessons with multiple-choice exercises, plus optional
  AI-generated lessons.
- **Quiz** — mixes grammar and vocabulary from the selected unit.
- **Reading** — AI-generated texts with comprehension questions.
- **Listening** — dictation and listening comprehension with the browser's
  speech synthesis.
- **Speaking** — pronunciation practice using the Web Speech API.
- **Writing** — free writing with AI feedback.
- **Conversation** — a chat partner for Dutch practice.
- **Verbs and prepositions** — drills for irregular verbs and fixed
  verb + preposition combinations.
- **My lists** — import and export your own verb or preposition lists for
  private practice. Custom lists are stored with your account, synced across
  devices, and never sent to the AI.
- **Backup and sync** — export/import a JSON backup; progress is mirrored to
  the server so you can continue on another device.
- **Installable PWA** — add it to your home screen; the app shell and your
  progress work offline.

## Tech stack

- Next.js (App Router) and React
- TypeScript
- Dexie (IndexedDB) for local data
- Serwist for the service worker
- Any OpenAI-compatible chat completions API for the AI features

## Getting started

Requirements: Node.js 20 or newer and npm.

```bash
npm install
cp .env.example .env.local
# edit .env.local, then:
npm run dev
```

Open <http://localhost:3000>.

### Accounts

The app has its own login. On first start it seeds an admin account from
`AUTH_USER` and `AUTH_PASSWORD_HASH` in `.env.local`. Generate the hash with:

```bash
node deploy/hash-password.mjs 'your password'
```

A random `AUTH_SECRET` is required to sign sessions:

```bash
openssl rand -base64 32
```

Create and manage accounts with the CLI:

```bash
node deploy/users.mjs list
node deploy/users.mjs add maria --name "Maria" --password 'a strong password'
```

### Environment variables

See `.env.example` for the full list.

| Variable | Purpose |
| --- | --- |
| `OPENAI_API_KEY` | API key for the AI provider. |
| `OPENAI_BASE_URL` | OpenAI-compatible endpoint, including `/v1`. |
| `OPENAI_MODEL` | Model name. |
| `OPENAI_REASONING_EFFORT` | Optional; set to `minimal` for local reasoning models. |
| `AI_DAILY_LIMIT` | Optional daily AI request limit per user (default 100, `0` disables). |
| `AUTH_MODE` | `local` uses the built-in account file. |
| `AUTH_SECRET` | Secret used to sign session cookies. |
| `AUTH_USER`, `AUTH_PASSWORD_HASH` | Optional bootstrap/break-glass account. |
| `DATA_DIR` | Where accounts, synced state and AI usage are stored. Defaults to `./.data`. |

AI features are optional. Without an API key the static curriculum, flashcards,
grammar, quiz, verbs and prepositions still work.

## Custom lists

Open **My lists** to import a list:

- **Verbs** — JSON, CSV or TSV.
- **Prepositions** — JSON.

The JSON format is described in [`CONTENT.md`](CONTENT.md). CSV/TSV files for
verbs need these columns:

```csv
infinitive,past,pastPlural,aux,participle,en,es
gaan,ging,gingen,zijn,gegaan,to go,ir
```

Multiple forms can be separated with `/`, for example
`past` = `wilde/wou` and `aux` = `hebben/zijn`.

Custom lists are personal material. They are stored in IndexedDB, included in
backups and sync, and excluded from every AI prompt. Only import content you
have the right to use.

## Data and privacy

- Learning progress lives in IndexedDB in your browser and is mirrored to the
  server as a JSON snapshot per account, so it can follow you across devices.
- Accounts and snapshots are stored in `DATA_DIR` (default `./.data`).
- AI requests send only the current unit, level and the exercise text you are
  working on. Custom lists are never included.
- There is no analytics or third-party tracking.

## Deployment

The app is a standard Next.js server. `npm run build` also generates the
service worker with Serwist; `npm start` serves the production build on
`127.0.0.1:3000`.

For a small self-hosted setup behind Caddy, see [`deploy/README.md`](deploy/README.md).

## Contributing

Contributions are welcome. Please read [`CONTRIBUTING.md`](CONTRIBUTING.md)
before adding content: learning content must be original or compatibly
licensed, and by contributing you agree to license it under CC BY-SA 4.0.

## Licensing

- **Code** — MIT. See [`LICENSE`](LICENSE).
- **Learning content** — CC BY-SA 4.0. See [`LICENSE-CONTENT`](LICENSE-CONTENT)
  and [`CONTENT.md`](CONTENT.md).
- **Third-party material** — see [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).

The names "NT2" and "CEFR" are used descriptively. This project is not
affiliated with or endorsed by any publisher, language school or examination
body.
