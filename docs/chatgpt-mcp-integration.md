# Private Two-Way ChatGPT MCP Integration (OpenSorts)

This document describes the private, account-scoped **Model Context Protocol (MCP)** integration implemented for OpenSorts and the exact configuration prerequisites required before live HTTPS testing.

## 1. Provider Access & Fee Policy

- **OpenSorts charges no connector fee.**
- **Verified ChatGPT plan eligibility (per official OpenAI Developer Mode MCP docs):**
  - **Native custom remote HTTPS MCP connectors** in ChatGPT Developer Mode require **ChatGPT Plus (entry-level paid plan), Pro, Team, or Enterprise** and an **HTTPS** remote server URL.
  - **ChatGPT Free** does **not** currently expose Developer Mode custom MCP connectors.
- **Zero-cost fallback for Free plans:** OpenSorts includes **Import draft JSON** in `Creative Projects` (backed by `apps/web/lib/portable-draft.ts`) and **Export Markdown / Export JSON** on Source Board. Users on ChatGPT Free (or any free AI assistant) can ask the assistant to output an OpenSorts draft JSON (including zero-source drafts) and paste it directly into OpenSorts with no connector or paid tier required.

## 2. Implemented Endpoints & Tools

| Endpoint | Purpose | Auth & Caching |
| --- | --- | --- |
| `GET /api/mcp` | Capability & readiness summary (`ready`, `syncEnabled`, `authConfigured`, metadata link) | Static status; `Cache-Control: private, no-store` |
| `POST /api/mcp` | Streamable HTTP JSON-RPC 2.0 (`protocolVersion: "2025-03-26"`): `initialize`, `ping`, `notifications/initialized`, `tools/list`, `tools/call` | `initialize` & `tools/list` return static schemas only; **every `tools/call` requires verified Bearer token** (`401` + RFC 9728 `WWW-Authenticate` otherwise). Body capped at `128 KiB`, sliding rate limit `60 req/min`. |
| `GET /.well-known/oauth-protected-resource` | RFC 9728 OAuth 2.0 Protected Resource Metadata pointing ChatGPT to the configured OAuth issuer | Returns `200` when HTTPS `OPENSORTS_AUTH_URL` is configured; returns honest `503 oauth_not_configured` when unconfigured. |

### MCP Tools (`apps/web/lib/mcp-server.ts`)

1. **`list_my_projects`** (`readOnlyHint: true`) — Lists only the signed-in user's saved Creative Projects (counts, updated timestamps, pending research counts).
2. **`get_my_project`** (`readOnlyHint: true`) — Reads one project owned by the signed-in user, including original notes, guidelines/preferences/parameters, goals, milestones, attached sources, `requestedResearch`, and optional Markdown export brief (`buildCreativeProjectBrief`).
3. **`suggest_sources_by_keyword`** (`readOnlyHint: true`) — Searches the vetted public catalog (`findCuratedProjects`) and returns candidate sources labeled strictly for user review (never auto-attaches).
4. **`preview_project_draft`** (`readOnlyHint: true`) — Turns a brainstorm into a private draft preview (title, original notes, guidelines, goals, milestones, requested research, optional vetted `sourceIds`, **supports zero-source drafts** `sourceIds: []`, optional `suggestKeywords` review suggestions). Writes **nothing** to `workspace_sync`; issues a 15-minute single-use server-stored `confirmationToken` bound to `owner_id` + `idempotencyKey`.
5. **`confirm_save_project_draft`** (`readOnlyHint: false`, `idempotentHint: true`) — Requires `confirm: true` and an unexpired, owner-matching `confirmationToken`. Uses `mcp_idempotency` to prevent duplicate saves and optimistic revision checks on `workspace_sync`. Saved drafts are strictly **private** (`publishedCardId` is never set; `shared_projects` is never written).

## 3. Live HTTPS Configuration Prerequisites (Owner & Codex Handoff)

Live end-to-end testing in ChatGPT requires the following deployment configuration (never commit secrets to git):

1. **HTTPS public deployment URL** (ChatGPT Developer Mode rejects plain `http://` LAN URLs): e.g. `https://<your-opensorts-domain>/api/mcp`.
2. **Cloudflare D1 binding (`DB`) + migrations applied**, including:
   - `0003_workspace_sync.sql`
   - `0004_shared_projects.sql`
   - `0005_community_votes_reviews.sql`
   - `0006_mcp_draft_confirmations.sql`
3. **Worker environment variables / secrets:**
   - `OPENSORTS_SYNC_ENABLED=1`
   - `OPENSORTS_AUTH_URL=https://<your-supabase-project>.supabase.co` (must be HTTPS)
   - `OPENSORTS_AUTH_PUBLISHABLE_KEY=sb_publishable_...`
   - `OPENSORTS_AUTH_PROVIDERS=...` (e.g. `google,github`)
4. **OAuth provider settings (Supabase Auth / OAuth 2.1):**
   - Enable OAuth 2.1 / Dynamic Client Registration (or configure ChatGPT static client credentials) and allow ChatGPT's official OAuth callback URL (`https://chatgpt.com/connector_platform_oauth_redirect`).
   - Issue refresh tokens (`offline_access`) so ChatGPT sessions stay connected across token expiry.

## 4. Owner Steps for Private Testing in ChatGPT (No Public Submission)

1. Open ChatGPT on a **Plus** (or higher) account → **Settings → Advanced / Connectors → Developer Mode → ON**.
2. Click **Create / Add custom MCP server** (keep it **private**; do **not** submit to any public directory).
3. Enter Server URL: `https://<your-opensorts-domain>/api/mcp`, select **OAuth**, complete sign-in with your OpenSorts account.
4. Test read + preview + confirmed zero-source draft write:
   - Ask ChatGPT to list your OpenSorts projects (`list_my_projects`).
   - Brainstorm an idea and ask ChatGPT to preview a zero-source draft (`preview_project_draft`).
   - Review the preview, confirm explicitly, let ChatGPT run `confirm_save_project_draft`, then refresh OpenSorts **Creative Projects** to verify the private draft appears without duplicates.
