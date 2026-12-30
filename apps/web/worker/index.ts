import handler from "vinext/server/fetch-handler";
import { runWithConnectorBinding } from "../lib/connector-context";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";
import { prepareShareWorkerRequest, withShareCacheControl } from "../lib/share-social";

/**
 * Baseline browser protections for every response. script-src keeps
 * 'unsafe-inline' because the framework and layout emit inline bootstrap
 * scripts; moving to nonces is a follow-up. The rest is strict: no framing,
 * no plugins, no base-tag or cross-origin form hijacking.
 */
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' data: blob: https:",
  "connect-src 'self' https: wss:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

function withSecurityHeaders(response: Response): Response {
  // Websocket upgrades and redirects-with-no-body must pass through untouched.
  if (response.status === 101) return response;
  const headers = new Headers(response.headers);
  const set = (name: string, value: string) => {
    if (!headers.has(name)) headers.set(name, value);
  };
  set("Content-Security-Policy", CONTENT_SECURITY_POLICY);
  set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  set("X-Frame-Options", "DENY");
  set("X-Content-Type-Options", "nosniff");
  set("Referrer-Policy", "strict-origin-when-cross-origin");
  set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

const worker = {
  fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
    let binding = ctx.props?.CONNECTORS;
    // Local preview emulates the same request-scoped capability. This branch and
    // the auxiliary service binding are absent from production builds.
    if (import.meta.env.DEV && !binding && env.CONNECTORS) {
      const preview = env.CONNECTORS;
      const expiresAt = Date.now() + 60_000;
      binding = {
        async getContext() {
          if (Date.now() >= expiresAt) return { status: "request_context_expired" };
          return preview.getContext?.() ?? { status: "binding_unavailable" };
        },
        async invoke(connectorId, actionName, args) {
          if (Date.now() >= expiresAt) {
            return { status: "request_context_expired", message: "This request has expired. Please try again." };
          }
          return preview.invoke(connectorId, actionName, args);
        },
      };
    }
    const prepared = prepareShareWorkerRequest(request);
    // Skip in dev so Vite HMR and the preview connector keep working.
    const respond = runWithConnectorBinding(binding, () => handler.fetch(prepared.request, env, ctx));
    if (import.meta.env.DEV) return respond;
    return Promise.resolve(respond).then((response) => {
      if (prepared.cacheControl) {
        return withShareCacheControl(response, prepared.cacheControl);
      }
      return withSecurityHeaders(response);
    });
  },
};

export default worker;
