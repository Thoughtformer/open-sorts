---
name: catalog-ingest
description: Owner-only OpenSorts catalog ingest from the repo bookmarks folder. One command scans that inbox for new GitHub/GitLab URLs, inspects them, classifies onto the discovery taxonomy, and applies catalog rows. Use when the user runs /catalog-ingest, says ingest bookmarks, add repos to OpenSorts, or check the bookmarks folder for new repos.
---

# Catalog ingest

Owner backend only. Do not add a page, route, or button to `apps/web`.

**One call.** Do not ask where the export is. The inbox is `<repo>/bookmarks/` unless they name another path.

## Do this in order

1. From `apps/web` run **`npm run ingest`** (same as `npm run ingest -- run`). It reads every bookmark HTML/JSON/URL list in `bookmarks/`, skips catalog copies, inspects new GitHub repos, and writes `apps/web/.local/ingest-report.json`. It uses `GITHUB_TOKEN`, `DISCOVERY_GITHUB_TOKEN`, or `gh auth token` on its own.
2. Read that report. If inspect failed or the inbox was empty, stop and say so.
3. For each `ready` outcome, write a full `Project`. For `held` / `failed` / `duplicate`, do not publish.
4. Write `apps/web/.local/ingest-classified.json` as `{ "entries": [ ... ] }`.
5. Run `npm run ingest -- apply .local/ingest-classified.json`.
6. Run `npm run ingest -- status` and report published, held, duplicates, failed. Cards live in `apps/web/lib/ingested-catalog.ts`. Do not commit unless asked.

If they already ran inspect this session, reuse `.local/ingest-report.json` and skip step 1 unless they added files since.

## Classified file

```json
{
  "entries": [
    { "status": "publish", "project": { } },
    { "status": "hold", "hold": { "name": "", "source": "", "reason": "" } }
  ]
}
```

Copy inspect evidence onto `project` (`repo`, `source`, `origin`, `evidence`, `license` only when `licenseStatus` is `single-spdx`, `thumbnail` only if `coverFromRepo` is true, `updatedAt`, `homepage`, `keywords` from real topics). Then add editorial fields.

## Editorial rules

Read `docs/discovery-taxonomy.md`. Report `heuristic` is untrusted regex — do not copy it blindly.

- Primary `category` is a taxonomy **name**; `categoryIds` are taxonomy **ids**. One primary plus only earned cross-lists.
- Classify by what someone can make. Developer libraries/harnesses: `developerOnly: true`.
- Ordinary-language `title`, `description`, `possibilities`. `requirements` names real blockers.
- `vetted: true` only on ready inspect with pinned evidence kept.
- Never invent skill ratings or newcomer-friendly.
- Dual/custom license: `license` must be null; say so in requirements.

## Covers

Keep inspect thumbnail only when `coverFromRepo` is true. Never GitHub social-preview / opengraph / `repository-images.githubusercontent.com`. No repo image → omit `thumbnail`.

## Identity

`id` is `github:owner/repo` or `gitlab:group/project` lowercase. Never a second card for a cataloged repo or its fork.
