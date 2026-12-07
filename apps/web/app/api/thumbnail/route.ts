import { env } from "cloudflare:workers";
import { getChatGPTUser } from "../../chatgpt-auth";
import { service, routeError } from "@/lib/discovery-route";
import {
  checkSlidingRateLimit,
  clientRateKey,
  isScopedLanHost,
} from "@/lib/http-guards";

export async function GET(request: Request) {
  const actor = await getChatGPTUser();
  const lanAllowed =
    env.OPENSORTS_LAN_DISCOVERY === "1" && isScopedLanHost(request.url);
  if (!actor && !lanAllowed) {
    return Response.json(
      { error: "Sign in to load project previews." },
      { status: 401 },
    );
  }
  if (!actor) {
    const rate = checkSlidingRateLimit(
      clientRateKey("lan-thumbnail", request),
      12,
      60_000,
    );
    if (!rate.allowed) {
      return Response.json(
        {
          error: "Project preview request limit reached.",
          retryAt: new Date(Date.now() + rate.retryAfterSec * 1000).toISOString(),
        },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } },
      );
    }
  }
  try {
    const params = new URL(request.url).searchParams;
    return Response.json(
      {
        thumbnail: await service.thumbnail(params.get("repo") ?? "", {
          allowRestFallback: Boolean(actor) && params.get("auto") !== "1",
        }),
      },
      { headers: { "Cache-Control": "private, max-age=300" } },
    );
  } catch (error) {
    return routeError(error);
  }
}
