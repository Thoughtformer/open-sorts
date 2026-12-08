import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  DISCOVERY_RATE_LIMITS,
  evaluateDiscoveryAccess,
  parseChatGPTUserFromHeaders,
} from "../lib/discovery-auth.ts";
import { resetRateLimitsForTest } from "../lib/http-guards.ts";
import { buildPagesBundle } from "../scripts/build-pages.mjs";

test("parseChatGPTUserFromHeaders ignores spoofed headers when OPENSORTS_SITES_LOGIN is not 1", () => {
  const spoofed = new Headers({
    "oai-authenticated-user-id": "spoof-test",
    "oai-authenticated-user-email": "spoof@example.com",
    "oai-authenticated-user-full-name": "Spoof%20User",
    "oai-authenticated-user-full-name-encoding": "percent-encoded-utf-8",
  });

  assert.equal(parseChatGPTUserFromHeaders(spoofed, undefined), null);
  assert.equal(parseChatGPTUserFromHeaders(spoofed, ""), null);
  assert.equal(parseChatGPTUserFromHeaders(spoofed, "0"), null);
  assert.equal(parseChatGPTUserFromHeaders(spoofed, "true"), null);
});

test("parseChatGPTUserFromHeaders honors Sites headers only when OPENSORTS_SITES_LOGIN is 1", () => {
  const valid = new Headers({
    "oai-authenticated-user-id": "user_123",
    "oai-authenticated-user-email": "member@example.com",
    "oai-authenticated-user-full-name": "Ada%20Lovelace",
    "oai-authenticated-user-full-name-encoding": "percent-encoded-utf-8",
  });

  const user = parseChatGPTUserFromHeaders(valid, "1");
  assert.deepEqual(user, {
    userId: "user_123",
    displayName: "Ada Lovelace",
    email: "member@example.com",
    fullName: "Ada Lovelace",
  });

  const missingEmail = new Headers({ "oai-authenticated-user-id": "user_123" });
  assert.equal(parseChatGPTUserFromHeaders(missingEmail, "1"), null);
});

test("evaluateDiscoveryAccess allows anonymous visitors under tight per-IP limits and returns 429 with Retry-After", async () => {
  resetRateLimitsForTest();
  const now = 2_000_000;
  const max = DISCOVERY_RATE_LIMITS["inspect-shortlist"].anonymousMaxPerMinute;
  const makeRequest = (ip: string) =>
    new Request("https://opensorts.pages.dev/api/inspect/shortlist", {
      method: "POST",
      headers: { "cf-connecting-ip": ip },
    });

  for (let i = 0; i < max; i++) {
    const allowed = evaluateDiscoveryAccess(makeRequest("198.51.100.10"), "inspect-shortlist", null, now);
    assert.equal(allowed.ok, true);
  }

  const blocked = evaluateDiscoveryAccess(makeRequest("198.51.100.10"), "inspect-shortlist", null, now);
  assert.equal(blocked.ok, false);
  if (!blocked.ok) {
    assert.equal(blocked.response.status, 429);
    assert.ok(Number(blocked.response.headers.get("retry-after")) >= 1);
    const body = (await blocked.response.json()) as { error?: string; retryAt?: string };
    assert.match(body.error ?? "", /limit reached/i);
    assert.ok(body.retryAt);
  }

  // A different IP is not blocked by the first IP's bucket.
  const otherIp = evaluateDiscoveryAccess(makeRequest("198.51.100.11"), "inspect-shortlist", null, now);
  assert.equal(otherIp.ok, true);
  resetRateLimitsForTest();
});

