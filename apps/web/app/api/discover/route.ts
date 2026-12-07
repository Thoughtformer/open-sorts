import { env } from "cloudflare:workers";
import { getChatGPTUser } from "../../chatgpt-auth";
import { service, gitlab, routeError } from "@/lib/discovery-route";
import {
  checkSlidingRateLimit,
  clientRateKey,
  isScopedLanHost,
} from "@/lib/http-guards";

const ALLOWED_PER_PAGE = new Set([12, 24, 36]);

export async function GET(request: Request) {
  const actor = await getChatGPTUser();
  const lanDiscoveryAllowed =
    env.OPENSORTS_LAN_DISCOVERY === "1" && isScopedLanHost(request.url);
  if (!actor && !lanDiscoveryAllowed)
    return Response.json(
      { error: "Sign in to search GitHub and GitLab." },
      { status: 401 },
    );
  if (!actor && lanDiscoveryAllowed) {
    const rate = checkSlidingRateLimit(
      clientRateKey("lan-discover", request),
      12,
      60_000,
    );
    if (!rate.allowed) {
      return Response.json(
        {
          error: "LAN discovery rate limit reached. Try again in a moment.",
          retryAt: new Date(Date.now() + rate.retryAfterSec * 1000).toISOString(),
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSec) },
        },
      );
    }
  }
  try {
    const params = new URL(request.url).searchParams;
    const source = params.get("source") ?? "github",
      license = params.get("license") ?? "any",
      sort = params.get("sort") ?? "featured",
      rawPerPage = Number(params.get("perPage") ?? "12"),
      perPage = ALLOWED_PER_PAGE.has(rawPerPage) ? rawPerPage : 12;
    if (
      !["github", "gitlab"].includes(source) ||
      (source === "gitlab" && license !== "any")
    )
      return Response.json(
        { error: "Choose a supported source and license filter." },
        { status: 400 },
      );
    const result =
      source === "gitlab"
        ? await gitlab.search(
            params.get("q") ?? "",
            params.get("category") ?? "Everything",
            Number(params.get("page") ?? "1"),
            sort,
            params.get("subcategory") ?? "",
            perPage,
          )
        : await service.search(
            params.get("q") ?? "",
            params.get("category") ?? "Everything",
            Number(params.get("page") ?? "1"),
            license,
            sort,
            params.get("subcategory") ?? "",
            perPage,
          );
    return Response.json(result, {
      headers: { "Cache-Control": "private, max-age=60" },
    });
  } catch (error) {
    return routeError(error);
  }
}
