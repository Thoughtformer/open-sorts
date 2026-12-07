# OpenSorts Account Profile & Attribution Backend Contract (Synced with Codex Backend)

**Frontend owner:** Gemini (`apps/web/lib/profile-settings.ts`, `apps/web/components/settings-dialog.tsx`, `apps/web/components/public-profile-dialog.tsx`, `apps/web/components/publish-project-dialog.tsx`, `apps/web/app/page.tsx`)  
**Backend owner:** Codex (`apps/web/lib/account-profile.ts`, `apps/web/app/api/profile/route.ts`, `apps/web/lib/community-projects-server.ts`)

---

## 1. Profile Payload Schema (`AccountProfile`)

```ts
export type AccountProfile = {
  displayName: string;       // <= 60 chars; required when visibility === "public"
  bio: string;               // <= 500 chars
  avatarUrl: string;         // empty or public HTTPS URL <= 2048 chars (no localhost/IP/creds)
  backgroundUrl: string;     // empty or public HTTPS URL <= 2048 chars (no localhost/IP/creds)
  about: string;             // <= 1500 chars
  visibility: "private" | "public"; // default: "private"
};
```

## 2. Live Endpoints

- **`GET /api/profile`** (authenticated via session cookie or `Authorization: Bearer <token>`): returns `{ profile: AccountProfile }` (`401` if unauthenticated).
- **`PUT /api/profile`** (same auth + same-origin check): accepts JSON `AccountProfile`, validates HTTPS URLs & non-empty `displayName` when `visibility === "public"`, persists to `account_profiles`, returns `{ profile: AccountProfile }`.
- **`GET /api/profile?projectId=<published-card-id>`** (public): returns `{ profile: AccountProfile }` ONLY when the published card's owner has `visibility === "public"`, and returns `404` otherwise.
- **Community cards (`GET /api/shared-projects`):** Carry optional `author: { displayName, avatarUrl, profileUrl }` only for public profiles; private profiles omit `author`. Clicking `card.author` opens `PublicProfileDialog` using `card.id` (`GET /api/profile?projectId=<card.id>`).
