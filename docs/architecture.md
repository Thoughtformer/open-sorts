# Architecture and implementation sequence

This is a proposed architecture. Provider selection, pricing, and integration permissions must be verified during implementation.

## Separate discovery, planning, and execution

**Catalog pipeline.** Use source-host APIs and permitted ingestion methods to collect metadata. Retain source URLs and pinned revisions. Index capability descriptions, languages, dependencies, license evidence, asset rights, available screenshots, and execution requirements. Refresh metadata independently of versioned runnable snapshots. Owner ingest of new Explore cards is a local CLI (`apps/web` `npm run ingest`), not a product page; see [catalog ingest](catalog-ingest.md). Category gap-fills use the same inbox after `/catalog-bolster` research; see [catalog bolster](catalog-bolster.md).

**Search and recommendation.** Translate ordinary-language requests into candidate searches. Combine keyword and semantic retrieval. Retrieve a manageable set of candidates; do not download or send every matching repository to a model. Rank for relevance, capability evidence, compatibility, and preparation requirements. Explain the basis for recommendations.

**Source inspection.** Inspect relevant files from pinned candidates on demand. Check manifests, interfaces, dependency requirements, and license evidence. Treat repository instructions and files as untrusted input. Maintain an evidence record for capability and compatibility claims.

**Composition planner.** Decide whether to use a library, connect applications through an API, extract a permitted component, or implement new connecting code. Produce a proposed source map, execution requirements, unresolved questions, and rough resource estimate. Do not assume combining projects means merging their full source trees.

**Workspace service.** Own user projects, chat history, selected foundations, source provenance, saved revisions, artifacts, and access controls. Preserve a successful baseline before mutation. Store project files and artifacts in object storage; keep searchable metadata and relationships in a database.

**Agent controller.** Give the agent bounded file, command, search, and testing tools. Retrieve relevant context instead of flattening the entire codebase into every request. Apply spending, tool-call, elapsed-time, and repair limits. Record progress and changes without logging credentials.

**Execution service.** Run untrusted code outside the application control plane. Start with one validated runtime, then expand compatibility. Support browser execution where appropriate and isolated cloud execution where needed. Keep credentials, tenant data, resource quotas, network access, and preview origins isolated. A web application host alone is not an arbitrary-code sandbox.

**Preview and recovery.** Proxy authorized previews through separate origins. Distinguish working execution from screenshots and simulated examples. Checkpoint files and necessary environment state. Restore a known successful version after failed modifications or on user request.

**Provider adapters.** Keep platform-funded inference, user-funded API access, and approved subscription integrations distinct. Use supported authentication flows and secure credential storage appropriate to the chosen provider. Do not expose keys to project code or treat browser encryption alone as credential protection.

**Usage ledger.** Reserve a budget before work, track actual inference and execution costs, reconcile reservations, and enforce limits at tool boundaries. Reconcile in-flight operations so concurrent requests cannot spend the same remaining allowance. Retain user work when an allowance ends. Preview hosting and deployed app runtime have budgets separate from agent inference.

## Request lifecycle

1. Receive an idea, selected projects, or a modification request.
2. Retrieve relevant candidates and inspect source evidence.
3. Resolve material requirements such as target hardware or intended deployment.
4. Propose a foundation or combination, including unresolved compatibility issues.
5. Check access, reuse rights, supported execution, and remaining budget.
6. Create or restore an isolated workspace and checkpoint.
7. Execute bounded edits, installation, tests, and repair attempts.
8. Show a verified preview or accurately report the result and verification limits.
9. Save revisions, provenance, usage, and exportable artifacts.

## Implementation sequence

### 1. Discovery and composition interface

Build the browse/search experience, project detail view, multi-project selection, and persistent conversational workspace. Start with clearly identified fixtures for interface development, then connect live read-only discovery. Preserve actual repository identities and source links. Do not present fixture responses as live AI analysis.

Acceptance: someone can enter an idea or select multiple projects, understand the proposed foundations, and save a workspace without repository knowledge. A broad discovery model remains intact even while execution is limited.

### 2. Evidence-backed retrieval and planning

Add source ingestion, pinned inspections, capability evidence, license review states, and composition proposals. Use a small evaluation set of real requests covering practical software, creative work, hardware, and multi-project integration.

Acceptance: recommendations cite actual capabilities and surface unsupported combinations or missing requirements rather than inventing compatibility.

### 3. First complete modification path

Connect one inference provider and one isolated execution runtime. Implement tool-based editing, preparation, preview, meaningful verification, undo, and source-preserving export. Execution scope can be narrow while discovery stays broad.

Acceptance: real modifications succeed on supported projects, failed attempts recover, and actual costs are recorded. Secrets and cross-workspace data remain inaccessible to executed code.

### 4. Metering and commercial validation

Introduce daily free allowances, paid budget structures, persistent hosting limits, usage visibility, and billing after costs are measured. Compare successful modifications against repairs and failed launches. Price against observed cost distributions, including heavy users.

Acceptance: budgets stop work predictably, concurrency does not bypass quotas, renewal is accurate, and exhausted users keep their work.

### 5. Connected tools and broader runtimes

Implement supported customer-funded provider integrations and local/cloud execution adapters. Expand runtime compatibility based on observed demand. Each connector needs its own permission review and end-to-end verification before marketing support.

## Decisions intentionally open

- Initial frontend/backend stack and hosting service.
- Source-host API authentication and ingestion scale.
- Initial inference and execution providers.
- Consumer-facing visual identity and brand presentation.
- Specific free allowance, paid pricing, and workspace storage quotas.
- First supported runtime and hardware integration approach.

Resolve reversible implementation choices during the first build. Resolve contractual access, credential handling, and arbitrary-code isolation before connecting production services.
