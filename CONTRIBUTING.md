# Contributing

Thanks for helping. Read [AGENTS.md](AGENTS.md) first, then the app README in [apps/web](apps/web/README.md).

## Local checks

From `apps/web`:

```bash
npm ci
npm run typecheck
npm run lint
npm test
npm run build   # needs the two Newsreader .ttf files in app/share/fonts (see THIRD_PARTY_NOTICES.md)
```

CI runs the first three plus a production dependency audit.

## Guidelines

- Keep changes focused and describe what you actually verified in the pull request.
- New API routes must bound request bodies, check `Origin` on mutations, and use the shared rate limiter in `lib/http-guards.ts`.
- Treat all repository metadata, READMEs, and user text as untrusted. Validate URLs before fetching or rendering them.
- Never log or persist a user-supplied access token.
- New test files in `apps/web/tests/*.test.ts` are picked up automatically.
