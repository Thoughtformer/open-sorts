# Owner catalog ingest

Private operator pipeline. No public page. New Explore cards are committed in `apps/web/lib/ingested-catalog.ts`.

## One command (agents)

In this repo run **`/catalog-ingest`**. The agent scans `bookmarks/`, inspects new repos, classifies them, and applies passing cards.

## Inbox

Drop a Brave or Chrome bookmark HTML export (or a `.txt` of GitHub/GitLab URLs) in:

`C:\Projects\open-sorts\bookmarks`

Brave: Ctrl+Shift+O → three-dot menu → Export bookmarks.

## CLI

From `apps/web`:

```powershell
npm run ingest
```

That is the inspect pass for everything in `bookmarks/`. It skips repos already on Explore. GitHub auth is `GITHUB_TOKEN` or `gh auth token`.

Then the agent writes classified cards and runs `npm run ingest -- apply`. `npm run ingest -- status` shows counts.

Override the folder with `OPENSORTS_INGEST_INBOX` if needed.

To find new repos per taxonomy category (X-first research, dupe and security screens, then this ingest), run **`/catalog-bolster`**. See [catalog bolster](catalog-bolster.md).
