# OpenSorts account setup

Browsing, local boards and exports remain available in the app without application sign-in. The hosted owner-private Sites demo still has its platform access gate. Public testing requires a deployment that supports anonymous entry.

Cloud sync is off until the host applies the workspace_sync migration and sets OPENSORTS_SYNC_ENABLED=1. The existing Sites account can exercise the private pilot without adding credentials. OPENSORTS_SITES_LOGIN=1 shows the ChatGPT button only where the Sites sign-in endpoint is available. That login path is distinct from external-provider authentication.

Google, GitHub, and passwordless email use one managed Supabase project. Enable the desired providers in that project, register its callback at the provider, and allowlist the actual OpenSorts return origin in Supabase. Configure OPENSORTS_AUTH_URL, OPENSORTS_AUTH_PUBLISHABLE_KEY (sb_publishable_ only), and OPENSORTS_AUTH_PROVIDERS (comma-separated google, github, email). Store provider client secrets in Supabase. Public email links need a production SMTP sender.

A Sites identity and a Supabase identity map to separate cloud boards. Use the same sign-in on each device, and export a backup before switching providers. No board migration by email or cross-provider account linking with Sites is implemented. Cloud writes use the revision for conflict detection and deletion retains a revision to block stale writes.

OpenAI supplies Sign in with ChatGPT on Sites. A separate public integration needs an issued client and the supported enrollment path. xAI/Grok and Anthropic/Claude user sign-in integrations are unavailable in this build. X account OAuth is a distinct provider and is not offered as xAI sign-in. No AI subscription access is requested.

The auth provider may receive email according to provider scope and user consent. OpenSorts stores the account identifier and board, without copying email into its board database or a mailing list. A future mailing list should use a separate, unchecked opt-in and record consent and unsubscribe status in a dedicated email service. No password is collected by OpenSorts.

When cloud sync is enabled, signing in starts sync automatically. A browser with an empty board opens the cloud copy, and an existing local board is uploaded automatically if there is no cloud copy. Conflicting edits and boards associated with a different account require an explicit choice. Deleting the cloud copy pauses sync on the device that deleted it. Other devices respect the deleted revision.

## OpenSorts Pages reservation and Google pilot

Cloudflare Pages project opensorts is reserved at https://opensorts.pages.dev/. No Git integration or deployment was created. Keep the production project unpublished until the full Pages preview and sync checks pass.

1. In the pilot Supabase project, set Authentication URL Configuration to allow the exact OpenSorts return URL https://opensorts.pages.dev/. Add an exact HTTPS test URL separately if the private test runs at a different address. The existing client returns to the root path.
2. In Google Auth Platform create or use a Web application OAuth client. Set the authorized JavaScript origin to https://opensorts.pages.dev and the authorized redirect URI to the exact provider callback shown in Supabase, typically https://<project-ref>.supabase.co/auth/v1/callback. Add the intended testers if Google consent is in Testing.
3. In Supabase Authentication providers, enable Google and save the client ID and secret there. The Google secret stays in that dashboard. The OpenSorts deployment needs only the Supabase URL, publishable key, and OPENSORTS_AUTH_PROVIDERS=google.
4. Validate a private HTTPS preview with an isolated D1 database. Verify that signing in and signing out with two approved Google accounts keeps boards isolated. Test the Pages Functions adapter, then verify across Android and desktop before publishing opensorts.pages.dev.

Reservation verified. Supabase and Google OAuth settings are pending authenticated console access.
