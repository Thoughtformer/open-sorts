# Owner catalog bolster

Private operator loop for growing Explore. No public page.

`/catalog-bolster` runs one deep-research pull **per** discovery category (from `apps/web/lib/taxonomy.ts`), aiming for at least ten new GitHub/GitLab repos each. Search starts on X, then other public sources. Candidates are checked against the existing catalog skip list and public security databases (OSV malware records, OpenSSF Scorecard, GitHub repo flags), written into `bookmarks/bolster-<date>.txt`, then ingested with `/catalog-ingest`.

Pass category names or ids to limit a run. Do not commit unless you want the new cards on the site.

Related: [catalog ingest](catalog-ingest.md).
