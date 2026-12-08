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
  submitCommunityReview,
} from "@/lib/community-projects-server";

function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function GET(request: Request) {
  const db = env.DB;
  if (!db) {
    return json(
      {
        reviews: [],
        available: false,
        reason: "Community reviews are not enabled on this host yet.",
      },
      503,
    );
  }
  const projectId = new URL(request.url).searchParams.get("id")?.trim() ?? "";
  if (!projectId) {
    return json({ error: "A published project ID is required." }, 400);
  }
  const actor = await resolveCommunityActor(request);
  const store = createD1CommunityStore(db);
  try {
    const res = await getCommunityProjectDetails(
      store,
      projectId,
      actor?.id ?? null,
    );
    if (res.status !== 200) {
      return json({ error: res.error }, res.status);
    }
    return json({
      reviews: res.reviews ?? [],
      upvoteCount: res.card?.upvoteCount ?? 0,
      viewerUpvoted: res.card?.viewerUpvoted ?? false,
      available: true,
    });
  } catch (error) {
    console.error("[shared-projects/reviews] GET failed:", error);
    return json(
      {
        reviews: [],
        available: false,
        reason: "Community reviews are temporarily unavailable. Please try again shortly.",
      },
      503,
    );
  }
}

export async function POST(request: Request) {
  const db = env.DB;
  if (!db) {
    return json(
      { error: "Community reviews are not enabled on this host yet." },
      503,
    );
  }
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return json({ error: "Start this request from OpenSorts." }, 403);
  }
  const actor = await resolveCommunityActor(request);
  const rate = checkSlidingRateLimit(
    clientRateKey("shared-projects-reviews", request, actor?.id),
    20,
  );
  if (!rate.allowed) {
    return json({ error: "Too many review requests. Please wait a moment." }, 429);
  }
  const parsed = await readBoundedJson<{
    projectId?: unknown;
    body?: unknown;
  }>(request, 8 * 1024);
  if (!parsed.ok) {
    return json({ error: parsed.error }, parsed.status);
  }
  const payload = parsed.value;
  const projectId =
    typeof payload?.projectId === "string" ? payload.projectId.trim().toLowerCase() : "";
  if (!projectId) {
    return json({ error: "A published project ID is required." }, 400);
  }
  const store = createD1CommunityStore(db);
  try {
    const res = await submitCommunityReview(
      store,
      actor?.id ?? null,
      actor?.label ?? "Signed-in member",
      projectId,
      payload?.body,
    );
    if (res.status !== 201 || !res.review) {
      return json({ error: res.error }, res.status);
    }
    return json({ review: res.review }, 201);
  } catch (error) {
    console.error("[shared-projects/reviews] POST failed:", error);
    return json(
      {
        error: "Community reviews are temporarily unavailable. Please try again shortly.",
      },
      503,
    );
  }
}
