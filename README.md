# OpenSorts

An early-stage consumer workspace that helps people discover existing open-source software and turn it into something of their own with AI.

## Product promise

Describe an idea, discover useful foundations, combine capabilities, and iterate in ordinary language. People should not need to understand repositories, package managers, terminals, or development environments to get started.

## Three entrances, one workspace

1. **Start with an idea.** Describe what you want. The platform searches for applicable projects and components, verifies promising candidates, and proposes foundations.
2. **Start by exploring.** Browse friendly images, demonstrations, and descriptions of what software does. Open an interesting project and describe changes.
3. **Start by combining.** Select multiple projects and ask what they could become together, or request a specific capability from one with an experience inspired by another.

The catalog should feel expansive. A small initial set of supported execution environments must not redefine the product as a gallery of coding toys.

## Product documents

- [OpenSorts brand brief](docs/opensorts-brand-brief.md)

- [Product requirements](docs/product.md)
- [Architecture and implementation sequence](docs/architecture.md)
- [Build roadmap](docs/roadmap.md)
- [Outcome-based categories and filtering](docs/discovery-taxonomy.md)

## Tracking and development

Use [GitHub Issues](https://github.com/Thoughtformer/open-sorts/issues) for the implementation backlog. Read [AGENTS.md](AGENTS.md) before making changes. The first web workspace lives in [apps/web](apps/web/README.md), with local setup and verification commands there.

## Current status

Early-stage, suitable for user testing. The workspace includes live public GitHub and GitLab discovery, commit-pinned source and license inspection, browser-local boards with optional signed-in cloud sync, Creative Projects, Connect Existing Project (public repos, plus read-only private import with a signed-in account), community publishing with upvotes and reviews, public share links, and small in-browser remix pilots. AI inference providers, arbitrary-code sandboxes, billing, and one-click private-repo OAuth are not implemented, and the MCP connector is paused pending OAuth review. See the [app README](apps/web/README.md) for details and limits.

See also: [LICENSE](LICENSE), [SECURITY.md](SECURITY.md), [CONTRIBUTING.md](CONTRIBUTING.md), [CHANGELOG.md](CHANGELOG.md), [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
