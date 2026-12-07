import { publicationCutoff } from "@/lib/community-projects-server";
import { env } from "cloudflare:workers";
import { resolveCommunityActor } from "@/lib/community-auth";
import { checkSlidingRateLimit, clientRateKey, readBoundedJson } from "@/lib/http-guards";
import { emptyAccountProfile, parseAccountProfile, publicAccountProfile } from "@/lib/account-profile";

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET(request: Request) {
  const db = env.DB;
  if (!db) return json({ error: "Profile storage is unavailable." }, 503);
  try {
    const projectId = new URL(request.url).searchParams.get("projectId");
    if (projectId !== null) {
      if (!projectId || projectId.length > 128) return json({ error: "Profile not found." }, 404);
      const row = await db.prepare(
        "SELECT p.payload FROM shared_projects s JOIN account_profiles p ON p.owner_id = s.owner_id WHERE s.id = ? AND p.visibility = 'public' AND json_extract(s.payload, '$.licenseEvidence.checkedAt') > ?",
      ).bind(projectId, publicationCutoff()).first<{ payload: string }>();
      const profile = publicAccountProfile(row?.payload);
      return profile ? json({ profile }) : json({ error: "Profile not found." }, 404);
    }
    const actor = await resolveCommunityActor(request);
    if (!actor) return json({ error: "Sign in to view your profile." }, 401);
    const row = await db.prepare(
      "SELECT payload FROM account_profiles WHERE owner_id = ?",
    ).bind(actor.id).first<{ payload: string }>();
    return json({ profile: row ? parseAccountProfile(JSON.parse(row.payload)) : emptyAccountProfile });
  } catch {
    return json({ error: "Profile storage is unavailable." }, 503);
  }
}

export async function PUT(request: Request) {
  const db = env.DB;
  if (!db) return json({ error: "Profile storage is unavailable." }, 503);
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return json({ error: "Start this request from OpenSorts." }, 403);
  }
  const actor = await resolveCommunityActor(request);
  if (!actor) return json({ error: "Sign in to edit your profile." }, 401);
  if (!checkSlidingRateLimit(clientRateKey("profile-write", request, actor.id), 20).allowed) {
    return json({ error: "Too many profile changes. Try again shortly." }, 429);
  }
  const parsed = await readBoundedJson(request, 16 * 1024);
  if (!parsed.ok) return json({ error: parsed.error }, parsed.status);
  const profile = parseAccountProfile(parsed.value);
  if (!profile) return json({ error: "Choose a visibility and use HTTPS links for profile images." }, 400);
  if (profile.visibility === "public" && !profile.displayName) {
    return json({ error: "Enter a display name for your public profile." }, 400);
  }
  try {
    await db.prepare(
      "INSERT INTO account_profiles (owner_id, visibility, payload) VALUES (?, ?, ?) ON CONFLICT(owner_id) DO UPDATE SET visibility = excluded.visibility, payload = excluded.payload",
    ).bind(actor.id, profile.visibility, JSON.stringify(profile)).run();
    return json({ profile });
  } catch {
    return json({ error: "Could not save your profile." }, 503);
  }
}
