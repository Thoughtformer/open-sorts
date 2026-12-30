# Changelog

## Unreleased: pre-testing hardening

### Explore
- Catalog bolster (2026-12-30) added 251 inspected Explore cards across all 17 categories (art, music, video, photography, writing, games, physical making, home, privacy, community, learn, science, AI, business, assets, experimental, accessibility).
- The live site opens on Explore (shelves and screenshots). Source board is still in the menu.
- Share pages: the OpenSorts mark opens that project on Explore. Discover and Export stay green and are italic; hyphens are white (including the social image).
- Share links for X and other social apps now put Open Graph and Twitter tags in the real document head, so preview cards can load. The React share page still streams metadata in the body (a Vinext limit); crawlers are sent a separate HTML card instead. Share images are cached as public PNGs so X can mirror them. Hosted share links use `/share/github/owner/repo` (and the matching `.png`) instead of a query string. Share PNG/HTML responses drop Vinext `Vary` and CSP headers that blocked X’s image proxy, and Share on X puts the link on the first line of the draft.

### Operator
- Owner catalog ingest: drop a Brave/Chrome bookmark export in `bookmarks/`, then `/catalog-ingest` (or `npm run ingest` from `apps/web`) inspects new GitHub/GitLab URLs, skips catalog copies, and applies passing cards to `ingested-catalog.ts`. No public page. See [docs/catalog-ingest.md](docs/catalog-ingest.md).
- Owner catalog bolster: `/catalog-bolster` researches at least ten new repos per Explore category (X first), skips catalog copies, screens public security databases, then ingest. See [docs/catalog-bolster.md](docs/catalog-bolster.md).

### Security
- Upgraded Next.js (16.5.0), React (19.3.1), react-server-dom-webpack (19.3.1), vinext (1.4.7), @vitejs/plugin-rsc, zod (4.x), and fflate (0.7.5) to clear critical and high advisories in production dependencies.
- Added Content-Security-Policy, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, and Permissions-Policy to all responses.
- `/api/connect-repo`: homepage previews validate every redirect hop and read bounded HTML only; README reads are bounded; private-token imports now require sign-in; upstream error text is no longer echoed.
- Rate limiting no longer trusts `X-Forwarded-For`, caps its memory use, and now covers workspace sync, share images, shared-project listing, and bearer-token verification.
- Anonymous project listing can trigger license re-verification at most once a minute per Worker isolate.
- Public review labels no longer derive from email addresses.
- Limited each member to three reviews per project; project IDs in vote/review requests are case-normalized.
- LAN-discovery guard now recognizes bracketed IPv6 loopback.
- MCP (still paused): confirmation tokens require a secure random source; expired and excess pending drafts are cleaned up.

### Tooling
- `npm test` now runs every `tests/*.test.ts`.
- Added CI workflow, SECURITY.md, CONTRIBUTING.md, THIRD_PARTY_NOTICES.md, and a lockfile.
