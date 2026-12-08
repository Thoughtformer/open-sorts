# Security Policy

OpenSorts is an early-stage project. Please report vulnerabilities privately rather than in a public issue.

## Reporting

Use GitHub's **Report a vulnerability** button on the repository's Security tab (private advisory), or email `thoughtformerstudio@proton.me` if private advisories are unavailable. Include what you found, how to reproduce it, and the impact you believe it has. You should get an acknowledgement within a few days.

For abuse reports, privacy requests, or DMCA / copyright takedowns, see `/legal` in the app or email `thoughtformerstudio@proton.me`.

## Scope

In scope: the web app in `apps/web`, including the `/api/*` routes, account sync, community publishing, share links, and the connect-repository flow.

Particularly interested in:

- Anything that exposes or persists a `privateToken` supplied to `/api/connect-repo`.
- Reading or writing another account's workspace, profile, cards, votes, or reviews.
- Server-side request abuse through repository metadata (homepage, README, image URLs).
- Cross-site scripting or unsafe URL rendering from repository or community content.

Out of scope: findings that need a compromised device, denial of service through sheer traffic volume, and vulnerabilities in third-party services (GitHub, GitLab, Supabase, Cloudflare).

## Handling secrets

Never commit `.env*`, `.dev.vars*`, tokens, or Cloudflare/Sites project identifiers. The server-only `DISCOVERY_GITHUB_TOKEN` must stay a Worker secret. If you believe a secret was committed, report it privately.
