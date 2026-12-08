import { env } from "cloudflare:workers";
import { getChatGPTUser } from "@/app/chatgpt-auth";
import {
  evaluateDiscoveryAccess,
  type DiscoveryAuthResult,
  type DiscoveryRouteKey,
} from "@/lib/discovery-auth";
import { checkSlidingRateLimit, clientRateKey } from "@/lib/http-guards";

export type CommunityActor = {
  id: string;
  label: string;
};

/**
 * Resolves the signed-in account (Supabase managed auth bearer token OR ChatGPT Sites user).
 * Uses redirect: "manual" for Cloudflare Workers compatibility.
 */
export async function resolveCommunityActor(
  request: Request,
): Promise<CommunityActor | null> {
  const authorization = request.headers.get("authorization");
  if (authorization) {
    const url = env.OPENSORTS_AUTH_URL ?? "";
    const key = env.OPENSORTS_AUTH_PUBLISHABLE_KEY ?? "";
    if (!url || !key || !/^Bearer [\w.\-]{10,4096}$/.test(authorization)) {
      return null;
    }
    // Bound outbound token checks per client so junk bearer tokens cannot be
    // turned into unlimited upstream auth requests.
    if (!checkSlidingRateLimit(clientRateKey("auth-verify", request), 120).allowed) {
      return null;
    }
    try {
      const response = await fetch(new URL("/auth/v1/user", url), {
        headers: { authorization, apikey: key },
        redirect: "manual",
        signal: AbortSignal.timeout(6000),
      });
      if (!response.ok || (response.status >= 300 && response.status < 400)) {
        return null;
      }
      const user = (await response.json()) as {
        id?: string;
        email?: string;
        user_metadata?: { full_name?: string; user_name?: string; name?: string };
      };
      if (typeof user.id !== "string" || !/^[\w-]{1,128}$/.test(user.id)) {
        return null;
      }
      const metaName =
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.user_metadata?.user_name ||
        "";
      return {
        id: `managed:${user.id}`,
        label: (metaName || "Signed-in member").slice(0, 60),
      };
    } catch {
      return null;
    }
  }

  const chatUser = await getChatGPTUser();
  if (!chatUser) return null;
  // Never derive a public label from the email address.
  const label = chatUser.fullName || "Signed-in member";
  return {
    id: `sites:${chatUser.userId}`,
    label: label.slice(0, 60),
  };
}

/**
 * Shared access & rate-limit guard for public discovery, inspect, and
 * foundations routes. Anonymous callers are permitted under tight per-IP
 * limits; Sites and Supabase signed-in actors receive higher per-actor limits.
 */
export async function authorizeDiscovery(
  request: Request,
  route: DiscoveryRouteKey,
): Promise<DiscoveryAuthResult> {
  const actor = await resolveCommunityActor(request);
  return evaluateDiscoveryAccess(request, route, actor);
}
