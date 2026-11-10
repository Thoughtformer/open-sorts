# Open Sauce web workspace

Discovery workspace for GitHub issues #1 and #2. Built with React, TypeScript, and the Sites Vinext starter. The app is in `app/`, starter collection metadata is in `lib/catalog.ts`, source adapters are in `lib/discovery-server.ts` and `lib/gitlab-server.ts`, and browser persistence is in `lib/workspace.ts`.

## Run locally

Requires Node.js 24 or newer (the test command uses native TypeScript support).

```powershell
cd apps/web
npm run install:ci
npm run dev
```

Open the Local URL printed by the server, normally http://127.0.0.1:5173/.

```powershell
npm run typecheck
npm test
npm run build
```

## What works

- Search public GitHub and GitLab projects, browse 14 outcome categories plus three bonus areas and their subcategories, and load additional pages.
- Cross-list projects by inferred goals, hide detected developer tools behind For tinkerers, and refine loaded matches by intent, platform clues, replacement claims, recent activity, and reviewed setup/skill states.
- Sort by relevance, stars, recent activity, or the names already loaded. GitLab's default relevance order uses stars.
- Filter GitHub's reported licenses, including a distinct CC0 filter. GitLab search does not report license information and disables this filter.
- Keep a separate nine-project starter collection, with illustrated cards.
- Open project details, source links, potential directions, and preparation requirements.
- Bookmark projects and select multiple foundations.
- Save ideas and conversation notes in browser local storage.
- Restore the workspace after reloading and export it as JSON.
- Find live foundations from a saved idea, with clearly labeled template-based conversation guidance.
- Pin a GitHub source revision, link its README and license evidence, and retain the snapshot with saved projects.
- Find GitHub documentation preview images, attribute their source, and fall back to labeled illustrations. An automatic pass checks three projects, with additional checks available on request.
- Explain planned Free, Pro, and Dev / Connected tiers without collecting payment.

## Limits

Live discovery searches source-host APIs rather than a comprehensive indexed catalog. Conversation responses use basic matching and templates, not an AI provider. Source inspection fetches metadata and documentation as data; it does not execute, modify, or combine code. Source pinning and image extraction currently support GitHub only. There are no connected AI credentials, cloud execution, user workspace accounts, billing, or verified export to development tools. Sites authentication protects discovery endpoints. JSON export contains planning notes, references, and retained source evidence only.

Workspace data stays in this browser and is not synchronized across devices. Submitted search terms are sent to the selected source host. The workspace retains the latest 200 messages, up to 100 saved and 100 selected projects, and at most 500 project metadata records. Old version-one workspace data migrates automatically. Local storage can be cleared or unavailable; export notes to keep a separate copy. No secrets or private data should be entered.

Preview selection looks for screenshot/preview references in READMEs and excludes badges, logos, and unsupported image hosts. Images are loaded directly from approved GitHub image hosts with no-referrer behavior; they are not downloaded into this repository. Missing or broken images display original CSS illustrations. Attribution links lead to the documentation at a pinned revision. This is a conservative heuristic, not a guarantee that every image is a software screenshot or that all image rights are cleared. No upstream project code is bundled. Categories are inferred from metadata, not an AI capability review.

## Discovery allowance and credentials

The first live integration works without source-host credentials. Searches are submitted explicitly rather than on each keystroke. Results are cached for five minutes, source inspections/previews for an hour, with bounded in-memory caches and request coalescing. GitHub requests reserve a conservative 48-request hourly budget and eight searches per minute per Worker isolate; GitLab searches are capped at eight per minute per isolate. Upstream throttling includes a retry state. These in-memory controls are best-effort prototype protections, not a globally enforced paid-usage ledger. Cold starts and multiple isolates do not share counters.

An optional server-only Sites secret named `DISCOVERY_GITHUB_TOKEN` can increase authenticated GitHub capacity. It is not required for this prototype, never goes into source or browser state, and must not be pasted into chat. GitLab is currently unauthenticated. Codeberg returned HTTP 429 during initial verification and is not advertised as connected. Asset-library and other forge adapters remain follow-up work.

For local authenticated API testing, visit `/signin-with-chatgpt?return_to=/` once. The starter uses a local-only test identity; hosted sign-in remains owned by Sites.

## Deployment

`.openai/hosting.json` contains the persistent private Sites project identity. The Sites workflow packages the application from a separate ignored publication checkout under the repository's `.local/` directory, leaving this app part of the main GitHub source tree. Do not commit publication credentials, build outputs, or the temporary checkout. Reuse the existing Sites identity for updates.
