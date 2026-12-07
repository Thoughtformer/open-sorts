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
  return Response.json(
    {
      error: known
        ? error.message
        : "Discovery is unavailable right now. Please try again.",
      retryAt: known ? error.retryAt : undefined,
    },
    {
      status: known ? error.status : 500,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
