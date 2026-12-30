# OpenSorts

**Live and in active development** · [Open Explore](https://opensorts.pages.dev) · **Source-available, all rights reserved** ([LICENSE](LICENSE))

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

The live site opens on **Explore**. From there:

1. **Start by exploring.** Browse curated shelves with real screenshots and plain-language descriptions.
2. **Start with an idea.** Describe what you want in ordinary language. OpenSorts searches public GitHub and GitLab repositories, checks license evidence, and proposes foundations.
3. **Start by combining.** Collect multiple projects onto a Source board, add notes/goals/milestones, and export portable Markdown, JSON, or ZIP briefs.

## Where OpenSorts is going

OpenSorts is built for two ways of starting:

- **Idea first.** You know what you want to make. Describe it, workshop it, and OpenSorts helps you find open-source projects worth building on, with license evidence, so you can save time and resources instead of starting from zero.
- **Inspiration first.** You don't have an idea yet. Browse by outcome and see what already exists. A project you find can spark a new idea, or a new version of an old one.

Either way you end up in the same place: a board of ideas and foundations you can keep, refine, and hand off as a project brief.

**Planned (not built yet; no dates promised):**
1. **Bring your own AI assistant.** Use assistants that support the Model Context Protocol (for example ChatGPT or Claude) to search, compare, and save drafts into your boards, with your confirmation before anything is saved. The first release will be read-only.
2. **Brainstorm inside OpenSorts.** Exploring ways to bring AI providers into the app so you can workshop ideas on the fly while you browse. Which providers, who pays, and what data leaves your browser are still being decided, and will be explained before it ships.
3. **Smarter inspiration.** Given a project you like, suggest what else could be built with it.
4. **Community sharing,** later, only if people use the core loop.

**What stays true:** licenses are shown with the commit and date they were checked; private repository tokens are never stored or shown to assistants; publishing and deleting stay manual actions in the web app.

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