test("evaluateDiscoveryAccess gives signed-in actors higher per-actor limits isolated from anonymous IP buckets", () => {
  resetRateLimitsForTest();
  const now = 3_000_000;
  const anonMax = DISCOVERY_RATE_LIMITS["inspect-shortlist"].anonymousMaxPerMinute;
  const authMax = DISCOVERY_RATE_LIMITS["inspect-shortlist"].authenticatedMaxPerMinute;
  assert.ok(authMax > anonMax);

  const req = () =>
    new Request("https://opensorts.pages.dev/api/inspect/shortlist", {
      method: "POST",
      headers: { "cf-connecting-ip": "198.51.100.20" },
    });
  const actor = { id: "managed:acct-1", label: "Signed-in member" };

  // Exhaust anonymous bucket on this IP first.
  for (let i = 0; i < anonMax; i++) {
    assert.equal(evaluateDiscoveryAccess(req(), "inspect-shortlist", null, now).ok, true);
  }
  assert.equal(evaluateDiscoveryAccess(req(), "inspect-shortlist", null, now).ok, false);

  // Signed-in actor on the same IP still gets its full authenticated allowance.
  for (let i = 0; i < authMax; i++) {
    const res = evaluateDiscoveryAccess(req(), "inspect-shortlist", actor, now);
    assert.equal(res.ok, true);
  }
  assert.equal(evaluateDiscoveryAccess(req(), "inspect-shortlist", actor, now).ok, false);
  resetRateLimitsForTest();
});

test("buildPagesBundle emits _routes.json, security _headers, _worker.js, and keeps server/meta files out of static root", () => {
  const tmpRoot = mkdtempSync(path.join(os.tmpdir(), "opensorts-pages-test-"));
  try {
    const clientDir = path.join(tmpRoot, "dist", "client");
    const serverDir = path.join(tmpRoot, "dist", "server");
    mkdirSync(path.join(clientDir, "_next", "static"), { recursive: true });
    mkdirSync(path.join(clientDir, ".vite"), { recursive: true });
    mkdirSync(path.join(serverDir, "ssr"), { recursive: true });
    mkdirSync(path.join(serverDir, ".wrangler"), { recursive: true });

    writeFileSync(path.join(clientDir, "favicon.svg"), "<svg/>");
    writeFileSync(path.join(clientDir, "_next", "static", "app.js"), "console.log(1);");
    writeFileSync(path.join(clientDir, "_headers"), "/_next/static/*\n  Cache-Control: public, max-age=31536000, immutable\n");
    writeFileSync(path.join(clientDir, ".vite", "manifest.json"), "{}");
    writeFileSync(path.join(clientDir, ".assetsignore"), ".vite\n");
    writeFileSync(path.join(clientDir, "wrangler.json"), "{}");

    writeFileSync(path.join(serverDir, "index.js"), "export default { fetch() { return new Response('ok'); } };");
    writeFileSync(path.join(serverDir, "ssr", "chunk.js"), "export const x = 1;");
    writeFileSync(path.join(serverDir, "wrangler.json"), "{}");
    writeFileSync(path.join(serverDir, ".wrangler", "tmp.txt"), "skip");

    const { pagesDir, routes } = buildPagesBundle(tmpRoot);

    assert.equal(existsSync(path.join(pagesDir, "_worker.js", "index.js")), true);
    assert.equal(existsSync(path.join(pagesDir, "_worker.js", "ssr", "chunk.js")), true);
    assert.equal(existsSync(path.join(pagesDir, "_worker.js", "wrangler.json")), false);
    assert.equal(existsSync(path.join(pagesDir, "_worker.js", ".wrangler")), false);

    // Static root contains public assets, never server files or build metadata.
    assert.equal(existsSync(path.join(pagesDir, "favicon.svg")), true);
    assert.equal(existsSync(path.join(pagesDir, "index.js")), false);
    assert.equal(existsSync(path.join(pagesDir, "wrangler.json")), false);
    assert.equal(existsSync(path.join(pagesDir, ".vite")), false);
    assert.equal(existsSync(path.join(pagesDir, ".assetsignore")), false);

    assert.deepEqual(routes.include, ["/*"]);
    assert.ok(routes.exclude.includes("/_next/static/*"));
    assert.ok(routes.exclude.includes("/favicon.svg"));
    assert.equal(routes.exclude.includes("/_worker.js/*"), false);

    const headersText = readFileSync(path.join(pagesDir, "_headers"), "utf8");
    assert.match(headersText, /Content-Security-Policy:/);
    assert.match(headersText, /Strict-Transport-Security: max-age=31536000; includeSubDomains/);
    assert.match(headersText, /X-Frame-Options: DENY/);
    assert.match(headersText, /X-Content-Type-Options: nosniff/);
    assert.match(headersText, /\/_next\/static\/\*/);
  } finally {
    rmSync(tmpRoot, { recursive: true, force: true });
  }
});
