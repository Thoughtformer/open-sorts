import { env } from "cloudflare:workers";
import { resolveCommunityActor } from "@/lib/community-auth";
import {
  checkSlidingRateLimit,
  clientRateKey,
  readBoundedJson,
} from "@/lib/http-guards";
import {
  createD1CommunityStore,
  toggleCommunityUpvote,
} from "@/lib/community-projects-server";

function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function POST(request: Request) {
  const db = env.DB;
  if (!db) {
    return json(
      { error: "Community upvotes are not enabled on this host yet." },
      503,
    );
  }
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return json({ error: "Start this request from OpenSorts." }, 403);
  }
  const actor = await resolveCommunityActor(request);
  const rate = checkSlidingRateLimit(
    clientRateKey("shared-projects-vote", request, actor?.id),
    40,
  );
  if (!rate.allowed) {
    return json({ error: "Too many vote requests. Please wait a moment." }, 429);
  }
  const parsed = await readBoundedJson<{ projectId?: unknown }>(request, 4 * 1024);
  if (!parsed.ok) {
    return json({ error: parsed.error }, parsed.status);
  }
  const body = parsed.value;
  const projectId =
    typeof body?.projectId === "string" ? body.projectId.trim().toLowerCase() : "";
  if (!projectId) {
    return json({ error: "A published project ID is required." }, 400);
  }
  const store = createD1CommunityStore(db);
  try {
    const res = await toggleCommunityUpvote(store, actor?.id ?? null, projectId);
    if (res.status !== 200) {
      return json({ error: res.error }, res.status);
    }
    return json(
      { upvoted: res.upvoted, upvoteCount: res.upvoteCount },
      200,
    );
  } catch (error) {
    console.error("[shared-projects/vote] POST failed:", error);
    return json(
      {
        error: "Community upvotes are temporarily unavailable. Please try again shortly.",
      },
      503,
    );
  }
}
