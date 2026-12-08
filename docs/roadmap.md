# Build roadmap

Status: early public demo live at [opensorts.pages.dev](https://opensorts.pages.dev).

## Near-term milestones

- **Now:** public demo, contextual tutorials, first-visit splash, security and accessibility pass
- **Next:** read-only AI assistant connector (search, compare, project brief)
- **Then:** assistant-assisted boards (add foundations, notes, milestones, with undo and an inbox for assistant drafts)
- **Later:** public connector directories, community publishing and reviews (only if people use the core loop)

## Architectural stages

### 1. Discovery and creation workspace

Choose a reversible application stack, create a runnable shell, and implement friendly project cards, search, project detail, multi-project selection, and an idea-first conversation. Use clearly labeled fixture data until live discovery is available. Save and restore workspace state. Include ordinary-language readiness states and source links.

Done when users can start from an idea or several selected projects, retain their workspace, and understand the proposed next step without knowing what a repository is. No simulated AI response should appear to be a live model result.

## 2. Live discovery and evidence

Integrate read-only source-host search with pagination, quotas, caching, pinned source inspections, capability evidence, and license review states. Separate discoverability from execution support. Add a source-grounded composition planner.

Done when real project recommendations trace to actual source evidence and uncertainty is explicit.

## 3. First working modification

Select an inference provider and isolated runtime after verifying their contracts and costs. Implement bounded tools, preparation, editing, tests, repair limits, preview, checkpoints, undo, and export. Support one runtime well while retaining broad discovery.

Done when real requested changes can be verified, failed work is recoverable, source notices survive export, and actual resource costs are recorded.

## 4. Allowances and commercial validation

Implement cost reservations, concurrency-safe spending, free renewal, paid budgets, persistence limits, and usage visibility. Set prices from observed costs and user demand. Add billing after metering is reliable.

Done when exhausted users retain their work, limits cannot be bypassed by concurrent runs, and spending reconciles with provider charges.

## 5. Connected resources and compatibility

Add supported user-funded API or subscription integrations and local/customer-cloud execution paths. Document provider-specific access conditions. Expand runtimes and hardware support based on demand.

Done when each advertised connector works end to end and distinguishes AI allowance from hosting costs.

## Tracking

Use [GitHub Issues](https://github.com/Thoughtformer/open-sorts/issues) for actionable work. Early issue order follows these stages. Keep acceptance criteria and verification evidence with each implementation change.
