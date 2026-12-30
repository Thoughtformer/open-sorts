# Bookmark inbox

Drop a Brave/Chrome bookmark export (`.html`) or a list of GitHub/GitLab URLs (`.txt`) here.

Then run `/catalog-ingest` in this repo, or from `apps/web`:

```powershell
npm run ingest
```

The agent classifies and applies after inspect. Copies already on OpenSorts are skipped.

`/catalog-bolster` may drop a `bolster-<date>.txt` URL list here after per-category research. That file is gitignored like other inbox dumps.
