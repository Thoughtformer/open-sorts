# Live discovery, source evidence, and project previews

November 10, 2026

Preserve the first interface while adding server-side source adapters. GitHub and GitLab are the first connections, not the catalog boundary. Repository hosts, CC0 asset libraries, and other source collections will need separate adapters and reuse metadata. Codeberg's initial public API check returned HTTP 429, so it is not presented as working.

## Browse by intent

Use consumer-facing topics rather than programming languages as primary navigation. Current topics cover creative work, music/media, everyday life, games/worlds, learning/research, business/community, and data/maps. Topic classification is a deterministic metadata heuristic and is labeled as inferred in project details. Search is keyword-based, not AI interpretation. GitHub's unsearched opening shelf uses popular self-hosted projects; explicit searches are not restricted to that shelf. GitLab's unsearched shelf uses public projects sorted by stars.

Keep source choice, reported-license filters, and sorting separate from topics. CC0 is an explicit filter rather than a synonym for all open source. Public results with unidentified licenses remain discovery candidates, never approved reusable foundations. GitLab search does not report licenses; source review stays explicit rather than inventing a license.

## Source evidence

GitHub inspection resolves the default-branch commit, then fetches the README and license endpoint using that same immutable revision. Metadata, file paths, excerpt, and links are saved as evidence. This is a snapshot, not a compatibility assessment or legal clearance. Missing license evidence is shown as missing. GitLab snapshot support remains a follow-up.

## Prefer real project visuals

Conservatively find preview/screenshot references in GitHub README images. Resolve relative links against the document path and pinned commit. Exclude badges, logos, avatars, trackers, and unapproved image hosts. Load images directly with no-referrer behavior, keep attribution links, and provide an accurately labeled illustration on failure. The first three eligible projects are checked automatically; further checks are opt-in to preserve API capacity. GitLab previews and broader image-host support remain follow-ups.

## Resource boundaries

Use public source APIs without asking the user for credentials at this stage. Protect endpoints using Sites identity. Cache public data and coalesce identical requests; keep conservative per-isolate request budgets and show retry states. These counters are not a distributed billing or abuse-control system. A server-only GitHub token is optional future configuration, with no credential in browser storage or generated project data.

Documentation: [GitHub search API](https://docs.github.com/en/rest/search/search#search-repositories), [GitHub rate limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api), [GitLab project API](https://docs.gitlab.com/api/projects/).
