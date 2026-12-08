import { env } from "cloudflare:workers";
import { resolveCommunityActor } from "@/lib/community-auth";
import {
  checkSlidingRateLimit,
  clientRateKey,
  readBoundedJson,
} from "@/lib/http-guards";
import {
  createD1CommunityStore,
  getCommunityProjectDetails,
  listPublishedCommunityProjects,
  publishCommunityProject,
  recheckDueCommunityProject,
  unpublishCommunityProject,
  verifyPublicForgeRepository,
} from "@/lib/community-projects-server";

function json(body: unknown, status = 200, cache = "private, no-store") {
  return Response.json(body, { status, headers: { "Cache-Control": cache } });
}

// Re-verification calls GitHub/GitLab and writes to D1, so anonymous page
// views must not be able to trigger it more than about once a minute per isolate.
let lastRecheckAt = 0;
const RECHECK_INTERVAL_MS = 60_000;

export async function GET(request: Request) {
  const readRate = checkSlidingRateLimit(clientRateKey("shared-projects-get", request), 120);
  if (!readRate.allowed) {
    return json({ error: "Too many requests. Please wait a moment." }, 429);
  }
  const db = env.DB;
  if (!db) {
    return json(
      {
        cards: [],
        available: false,
        reason: "Community projects are not enabled on this host yet.",
      },
      503,
    );
  }
  const actor = await resolveCommunityActor(request);
  const store = createD1CommunityStore(db);
  try {
    const id = new URL(request.url).searchParams.get("id");
    if (Date.now() - lastRecheckAt >= RECHECK_INTERVAL_MS) {
      lastRecheckAt = Date.now();
      await recheckDueCommunityProject(db, id).catch(() => undefined);
    }
    if (id) {
      const res = await getCommunityProjectDetails(store, id, actor?.id ?? null);
      if (res.status !== 200) {
        return json({ error: res.error }, res.status);
      }
      return json({ card: res.card, reviews: res.reviews ?? [] });
    }
    const cards = await listPublishedCommunityProjects(store, actor?.id ?? null);
    return json({ cards, available: true });
  } catch (error) {
    console.error("[shared-projects] GET failed:", error);
    return json(
      {
        cards: [],
        available: false,
        reason: "Community projects are temporarily unavailable. Please try again shortly.",
      },
      503,
    );
  }
}

export async function POST(request: Request) {
  const db = env.DB;
  if (!db) {
    return json(
      {
        error: "Publishing community project cards is not enabled on this host yet.",
      },
      503,
    );
  }
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return json({ error: "Start this request from OpenSorts." }, 403);
  }
  const actor = await resolveCommunityActor(request);
  const rate = checkSlidingRateLimit(
    clientRateKey("shared-projects-post", request, actor?.id),
    20,
  );
  if (!rate.allowed) {
    return json({ error: "Too many publish requests. Please wait a moment." }, 429);
  }
  const parsed = await readBoundedJson(request, 32 * 1024);
  if (!parsed.ok) {
    return json({ error: parsed.error }, parsed.status);
  }
  const store = createD1CommunityStore(db);
  const body = parsed.value;
  try {
    const res = await publishCommunityProject(
      store,
      actor?.id ?? null,
      body,
      verifyPublicForgeRepository,
    );
    if (res.status !== 200 || !res.card) {
      return json({ error: res.error || "Could not publish project card." }, res.status);
    }
    return json({ card: res.card }, 200);
  } catch (error) {
    console.error("[shared-projects] POST failed:", error);
    return json(
      {
        error: "Community publishing is temporarily unavailable. Please try again shortly.",
      },
      503,
    );
  }
}

export async function DELETE(request: Request) {
  const db = env.DB;
  if (!db) return json({ error: "Shared database is unavailable." }, 503);
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return json({ error: "Start this request from OpenSorts." }, 403);
  }
  const actor = await resolveCommunityActor(request);
  const id = new URL(request.url).searchParams.get("id") ?? "";
  const store = createD1CommunityStore(db);
  try {
    const res = await unpublishCommunityProject(store, actor?.id ?? null, id);
    if (res.status !== 200) {
      return json({ error: res.error || "Could not unpublish card." }, res.status);
    }
    return json({ deleted: true, id }, 200);
  } catch {
    return json({ error: "Could not remove shared card right now." }, 503);
  }
}
