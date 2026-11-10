import { env } from "cloudflare:workers";
import { createDiscoveryService, DiscoveryError } from "./discovery-server";
import { createGitLabService } from "./gitlab-server";
const service = createDiscoveryService({
  token: env.DISCOVERY_GITHUB_TOKEN ?? "",
});
export { service };
export const gitlab = createGitLabService();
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
