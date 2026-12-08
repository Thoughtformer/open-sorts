# Deploying OpenSorts on Cloudflare Pages

This guide covers deploying OpenSorts to Cloudflare Pages (`opensorts.pages.dev` and private preview branches) using the `vinext` Pages bundle adapter.

## 1. Build the Pages bundle

From `apps/web`:

```bash
npm ci
npm run typecheck
npm run lint
npm test
npm run build:pages
```

`npm run build:pages` runs `vinext build` and then `scripts/build-pages.mjs`, assembling `apps/web/dist/pages/`:
- Static assets from `dist/client/`
- `_worker.js/` from `dist/server/` (uploaded with `--no-bundle`)
- `_routes.json` excluding static assets from Worker invocation
- `_headers` applying baseline security headers (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) to all static assets plus immutable caching on `/_next/static/*`

## 2. Cloudflare Pages project settings

In **Cloudflare Dashboard → Workers & Pages → `opensorts` → Settings**:

1. **Runtime (Preview and Production):**
   - **Compatibility flags:** `nodejs_compat`
   - **Compatibility date:** `2026-05-15` or newer (e.g. `2026-12-01`)
2. **Preview access (before public launch):**
   - Under **General → Preview access**, click **Restrict previews** so preview URLs (`*.opensorts.pages.dev`) require Cloudflare Access sign-in.
   - Keep the production branch (`main`) unpublished until pre-launch verification passes.

## 3. Environment variables, secrets, and bindings

### Required / optional for Pages

| Name | Type | Purpose |
| --- | --- | --- |
| `DISCOVERY_GITHUB_TOKEN` | Secret | Fine-grained GitHub personal access token with **zero repository scopes** (public read-only quota). Never commit to git. |
| `DB` | D1 binding | Cloudflare D1 database for discovery cache/budget, optional cloud workspace sync, and community features. |
| `OPENSORTS_SYNC_ENABLED` | Env var (`"1"`) | Enables cloud workspace sync once `DB` and migrations are applied. Leave unset for local-only mode. |
| `OPENSORTS_AUTH_URL` | Env var | Exact HTTPS Supabase project URL (`https://<project-ref>.supabase.co`) for optional managed sign-in. |
| `OPENSORTS_AUTH_PUBLISHABLE_KEY` | Env var | Supabase publishable key (`sb_publishable_...` only; never a service-role or secret key). |
| `OPENSORTS_AUTH_PROVIDERS` | Env var | Comma-separated enabled providers (e.g. `google` or `google,github,email`). |

### Flags that MUST remain UNSET on Cloudflare Pages

- **`OPENSORTS_SITES_LOGIN`**: Must be **unset** (or not `"1"`). When unset, `app/chatgpt-auth.ts` ignores all `oai-authenticated-*` headers so clients cannot spoof Sites identities on non-Sites hosts.
- **`OPENSORTS_LAN_DISCOVERY`**: Must be **unset** on public hosts.

## 4. Database migrations (D1)

Migrations `0000`–`0003` are Drizzle-generated and `0004`–`0007` are hand-written SQL files in `apps/web/drizzle/` (see `apps/web/drizzle/README.md`).

Apply all migrations (`0000` through `0007`) to the isolated preview or production D1 database before enabling `OPENSORTS_SYNC_ENABLED=1`:

```bash
cd apps/web
npx wrangler d1 migrations apply DB --remote
```

*(Requires a Wrangler login with `d1:write` scope; run `npx wrangler login` if your token only has `pages:write`.)*

## 5. Edge rate limiting (before lifting Cloudflare Access)

In-memory Worker rate limits in `lib/http-guards.ts` are per-isolate. Before opening `opensorts.pages.dev` to public traffic:
- Configure a **Cloudflare WAF Rate Limiting rule** on `/api/*` (for example, `60 requests / 10 seconds` per IP on `/api/*`, with tighter rules on `/api/inspect/shortlist` and `/api/connect-repo`).
- Keep `DISCOVERY_GITHUB_TOKEN` set so the D1-backed minute (`20/min`), hourly (`480/hr`), and daily (`4,000/day`) budgets in `lib/discovery-server.ts` protect shared GitHub quota.

## 6. Supabase & Google OAuth redirect allow-list

When enabling managed sign-in (see also `docs/account-sign-in.md`):
- **Supabase → Authentication → URL Configuration:** Allowlist ONLY the exact HTTPS origins:
  - `https://opensorts.pages.dev/`
  - `https://preview.opensorts.pages.dev/` (if testing on preview)
- **Google Auth Platform (Web OAuth client):**
  - Authorized JavaScript origins: `https://opensorts.pages.dev` (and `https://preview.opensorts.pages.dev` for preview testing)
  - Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`
- Store the Google OAuth client secret in Supabase only — never in Cloudflare Pages or git.

## 7. Deploy commands

### Private preview deployment

```bash
npx --prefix apps/web wrangler pages deploy apps/web/dist/pages \
  --project-name=opensorts \
  --branch=preview \
  --no-bundle
```

### Production deployment (only after preview smoke tests pass)

```bash
npx --prefix apps/web wrangler pages deploy apps/web/dist/pages \
  --project-name=opensorts \
  --branch=main \
  --no-bundle
```

## 8. Pre-launch smoke test

Run against `https://preview.opensorts.pages.dev` (using a Cloudflare Access Service Token if testing past the Access gate):

1. `GET /api/sync-options` with spoofed `oai-authenticated-user-id: spoof-test` and `oai-authenticated-user-email: spoof@example.com` → must return `siteSignedIn: false, siteIdentity: null` (or `302` to Cloudflare Access when unauthenticated).
2. `GET /api/discover?q=music` → returns `200` with `Cache-Control: public, ...` and full security headers (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options: DENY`).
3. `GET /favicon.svg` → returns `200` with `_headers` security headers (`Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options: DENY`).
4. `GET /api/mcp` → returns `ready: false` while paused.
