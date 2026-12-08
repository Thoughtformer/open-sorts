# Contributing & Feedback

OpenSorts is published under an **All Rights Reserved (Source-Available)** license ([LICENSE](LICENSE)) by Thoughtformer Studio Commons for inspection, review, and portfolio evaluation.

- **Bug reports & feedback:** Welcome via [GitHub Issues](https://github.com/Thoughtformer/open-sorts/issues).
- **Security reports:** Please follow [SECURITY.md](SECURITY.md) rather than opening a public issue.
- **External code pull requests:** Not accepted at this stage without a prior written contributor agreement.

## Local verification (maintainers)

Read [AGENTS.md](AGENTS.md) and [apps/web/README.md](apps/web/README.md), then from `apps/web`:

```bash
npm ci
npm run typecheck
npm run lint
npm test
npm run build:pages
```

CI runs `typecheck`, `lint`, `test`, `build:pages`, and a production dependency audit.

## Engineering standards

- Keep changes focused and record what was actually verified.
- New API routes must bound request bodies, check `Origin` on mutations, and use the shared guards in `lib/http-guards.ts` and `lib/community-auth.ts`.
- Treat all repository metadata, READMEs, and user text as untrusted. Validate URLs before fetching or rendering them.
- Never log or persist a user-supplied access token.
- New test files in `apps/web/tests/*.test.ts` are picked up automatically by `npm test`.
