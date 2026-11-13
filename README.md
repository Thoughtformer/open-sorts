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

- [Product requirements](docs/product.md)
- [Architecture and implementation sequence](docs/architecture.md)
- [Build roadmap](docs/roadmap.md)

## Tracking and development

Use [GitHub Issues](https://github.com/Thoughtformer/open-sorts/issues) for the implementation backlog. Read [AGENTS.md](AGENTS.md) before making changes. Application setup commands will be documented once the first implementation selects a stack.

## Current status

This default branch holds the product foundation. A working discovery and browsing prototype is being developed in [pull request #7](https://github.com/Thoughtformer/open-sorts/pull/7), which includes live public GitHub and GitLab retrieval, an interface for browsing and refining projects, browser-local workspaces, and documented development checks. That implementation has not yet been merged into this branch. AI code editing, isolated execution, user accounts, and billing are not implemented; product plans and launch gates are not validated capabilities or financial forecasts.
