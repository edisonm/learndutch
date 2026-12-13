# Security policy

## Reporting a vulnerability

Please report security issues privately by email to
[mail@edisonm.com](mailto:mail@edisonm.com). Do not open a public issue.

Include enough detail to reproduce the problem: affected version or commit,
steps, and the impact you expect. You will get a reply as soon as possible.

## Scope

This is a self-hosted application. Relevant issues include:

- authentication or session bypass
- access to another account's synced state
- exposure of API keys or other secrets
- injection in AI prompts or rendered content
- path traversal or file access in the server-side storage

## Deployment notes

- Set a random `AUTH_SECRET` and keep `.env.local` private.
- Put the app behind HTTPS in production.
- Restrict `DATA_DIR` to the service account and back it up.
- Keep dependencies up to date.
- The login endpoint is rate limited; do not disable that in production.
