/**
 * Shared HTTP abuse-prevention & body-bounding guards for OpenSorts API routes.
 * Prevents oversized JSON DoS payloads and bounds rapid-fire mutation requests.
 */

const rateBuckets = new Map<string, { windowStart: number; count: number }>();

export function checkSlidingRateLimit(
  key: string,
  maxRequests: number,
  windowMs = 60_000,
  nowMs = Date.now(),
): { allowed: true } | { allowed: false; retryAfterSec: number } {
  if (rateBuckets.size > 500) {
    for (const [k, v] of rateBuckets) {
      if (nowMs - v.windowStart > windowMs) {
        rateBuckets.delete(k);
      }
    }
    // Hard cap so a flood of unique keys cannot grow the map without bound.
    // Map iteration is insertion-ordered, so the oldest entries go first.
    while (rateBuckets.size > 5000) {
      const oldest = rateBuckets.keys().next().value;
      if (oldest === undefined) break;
      rateBuckets.delete(oldest);
    }
  }
  const bucket = rateBuckets.get(key);
  if (!bucket || nowMs - bucket.windowStart > windowMs) {
    rateBuckets.set(key, { windowStart: nowMs, count: 1 });
    return { allowed: true };
  }
  if (bucket.count >= maxRequests) {
    const remainingMs = Math.max(1000, windowMs - (nowMs - bucket.windowStart));
    return { allowed: false, retryAfterSec: Math.ceil(remainingMs / 1000) };
  }
  bucket.count += 1;
  return { allowed: true };
}

export function clientRateKey(
  route: string,
  request: Request,
  actorId?: string | null,
): string {
  if (actorId) return `${route}:actor:${actorId}`;
  // Only the Cloudflare-set client IP is trusted. X-Forwarded-For is
  // client-controlled, so it must never choose a rate-limit bucket.
  const ip = request.headers.get("cf-connecting-ip")?.trim() || "unknown";
  return `${route}:ip:${ip.slice(0, 64)}`;
}

export async function readBoundedText(
  request: Request,
  limitBytes: number,
): Promise<
  | { ok: true; text: string }
  | { ok: false; status: number; error: string }
> {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > limitBytes) {
    await request.body?.cancel().catch(() => undefined);
    return {
      ok: false,
      status: 413,
      error: `Request body exceeds the ${Math.round(limitBytes / 1024)} KiB safety limit.`,
    };
  }
  const reader = request.body?.getReader();
  if (!reader) {
    return { ok: false, status: 400, error: "Request body is required." };
  }
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limitBytes) {
        await reader.cancel().catch(() => undefined);
        return {
          ok: false,
          status: 413,
          error: `Request body exceeds the ${Math.round(limitBytes / 1024)} KiB safety limit.`,
        };
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    return { ok: true, text };
  } finally {
    reader.releaseLock();
  }
}

/**
 * Reads at most `limitBytes` of a fetch Response body and never buffers more.
 * Returns null when the body is missing; truncates (does not throw) on overflow
 * so callers that only need a prefix (README / HTML previews) stay cheap.
 */
export async function readBoundedResponseText(
  response: Response,
  limitBytes: number,
): Promise<string | null> {
  const reader = response.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      const room = limitBytes - size;
      if (value.byteLength >= room) {
        text += decoder.decode(value.subarray(0, Math.max(0, room)));
        await reader.cancel().catch(() => undefined);
        return text;
      }
      size += value.byteLength;
      text += decoder.decode(value, { stream: true });
    }
    return text + decoder.decode();
  } finally {
    reader.releaseLock();
  }
}

export async function readBoundedJson<T = unknown>(
  request: Request,
  limitBytes: number,
): Promise<
  | { ok: true; value: T }
  | { ok: false; status: number; error: string }
> {
  const raw = await readBoundedText(request, limitBytes);
  if (!raw.ok) return raw;
  try {
    return { ok: true, value: JSON.parse(raw.text) as T };
  } catch {
    return { ok: false, status: 400, error: "Request body must be valid JSON." };
  }
}

export function resetRateLimitsForTest() {
  rateBuckets.clear();
}

/**
 * Returns true ONLY for loopback or private RFC1918 / mDNS `.local` hosts so
 * an optional local-network discovery flag (`OPENSORTS_LAN_DISCOVERY=1`) can
 * never weaken authentication on a public hosted domain.
 */
export function isScopedLanHost(urlOrHost: string): boolean {
  let host = urlOrHost.trim().toLowerCase();
  if (host.includes("://")) {
    try {
      // URL#hostname keeps the brackets on IPv6 literals ("[::1]").
      host = new URL(host).hostname.toLowerCase().replace(/^\[|\]$/g, "");
    } catch {
      return false;
    }
  } else {
    host = host.replace(/^\[([^\]]+)\](?::\d+)?$/, "$1").replace(/:\d+$/, "");
  }
  if (!host) return false;
  if (host === "localhost" || host === "127.0.0.1" || host === "::1") return true;
  if (host.endsWith(".local") && /^[a-z0-9.-]+$/.test(host)) return true;
  if (/^10(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}$/.test(host)) return true;
  if (/^192\.168(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){2}$/.test(host)) return true;
  if (/^172\.(?:1[6-9]|2\d|3[01])(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){2}$/.test(host)) {
    return true;
  }
  return false;
}
