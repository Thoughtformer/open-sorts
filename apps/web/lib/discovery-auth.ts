import { checkSlidingRateLimit, clientRateKey } from "./http-guards.ts";

export type ChatGPTUser = {
  userId: string;
  displayName: string;
  email: string;
  fullName: string | null;
};

export type DiscoveryRouteKey =
  | "discover"
  | "thumbnail"
  | "inspect"
  | "inspect-shortlist"
  | "foundations"
  | "foundations-render";

export type DiscoveryRateTier = {
  anonymousMaxPerMinute: number;
  authenticatedMaxPerMinute: number;
  label: string;
};

export const DISCOVERY_RATE_LIMITS: Record<DiscoveryRouteKey, DiscoveryRateTier> = {
  discover: {
    anonymousMaxPerMinute: 12,
    authenticatedMaxPerMinute: 60,
    label: "Search",
  },
  thumbnail: {
    anonymousMaxPerMinute: 20,
    authenticatedMaxPerMinute: 120,
    label: "Project preview",
  },
  inspect: {
    anonymousMaxPerMinute: 10,
    authenticatedMaxPerMinute: 60,
    label: "Source inspection",
  },
  "inspect-shortlist": {
    anonymousMaxPerMinute: 3,
    authenticatedMaxPerMinute: 15,
    label: "Shortlist verification",
  },
  foundations: {
    anonymousMaxPerMinute: 30,
    authenticatedMaxPerMinute: 120,
    label: "Foundations",
  },
  "foundations-render": {
    anonymousMaxPerMinute: 10,
    authenticatedMaxPerMinute: 60,
    label: "Remix builder",
  },
};

const USER_ID_HEADER = "oai-authenticated-user-id";
const USER_EMAIL_HEADER = "oai-authenticated-user-email";
const USER_FULL_NAME_HEADER = "oai-authenticated-user-full-name";
const USER_FULL_NAME_ENCODING_HEADER =
  "oai-authenticated-user-full-name-encoding";
const PERCENT_ENCODED_UTF8 = "percent-encoded-utf-8";

export type HeaderReader = {
  get(name: string): string | null;
};

export function parseChatGPTUserFromHeaders(
  requestHeaders: HeaderReader,
  sitesLoginFlag?: string,
): ChatGPTUser | null {
  if (sitesLoginFlag !== "1") return null;

  const userId = requestHeaders.get(USER_ID_HEADER);
  const email = requestHeaders.get(USER_EMAIL_HEADER);
  if (!userId || !email) return null;

  const encodedFullName = requestHeaders.get(USER_FULL_NAME_HEADER);
  const fullName =
    encodedFullName &&
    requestHeaders.get(USER_FULL_NAME_ENCODING_HEADER) === PERCENT_ENCODED_UTF8
      ? safeDecodeURIComponent(encodedFullName)
      : null;

  return {
    userId,
    displayName: fullName ?? email,
    email,
    fullName,
  };
}

export type DiscoveryAuthActor = {
  id: string;
  label: string;
};

export type DiscoveryAuthResult =
  | { ok: true; actor: DiscoveryAuthActor | null }
  | { ok: false; response: Response };

/**
 * Pure policy evaluator for public discovery, inspection, and foundation routes.
 * Anonymous visitors are allowed under tight per-IP limits; signed-in callers
 * (ChatGPT Sites or Supabase managed auth) receive higher per-actor limits.
 */
export function evaluateDiscoveryAccess(
  request: Request,
  route: DiscoveryRouteKey,
  actor: DiscoveryAuthActor | null,
  nowMs = Date.now(),
): DiscoveryAuthResult {
  const tier = DISCOVERY_RATE_LIMITS[route];
  const limit = actor
    ? tier.authenticatedMaxPerMinute
    : tier.anonymousMaxPerMinute;
  const key = clientRateKey(route, request, actor?.id);
  const rate = checkSlidingRateLimit(key, limit, 60_000, nowMs);
  if (!rate.allowed) {
    return {
      ok: false,
      response: Response.json(
        {
          error: `${tier.label} request limit reached. Try again in ${rate.retryAfterSec}s.`,
          retryAt: new Date(nowMs + rate.retryAfterSec * 1000).toISOString(),
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(rate.retryAfterSec),
            "Cache-Control": "no-store",
          },
        },
      ),
    };
  }
  return { ok: true, actor };
}

function safeDecodeURIComponent(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}
