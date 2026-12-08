import { env } from "cloudflare:workers";
import { createDiscoveryService, DiscoveryError } from "./discovery-server";
import { createGitLabService } from "./gitlab-server";
import { createD1DiscoveryStore } from "./discovery-store";
const store = env.DB ? createD1DiscoveryStore(env.DB) : undefined;
const service = createDiscoveryService({
  store,
  token: env.DISCOVERY_GITHUB_TOKEN ?? "",
  preferRefAndRaw: true,
});
export { service };
export const gitlab = createGitLabService({ store });
export function routeError(error: unknown) {
  const known = error instanceof DiscoveryError;
  const headers: Record<string, string> = { "Cache-Control": "no-store" };
  if (known && error.status === 429 && error.retryAt) {
    const ms = Date.parse(error.retryAt) - Date.now();
    if (Number.isFinite(ms) && ms > 0) {
      headers["Retry-After"] = String(Math.max(1, Math.ceil(ms / 1000)));
    }
  }
  return Response.json(
    {
      error: known
        ? error.message
        : "Discovery is unavailable right now. Please try again.",
      retryAt: known ? error.retryAt : undefined,
    },
    {
      status: known ? error.status : 500,
      headers,
    },
  );
}
