# Product requirements

## Audience and value

People who want to create or adapt software through conversation, including people without development experience. The value is the complete path from discovery to a usable personal result: understanding available software, preparing it, making changes, recovering from mistakes, and keeping the work together.

## Established requirements

The approved browsing vocabulary and cross-cutting facets are recorded in [Discovery taxonomy](discovery-taxonomy.md): fourteen primary outcomes plus Free Assets, Weird & Experimental, and Accessibility & Utilities. Allow cross-listing and keep developer-focused tooling behind a For tinkerers option. Unknown setup, skill, platform support, and community quality must not become invented ratings.

- Offer broad discovery across open-source projects rather than a narrow catalog of handpicked toys.
- Present projects through accurate images, friendly descriptions, capabilities, and demonstrations where available.
- Make the underlying source and attribution accessible without requiring repository terminology in the main experience.
- Accept an idea before a user has selected any project.
- Find existing foundations that could satisfy that idea.
- Support selecting multiple projects and asking how to combine them.
- Support requests such as using a feature from one project with an interface inspired by another.
- Use conversation to make and refine changes, with a preview when the project can be run.
- Handle dependencies, tool installation, execution, testing, and repairs within supported environments.
- Save personal workspaces and provide reliable undo.
- Support export and continuation through connected tools.
- Keep project discovery breadth separate from immediate execution compatibility.
- Provide Free, Pro, and Dev / Connected resource arrangements around the same core experience.

## Example journey

Someone types “I want to build LED lighting software.” The system identifies useful foundations for device control, animation, and sequencing. It asks about hardware when that affects feasibility. It explains a few practical approaches in ordinary language and shows which sources support each proposal.

After the user chooses an approach, the platform creates an isolated personal workspace, prepares the environment, makes changes, and verifies what it can. Hardware-dependent behavior remains explicitly unverified until connected hardware or an appropriate test establishes it.

Someone can instead select several discovered projects and ask “What could I make with these?” The system proposes combinations based on inspected capabilities. It does not imply that unrelated codebases can automatically be merged.

## Resource tiers

| Tier | User experience | Resource arrangement |
| --- | --- | --- |
| Free | Discover, explore, save limited work, and request changes within a daily allowance | Platform-funded AI and limited supported execution; preserve progress when exhausted and show the actual renewal time |
| Pro | Managed creation and iteration with larger budgets and persistent workspaces | Platform purchases inference and isolated execution; include explicit budgets, with optional additional usage |
| Dev / Connected | Same friendly experience, with supported external AI and execution integrations | Platform fee for workflow, discovery, workspace, and hosting; customer-funded AI where supported; hosting allowance or separate metering |

Prices, quotas, and renewal policy remain undecided. Existing consumer subscriptions are not universal API credentials. Advertise a subscription connector only after verifying the integration's permission, availability, and actual behavior.

## Discovery and readiness

Catalog entries can be discoverable before they are executable through the platform. Each entry needs an honest readiness state:

- **Make it yours:** supported preparation and modification path.
- **Continue with your AI tool:** tested export or connected workflow available.
- **Needs preparation:** discoverable, but no verified execution path yet.

An unavailable operation should explain the next useful step. Do not pretend unsupported software has a working demo or silently substitute a mock implementation.

## Quality requirements

- Preserve original source URLs, immutable revisions, attribution, notices, and a record of modifications.
- Review applicable licenses, dependencies, and assets before reuse or redistribution. Public visibility alone is insufficient.
- Distinguish source-backed capabilities from suggestions and uncertain compatibility.
- Label screenshots, live previews, and illustrative images accurately.
- Confirm scope and estimated resource impact before unexpectedly costly operations.
- Use ordinary language for progress, failures, and recovery; expose technical details on demand.
- Keep installed tools and dependency state in version recovery where required; file-only undo is not always enough.

## Proposed validation measures

- Can a person find something relevant without understanding source hosting?
- Can they reach their first successful modification without technical assistance?
- Do multi-project proposals result in useful working integrations?
- What is total variable cost per successful modification, including search, preparation, failed attempts, repairs, and execution?
- Do users return, continue projects, export results, or pay?

## Boundaries

No promise to run every repository, support every AI subscription, combine every project, or guarantee that reuse is cheaper than fresh implementation. Avoid unlimited compute promises and unvalidated margin claims.
