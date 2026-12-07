import assert from "node:assert/strict";
import test from "node:test";
import {
  checkSlidingRateLimit,
  clientRateKey,
  isScopedLanHost,
  readBoundedResponseText,
  resetRateLimitsForTest,
} from "../lib/http-guards.ts";
import {
  createMemoryCommunityStore,
  MAX_REVIEWS_PER_AUTHOR,
  submitCommunityReview,
} from "../lib/community-projects-server.ts";
import { ImportError, importForgeRepository } from "../lib/connect-repo-server.ts";

test("rate-limit keys ignore client-controlled X-Forwarded-For", () => {
  const spoofed = new Request("https://opensorts.test/api/x", {
    headers: { "x-forwarded-for": "203.0.113.9" },
  });
  const real = new Request("https://opensorts.test/api/x", {
    headers: { "cf-connecting-ip": "198.51.100.4", "x-forwarded-for": "203.0.113.9" },
  });
  assert.equal(clientRateKey("r", spoofed), "r:ip:unknown");
  assert.equal(clientRateKey("r", real), "r:ip:198.51.100.4");
  assert.equal(clientRateKey("r", real, "managed:abc"), "r:actor:managed:abc");
});

test("rate limiter survives a flood of unique keys and still limits", () => {
  resetRateLimitsForTest();
  const now = 1_000_000;
  for (let i = 0; i < 12_000; i++) checkSlidingRateLimit(`flood:${i}`, 5, 60_000, now);
  assert.equal(checkSlidingRateLimit("late", 1, 60_000, now).allowed, true);
  assert.equal(checkSlidingRateLimit("late", 1, 60_000, now).allowed, false);
  resetRateLimitsForTest();
});

test("readBoundedResponseText stops reading at the limit", async () => {
  let pulled = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      pulled += 1;
      controller.enqueue(new TextEncoder().encode("x".repeat(1000)));
      if (pulled > 10_000) controller.close();
    },
  });
  const text = await readBoundedResponseText(new Response(body), 2500);
  assert.equal(text?.length, 2500);
  assert.ok(pulled < 20, `read ${pulled} chunks`);
  assert.equal(await readBoundedResponseText(new Response("hello"), 100), "hello");
});

test("LAN guard handles bracketed IPv6 and rejects mapped public addresses", () => {
  assert.equal(isScopedLanHost("http://[::1]:3000/api/discover"), true);
  assert.equal(isScopedLanHost("http://[::ffff:8.8.8.8]/api/discover"), false);
  assert.equal(isScopedLanHost("https://example.com/"), false);
});

test("a member can leave at most MAX_REVIEWS_PER_AUTHOR reviews per project", async () => {
  const store = createMemoryCommunityStore();
  await store.upsertCard("owner", {
    id: "shared-demo",
    name: "Demo",
    description: "Demo",
    category: "x",
    origin: "github",
    repo: "a/b",
    sourceUrl: "https://github.com/a/b",
    homepage: null,
    forgeVisibility: "public",
    coverUrl: null,
    coverCredit: null,
    additionalImageUrls: [],
    license: "MIT",
    sharedAt: new Date().toISOString(),
  });
  for (let i = 0; i < MAX_REVIEWS_PER_AUTHOR; i++) {
    const ok = await submitCommunityReview(store, "u1", "Sam", "shared-demo", `Review number ${i}`);
    assert.equal(ok.status, 201);
  }
  const extra = await submitCommunityReview(store, "u1", "Sam", "shared-demo", "One review too many");
  assert.equal(extra.status, 429);
  const other = await submitCommunityReview(store, "u2", "Kai", "shared-demo", "A different member");
  assert.equal(other.status, 201);
});

function githubFetcher(calls: string[], homepageResponse: () => Response) {
  return (async (input: RequestInfo | URL) => {
    const url = String(input);
    calls.push(url);
    if (url.startsWith("https://api.github.com/repos/")) {
      return Response.json({
        name: "demo",
        full_name: "owner/demo",
        private: false,
        description: "d",
        homepage: "https://example.com/",
        default_branch: "main",
        license: { spdx_id: "MIT" },
      });
    }
    if (url.startsWith("https://raw.githubusercontent.com/")) return new Response("", { status: 404 });
    return homepageResponse();
  }) as typeof fetch;
}

test("homepage preview never follows a redirect to a non-public host", async () => {
  const calls: string[] = [];
  const redirect = () => new Response(null, { status: 302, headers: { location: "https://127.0.0.1/admin" } });
  const result = await importForgeRepository("https://github.com/owner/demo", {
    fetcher: githubFetcher(calls, redirect),
  });
  assert.equal(result.repo, "owner/demo");
  assert.deepEqual(calls.filter((u) => u.includes("127.0.0.1")), []);
});

test("homepage preview ignores non-HTML responses and imports still succeed", async () => {
  const calls: string[] = [];
  const binary = () => new Response("%PDF-1.7", { headers: { "content-type": "application/pdf" } });
  const result = await importForgeRepository("https://github.com/owner/demo", {
    fetcher: githubFetcher(calls, binary),
  });
  assert.deepEqual(result.candidateImages, []);
});

test("import failures that are ours are ImportError; upstream failures are not trusted for display", async () => {
  await assert.rejects(importForgeRepository("not a repo"), ImportError);
  const boom = (async () => {
    throw new TypeError("secret-token-ghp_abc leaked in transport error");
  }) as typeof fetch;
  await assert.rejects(
    importForgeRepository("https://github.com/owner/demo", { fetcher: boom, privateToken: "ghp_abc" }),
    (error: unknown) => !(error instanceof ImportError),
  );
});
