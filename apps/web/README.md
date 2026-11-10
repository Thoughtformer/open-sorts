# Open Sauce web workspace

First interface prototype for GitHub issue #1. Built with React, TypeScript, and the Sites Vinext starter. The app is in `app/`, its sample project metadata is in `lib/catalog.ts`, and browser persistence and sample matching are in `lib/workspace.ts`.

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

- Search and filter nine sample entries linked to real projects.
- Open project details, source links, potential directions, and preparation requirements.
- Bookmark projects and select multiple foundations.
- Save ideas and conversation notes in browser local storage.
- Restore the workspace after reloading and export it as JSON.
- Show clearly labeled deterministic sample matches, combination guidance, and empty states.
- Explain planned Free, Pro, and Dev / Connected tiers without collecting payment.

## Limits

This is an interface prototype. Search operates on checked-in sample metadata, not a live source-host index. Conversation responses use keyword matching and templates, not an AI provider. No source code is downloaded, modified, run, or combined. There are no connected provider credentials, cloud execution, accounts, billing, or verified export to development tools. JSON export contains planning notes and references only.

Data stays in this browser and is not synchronized across devices. The workspace retains the latest 200 messages. Local storage can be cleared or unavailable; export notes to keep a separate copy. No secrets or private data should be entered.

Card artwork is original CSS illustration and is labeled accordingly. It does not depict actual screenshots. Metadata links were checked against upstream repositories on November 10, 2026; capabilities and reuse rights still need source-level review before implementation. No upstream project code is bundled.

## Deployment

`.openai/hosting.json` contains the persistent private Sites project identity. The Sites workflow packages the application from a separate ignored publication checkout under the repository's `.local/` directory, leaving this app part of the main GitHub source tree. Do not commit publication credentials, build outputs, or the temporary checkout. Reuse the existing Sites identity for updates.
