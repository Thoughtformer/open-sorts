# OpenSorts

**Live and in active development** · [Open the live site](https://opensorts.pages.dev) · **Source-available, all rights reserved** ([LICENSE](LICENSE))

OpenSorts is a browser-first workspace for finding open-source projects, saving what inspires you, and turning ideas into boards and project briefs — with commit-pinned license details one click away.

![OpenSorts Explore view showing curated open-source project shelves](docs/assets/explore-preview.png)

## Quick start

```bash
cd apps/web
npm ci
npm run dev
```

Verify locally with `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build:pages`. See [apps/web/README.md](apps/web/README.md) and [docs/deploy-pages.md](docs/deploy-pages.md) for deployment details.

## Three entrances, one workspace

1. **Start with an idea.** Describe what you want in ordinary language. OpenSorts searches public GitHub and GitLab repositories, checks license evidence, and proposes foundations.
2. **Start by exploring.** Browse curated shelves with real screenshots and plain-language descriptions.
3. **Start by combining.** Collect multiple projects onto a Source board, add notes/goals/milestones, and export portable Markdown, JSON, or ZIP briefs.

## Roadmap

- **Now:** live site, contextual tutorials, security and accessibility pass
- **Next:** read-only AI assistant connector (search, compare, project brief)
- **Then:** assistant-assisted boards with undo and a draft inbox
- **Later:** public connector directories; community publishing only if people use the core loop

See [docs/roadmap.md](docs/roadmap.md) for the full architectural stages.

## Current limits

Browser-local boards, live public GitHub/GitLab discovery, commit-pinned GitHub license inspection, portable exports, and small in-browser remix pilots work without sign-in. AI inference providers, arbitrary-code sandboxes, billing, and one-click private-repo OAuth are not implemented, and the MCP connector (`/api/mcp`) is paused pending OAuth review.

## Product & architecture docs

- [OpenSorts brand brief](docs/opensorts-brand-brief.md)
- [Product requirements](docs/product.md)
- [Architecture and implementation sequence](docs/architecture.md)
- [Build roadmap](docs/roadmap.md)
- [Outcome-based categories and filtering](docs/discovery-taxonomy.md)
- [Cloudflare Pages deployment guide](docs/deploy-pages.md)

## Policies & notices

Published by **Thoughtformer Studio Commons** under an All Rights Reserved (Source-Available) license for inspection and portfolio evaluation. Outside code pull requests are not accepted at this stage (see [CONTRIBUTING.md](CONTRIBUTING.md)).

See [LICENSE](LICENSE), [SECURITY.md](SECURITY.md), [CONTRIBUTING.md](CONTRIBUTING.md), [CHANGELOG.md](CHANGELOG.md), and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
