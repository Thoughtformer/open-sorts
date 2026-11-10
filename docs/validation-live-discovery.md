# Live discovery validation

November 10, 2026

## Automated

- Sixteen tests passed across search, caching/coalescing, pagination, rate-limit recovery, failure states, public-only normalization, pinned source evidence, preview selection and URL allowlisting, persistence, and old-workspace migration.
- TypeScript checking passed.
- Production build completed with `/api/discover`, `/api/inspect`, and `/api/thumbnail` routes.

## Live local checks

- Unauthenticated API requests returned HTTP 401. The starter's local mock sign-in enabled authenticated testing.
- GitHub LED search returned HTTP 200 and twelve projects.
- GitLab photo search returned HTTP 200 and twelve projects.
- Browser searches loaded real Immich results from GitHub and GitLab using the same card interface.
- The CC0 filter returned GitHub results reporting CC0-1.0, keeping it distinct from other licenses.
- Immich's actual project documentation preview displayed with its source credit.
- A source inspection recorded an immutable Immich revision and linked the README and LICENSE at that revision.
- Reloading restored a newly discovered Immich selection, bookmark, preview credit, and source evidence alongside the original starter selections.
- The additional discovery controls were visually checked at a 390 × 844 mobile viewport; the temporary viewport override was reset afterward.
- The first transport test found that the Worker runtime does not implement `redirect: error`. Adapters now use manual redirect handling and reject non-success statuses rather than following redirects to another host. Live requests succeeded after this repair.

## Limits

No AI interpretation, project execution, code composition, distributed quota enforcement, or comprehensive image-rights audit is implemented. GitLab source pinning and preview extraction remain unavailable. Codeberg returned HTTP 429 during probing and has not been connected. More CC0 asset-library sources require individual adapters and metadata review.
