---
name: catalog-bolster
description: Owner-only OpenSorts catalog growth. Deep-research at least 10 new trending, vetted, or popular GitHub/GitLab repos per discovery category (X first, then the rest of the web), skip catalog copies, screen public security databases, ingest passing cards, and report name, summary, and category. Use when the user runs /catalog-bolster, says bolster the catalog, fill Explore categories, find new repos per category, or deep-research OpenSorts catalog gaps.
---

# Catalog bolster

Owner backend only. Do not add a page, route, or button to `apps/web`. Do not commit unless asked.

**One call** covers every taxonomy category unless they name one or more category ids/names. Target **at least 10 new publishable repos per category**. If a category cannot reach 10 after a thorough search, say so with evidence; do not pad with dupes, forks of cataloged projects, or off-taxonomy libraries.

Categories live in `apps/web/lib/taxonomy.ts` and `docs/discovery-taxonomy.md`. Do not copy the list into notes; load it.

## Do this in order

### 1. Skip list and category sheet

From `apps/web`:

```powershell
npm run ingest -- identities
```

Read `apps/web/.local/catalog-identities.json`. Those identities are already on Explore or held. Never propose them.

Load categories (ids, names, descriptions, subcategory names) from `taxonomy.ts` with a short node import. Restrict to named categories if the user passed any.

Create `apps/web/.local/bolster/<YYYY-MM-DD>/` for this run.

### 2. One research pull per category

For **each** category, spawn a separate `generalPurpose` Task. Do not merge categories into one prompt.

- Wave size **4** Tasks at a time (then the next 4). Do not launch all 17 in one turn.
- Each Task prompt is the template in `references/category-research.md`, filled with this category’s id, name, description, subcategories, skip-list path, and output path `apps/web/.local/bolster/<date>/<category-id>.json`.
- Prefer **XSearch** first (last 18 months unless they ask otherwise), then GitHub/GitLab, HN, awesome lists, Product Hunt, blogs. Require real `github.com` / `gitlab.com` repo URLs.
- The researcher must write the JSON file before finishing. If a wave file is missing or has fewer than 10 unique new URLs, one retry for that category only.

### 3. Merge, dupe-check, security screen

Read every `<category-id>.json`. Drop:

- Identities in `catalog-identities.json`
- The same repo proposed twice (keep the first category assignment; note the rest as earned cross-list hints only)
- Non-forge URLs, GitHub reserved paths, gists, and profile pages

For each remaining GitHub repo, screen **before** ingest:

1. `POST https://api.osv.dev/v1/query` with `{"package":{"purl":"pkg:github/OWNER/REPO"}}`. Skip if any result id starts with `MAL-` or the record is labeled malware.
2. OpenSSF Scorecard `GET https://api.securityscorecards.dev/projects/github.com/OWNER/REPO` — informational; do not reject solely for a low score.
3. `gh api repos/OWNER/REPO` — skip if archived, disabled, or `fork: true` of a repo already on the skip list.
4. Web search `OWNER/REPO malware OR stealer OR "supply chain attack"` only when the name is a near-typosquat of a famous tool or OSV/Scorecard looks hostile. Skip on a credible report.

GitLab: same dupe rules; inspect will hold until license pin exists. Still include them in the URL list so they are recorded as held.

Write survivors as one URL per line to `bookmarks/bolster-<YYYY-MM-DD>.txt` (gitignored inbox). Also write `apps/web/.local/bolster/<date>/screen.json` listing kept, skipped-dupe, skipped-security, with reasons.

### 4. Ingest

Read and follow `.grok/skills/catalog-ingest/SKILL.md` in full. The inbox now includes the bolster URL list. Classify onto the taxonomy using inspect evidence; the researcher’s suggested category is a hint, not a command.

If inspect finds zero ready repos, stop after the report of held/failed/dupes. Do not invent cards.

### 5. Operator report

Write `apps/web/.local/bolster/<date>/report.md` and paste the same content in chat. Group by **final** catalog category (after ingest), not the research hint.

For each **published** repo:

- **Name** (catalog title)
- **Repo** (`owner/repo` + source URL)
- **Category** (primary taxonomy name) and any earned `categoryIds`
- **Summary** (one or two sentences from the card description)

Then counts: published, held, ingest-duplicate, security-skipped, research-duplicate, categories below 10. Do not commit.

## Limits

- Keep discovery broad. Do not fill a category with SDKs, boilerplates, or “for tinkerers” libraries unless the category truly has no end-user software; mark those `developerOnly: true`.
- Covers still come from the original repo (catalog-ingest rules).
- This is catalog growth, not a second Explore store.
