import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createDiscoveryService,
  DiscoveryError,
  isGitHubRateLimitResponse,
  normalizeProject,
  parseGitInfoRefsHead,
  safeGitHubRedirectPath,
} from "../lib/discovery-server.ts";
import {
  buildShortlistBrief,
  parseGitHubShortlist,
  verifyGitHubShortlist,
} from "../lib/shortlist-brief.ts";
import {
  buildWorkspaceBrief,
  formatPinnedLicenseEvidence,
} from "../lib/workspace-handoff.ts";
import { initialState, registerProjects } from "../lib/workspace.ts";
import type { Project } from "../lib/catalog.ts";

function makeRepo(overrides: Record<string, unknown> = {}) {
  return {
    id: 101,
    name: "marked",
    full_name: "markedjs/marked",
    html_url: "https://github.com/markedjs/marked",
    description: "A markdown parser and compiler.",
    default_branch: "master",
    stargazers_count: 35000,
    updated_at: "2026-04-10T00:00:00Z",
    archived: false,
    fork: false,
    disabled: false,
    private: false,
    topics: ["markdown", "parser"],
    license: { spdx_id: "MIT", name: "MIT License" },
    ...overrides,
  };
}

function makeGitInfoRefsBody(sha: string, branch = "main") {
  const pkt = (line: string) =>
    `${(line.length + 4).toString(16).padStart(4, "0")}${line}`;
  return (
    pkt("# service=git-upload-pack\n") +
    "0000" +
    pkt(`${sha} HEAD\0multi_ack symref=HEAD:refs/heads/${branch} agent=git/2.45\n`) +
    pkt(`${sha} refs/heads/${branch}\n`) +
    "0000"
  );
}

test("safeGitHubRedirectPath allows bounded named and numeric api.github.com repo targets only", () => {
  assert.equal(
    safeGitHubRedirectPath("https://api.github.com/repos/ggml-org/ggml"),
    "/repos/ggml-org/ggml",
  );
  assert.equal(
    safeGitHubRedirectPath("https://api.github.com/repositories/541358209"),
    "/repositories/541358209",
  );
  assert.equal(
    safeGitHubRedirectPath("/repositories/541358209/license"),
    "/repositories/541358209/license",
  );
  assert.equal(safeGitHubRedirectPath("https://evil.example/repos/a/b"), null);
  assert.equal(safeGitHubRedirectPath("http://api.github.com/repos/a/b"), null);
  assert.equal(
    safeGitHubRedirectPath("https://user:pass@api.github.com/repos/a/b"),
    null,
  );
  assert.equal(
    safeGitHubRedirectPath("https://api.github.com/repos/a/../b"),
    null,
  );
  assert.equal(
    safeGitHubRedirectPath("https://api.github.com/repositories/not-numeric"),
    null,
  );
});

test("inspect follows bounded same-host redirects (including numeric /repositories/<id>) and uses canonical identity for all follow-up calls", async () => {
  const sha = "a".repeat(40);
  const apiPaths: string[] = [];
  const fetcher: typeof fetch = async (input) => {
    const url = new URL(String(input));
    apiPaths.push(url.pathname);
    if (url.pathname === "/repos/ggerganov/ggml") {
      return new Response(null, {
        status: 301,
        headers: { location: "https://api.github.com/repositories/541358209" },
      });
    }
    if (url.pathname === "/repositories/541358209") {
      return Response.json(
        makeRepo({
          id: 541358209,
          name: "ggml",
          full_name: "ggml-org/ggml",
          html_url: "https://github.com/ggml-org/ggml",
          default_branch: "master",
        }),
      );
    }
    if (url.pathname === "/repos/ggml-org/ggml/commits") {
      return Response.json([{ sha }]);
    }
    if (url.pathname === "/repos/ggml-org/ggml/license") {
      return Response.json({
        path: "LICENSE",
        encoding: "base64",
        license: { spdx_id: "MIT" },
        content: Buffer.from("MIT License\nPermission is hereby granted").toString("base64"),
      });
    }
    if (url.pathname === "/repos/ggml-org/ggml/readme") {
      return Response.json({
        path: "README.md",
        encoding: "base64",
        content: Buffer.from("# ggml\nTensor library for machine learning.").toString("base64"),
      });
    }
    return new Response("Not found", { status: 404 });
  };

  const service = createDiscoveryService({ fetcher, preferRefAndRaw: false });
  const inspected = await service.inspect("ggerganov/ggml");
  assert.equal(inspected.repo, "ggml-org/ggml");
  assert.equal(inspected.requestedRepo, "ggerganov/ggml");
  assert.equal(inspected.source, "https://github.com/ggml-org/ggml");
  assert.equal(inspected.evidence?.revision, sha);
  assert.deepEqual(apiPaths, [
    "/repos/ggerganov/ggml",
    "/repositories/541358209",
    "/repos/ggml-org/ggml/commits",
    "/repos/ggml-org/ggml/license",
    "/repos/ggml-org/ggml/readme",
  ]);
  assert.ok(
    !apiPaths.slice(2).some((p) => p.includes("ggerganov")),
    "follow-up calls must use canonical repo identity",
  );
});

test("inspect rejects cross-host redirects and redirect loops", async () => {
  const crossHost = createDiscoveryService({
    fetcher: async () =>
      new Response(null, {
        status: 301,
        headers: { location: "https://evil.example/repos/a/b" },
      }),
  });
  await assert.rejects(
    () => crossHost.inspect("old/repo"),
    (err: unknown) => err instanceof DiscoveryError && err.status === 502,
  );

  const loop = createDiscoveryService({
    fetcher: async () =>
      new Response(null, {
        status: 301,
        headers: { location: "https://api.github.com/repositories/999" },
      }),
  });
  await assert.rejects(
    () => loop.inspect("old/repo"),
    (err: unknown) => err instanceof DiscoveryError && err.status === 502,
  );
});

test("direct inspect flags archived and forked repos without relaxing search exclusions", async () => {
  const archivedRaw = makeRepo({
    name: "atom",
    full_name: "atom/atom",
    html_url: "https://github.com/atom/atom",
    archived: true,
    fork: false,
  });
  const forkRaw = makeRepo({
    name: "Spoon-Knife",
    full_name: "octocat/Spoon-Knife",
    html_url: "https://github.com/octocat/Spoon-Knife",
    archived: false,
    fork: true,
  });

  // Default discovery normalization still excludes archived and fork repositories
  assert.equal(normalizeProject(archivedRaw, "2026-04-20T00:00:00Z"), null);
  assert.equal(normalizeProject(forkRaw, "2026-04-20T00:00:00Z"), null);

  const sha = "b".repeat(40);
  const service = createDiscoveryService({
    fetcher: async (input) => {
      const { pathname } = new URL(String(input));
      if (pathname === "/repos/atom/atom") return Response.json(archivedRaw);
      if (pathname === "/repos/octocat/Spoon-Knife") return Response.json(forkRaw);
      if (pathname.endsWith("/commits")) return Response.json([{ sha }]);
      if (pathname.endsWith("/license"))
        return Response.json({
          path: "LICENSE.md",
          encoding: "base64",
          license: { spdx_id: "MIT" },
          content: Buffer.from("MIT License").toString("base64"),
        });
      if (pathname.endsWith("/readme"))
        return Response.json({
          path: "README.md",
          encoding: "base64",
          content: Buffer.from("Hello").toString("base64"),
        });
      return new Response("Not found", { status: 404 });
    },
  });

  const archived = await service.inspect("atom/atom");
  assert.equal(archived.archived, true);
  assert.equal(archived.fork, undefined);

  const fork = await service.inspect("octocat/Spoon-Knife");
  assert.equal(fork.archived, undefined);
  assert.equal(fork.fork, true);

  let state = registerProjects(initialState, [archived, fork]);
  state = { ...state, selected: [archived.id, fork.id] };
  const brief = buildWorkspaceBrief(state, Object.values(state.projects));
  assert.match(brief, /Repository status: Archived \(read-only \/ unmaintained\)/);
  assert.match(brief, /Repository status: Fork \(verify upstream origin and divergence\)/);
});

test("ordinary 403 does not trigger GitHub rate-limit cooldown, whereas real quota 403/429 does", async () => {
  assert.equal(
    isGitHubRateLimitResponse(
      403,
      new Headers({ "x-ratelimit-remaining": "55" }),
      '{"message":"Repository access blocked"}',
    ),
    false,
  );
  assert.equal(
    isGitHubRateLimitResponse(
      403,
      new Headers({ "x-ratelimit-remaining": "0" }),
      '{"message":"API rate limit exceeded"}',
    ),
    true,
  );
  assert.equal(
    isGitHubRateLimitResponse(429, new Headers(), '{"message":"Too many requests"}'),
    true,
  );

  const sha = "c".repeat(40);
  let calls = 0;
  const service = createDiscoveryService({
    fetcher: async (input) => {
      calls++;
      const { pathname } = new URL(String(input));
      if (pathname === "/repos/private/blocked") {
        return new Response('{"message":"Repository access blocked"}', {
          status: 403,
          headers: { "x-ratelimit-remaining": "54" },
        });
      }
      if (pathname === "/repos/ok/repo") {
        return Response.json(
          makeRepo({
            name: "repo",
            full_name: "ok/repo",
            html_url: "https://github.com/ok/repo",
          }),
        );
      }
      if (pathname.endsWith("/commits")) return Response.json([{ sha }]);
      if (pathname.endsWith("/license"))
        return Response.json({
          path: "LICENSE",
          encoding: "base64",
          license: { spdx_id: "MIT" },
          content: Buffer.from("MIT License").toString("base64"),
        });
      if (pathname.endsWith("/readme"))
        return Response.json({
          path: "README.md",
          encoding: "base64",
          content: Buffer.from("# ok").toString("base64"),
        });
      if (pathname === "/repos/quota/hit") {
        return new Response('{"message":"API rate limit exceeded"}', {
          status: 403,
          headers: {
            "x-ratelimit-remaining": "0",
            "x-ratelimit-reset": String(Math.floor(Date.now() / 1000) + 120),
          },
        });
      }
      return new Response("Not found", { status: 404 });
    },
  });

  await assert.rejects(
    () => service.inspect("private/blocked"),
    (err: unknown) => err instanceof DiscoveryError && err.status === 403 && !err.retryAt,
  );

  // Because ordinary 403 did not set a cooldown, the very next repo succeeds.
  const ok = await service.inspect("ok/repo");
  assert.equal(ok.repo, "ok/repo");

  // Real quota 403 maps to 429 with retryAt and pauses subsequent requests.
  await assert.rejects(
    () => service.inspect("quota/hit"),
    (err: unknown) => err instanceof DiscoveryError && err.status === 429 && Boolean(err.retryAt),
  );
  const callsAfterQuota = calls;
  await assert.rejects(
    () => service.inspect("another/repo"),
    (err: unknown) => err instanceof DiscoveryError && err.status === 429,
  );
  assert.equal(calls, callsAfterQuota, "paused service must not issue another upstream fetch");
});

test("dual and custom licenses preserve pinned evidence without falsely inferring permissive labels", async () => {
  const sha = "d".repeat(40);
  const service = createDiscoveryService({
    preferRefAndRaw: true,
    fetcher: async (input) => {
      const url = new URL(String(input));
      if (url.hostname === "api.github.com" && url.pathname === "/repos/antiboredom/videogrep") {
        return Response.json(
          makeRepo({
            name: "videogrep",
            full_name: "antiboredom/videogrep",
            html_url: "https://github.com/antiboredom/videogrep",
            default_branch: "master",
            license: { spdx_id: "NOASSERTION", name: "Other" },
          }),
        );
      }
      if (url.hostname === "api.github.com" && url.pathname === "/repos/rust-lang/rust") {
        return Response.json(
          makeRepo({
            name: "rust",
            full_name: "rust-lang/rust",
            html_url: "https://github.com/rust-lang/rust",
            default_branch: "main",
            license: { spdx_id: "NOASSERTION", name: "Other" },
          }),
        );
      }
      if (url.pathname.includes("/git/trees/")) {
        const paths = url.pathname.includes("videogrep")
          ? ["LICENSE", "README.md"]
          : ["LICENSE-APACHE", "LICENSE-MIT", "COPYRIGHT", "README.md"];
        return Response.json({ tree: paths.map((path) => ({ path, type: "blob" })) });
      }
      if (url.hostname === "github.com" && url.pathname.endsWith("/info/refs")) {
        const branch = url.pathname.includes("videogrep") ? "master" : "main";
        return new Response(makeGitInfoRefsBody(sha, branch), { status: 200 });
      }
      if (url.hostname === "raw.githubusercontent.com") {
        if (url.pathname === `/antiboredom/videogrep/${sha}/LICENSE`) {
          return new Response(
            "ANTI-CAPITALIST SOFTWARE LICENSE (v 1.4)\nCopyright 2021 Sam Lavigne",
            { status: 200 },
          );
        }
        if (url.pathname === `/rust-lang/rust/${sha}/LICENSE-APACHE`) {
          return new Response("Apache License\nVersion 2.0, January 2004", { status: 200 });
        }
        if (url.pathname === `/rust-lang/rust/${sha}/LICENSE-MIT`) {
          return new Response("Permission is hereby granted, free of charge...", { status: 200 });
        }
        if (url.pathname === `/rust-lang/rust/${sha}/COPYRIGHT`) {
          return new Response(
            "Rust is dual-licensed under the Apache License, Version 2.0 and the MIT license.",
            { status: 200 },
          );
        }
        if (url.pathname.endsWith("/README.md")) {
          return new Response("# Project README\nOverview text.", { status: 200 });
        }
        return new Response("Not found", { status: 404 });
      }
      return new Response("Not found", { status: 404 });
    },
  });

  const videogrep = await service.inspect("antiboredom/videogrep");
  assert.equal(videogrep.license, null);
  assert.equal(videogrep.evidence?.license, null);
  assert.equal(videogrep.evidence?.licenseStatus, "custom-or-unrecognized");
  assert.equal(videogrep.evidence?.licensePath, "LICENSE");
  assert.match(videogrep.evidence?.licenseExcerpt ?? "", /ANTI-CAPITALIST SOFTWARE LICENSE/);
  assert.equal(videogrep.evidence?.retrievalMode, "ref-and-raw");

  const vgFormatted = formatPinnedLicenseEvidence(videogrep, videogrep.source);
  assert.match(vgFormatted.label, /Custom or unrecognized license/i);
  assert.doesNotMatch(vgFormatted.label, /\bMIT\b/);

  const rust = await service.inspect("rust-lang/rust");
  assert.equal(rust.license, null);
  assert.equal(rust.evidence?.licenseStatus, "dual-or-multi-file");
  assert.ok((rust.evidence?.additionalLicensePaths?.length ?? 0) >= 2);
  const rustFormatted = formatPinnedLicenseEvidence(rust, rust.source);
  assert.match(rustFormatted.label, /Multiple or dual license files detected/i);
  assert.ok(rustFormatted.additionalLicenseUrls.some((u) => u.endsWith("/LICENSE-MIT")));
  assert.ok(rustFormatted.additionalLicenseUrls.some((u) => u.endsWith("/COPYRIGHT")));

  // Preserve stale-MIT and license-mismatch protections
  const staleMit: Project = {
    ...videogrep,
    license: "MIT",
    evidence: {
      revision: sha,
      checkedAt: "2026-04-20T00:00:00Z",
      license: null,
      licensePath: "LICENSE",
      readmePath: "README.md",
      readmeExcerpt: "hi",
    },
  };
  assert.equal(
    formatPinnedLicenseEvidence(staleMit, staleMit.source).label,
    "Unknown / see file",
  );
});

test("low-request ref-plus-raw path lists the pinned root without speculative raw requests and falls back cleanly to REST when unavailable", async () => {
  const sha = "e".repeat(40);
  assert.equal(parseGitInfoRefsHead(makeGitInfoRefsBody(sha, "main"), "main"), sha);

  let restCalls = 0;
  let refRawCalls = 0;
  const hybridService = createDiscoveryService({
    preferRefAndRaw: true,
    fetcher: async (input) => {
      const url = new URL(String(input));
      if (url.hostname === "api.github.com") {
        restCalls++;
        if (url.pathname === "/repos/markedjs/marked") {
          return Response.json(makeRepo({ license: { spdx_id: "NOASSERTION" } }));
        }
        if (url.pathname === `/repos/markedjs/marked/git/trees/${sha}`) {
          return Response.json({ tree: ["LICENSE.md", "README.md"].map((path) => ({ path, type: "blob" })) });
        }
        return new Response("Unexpected REST call", { status: 500 });
      }
      refRawCalls++;
      if (url.hostname === "github.com" && url.pathname === "/markedjs/marked.git/info/refs") {
        return new Response(makeGitInfoRefsBody(sha, "master"), { status: 200 });
      }
      if (url.hostname === "raw.githubusercontent.com") {
        if (url.pathname === `/markedjs/marked/${sha}/LICENSE.md`) {
          return new Response('## Contribution License Agreement\nContributions are distributed under the MIT license.\n## Marked\nPermission is hereby granted, free of charge\nThe above copyright notice and this permission notice shall be included\nTHE SOFTWARE IS PROVIDED "AS IS"', { status: 200 });
        }
        if (url.pathname === `/markedjs/marked/${sha}/README.md`) {
          return new Response("# Marked\nFast Markdown parser.", { status: 200 });
        }
        return new Response("Not found", { status: 404 });
      }
      return new Response("Not found", { status: 404 });
    },
  });

  const hybrid = await hybridService.inspect("markedjs/marked");
  assert.equal(restCalls, 2, "hybrid path uses metadata and the pinned root tree");
  assert.equal(refRawCalls, 3);
  assert.equal(hybrid.evidence?.retrievalMode, "ref-and-raw");
  assert.equal(hybrid.evidence?.revision, sha);
  assert.equal(hybrid.evidence?.licensePath, "LICENSE.md");
  assert.equal(hybrid.evidence?.license, "MIT");

  // Fallback to REST when info/refs and raw.githubusercontent.com fail
  const fallbackPaths: string[] = [];
  const fallbackService = createDiscoveryService({
    preferRefAndRaw: true,
    fetcher: async (input) => {
      const url = new URL(String(input));
      if (url.hostname === "github.com" || url.hostname === "raw.githubusercontent.com") {
        return new Response("Unavailable", { status: 503 });
      }
      fallbackPaths.push(url.pathname);
      if (url.pathname === "/repos/markedjs/marked") return Response.json(makeRepo());
      if (url.pathname === "/repos/markedjs/marked/commits") return Response.json([{ sha }]);
      if (url.pathname.includes("/git/trees/")) return new Response(null, { status: 404 });
      if (url.pathname === "/repos/markedjs/marked/license") {
        return Response.json({
          path: "LICENSE.md",
          encoding: "base64",
          license: { spdx_id: "MIT" },
          content: Buffer.from("MIT License").toString("base64"),
        });
      }
      if (url.pathname === "/repos/markedjs/marked/readme") {
        return Response.json({
          path: "README.md",
          encoding: "base64",
          content: Buffer.from("# Marked").toString("base64"),
        });
      }
      return new Response("Not found", { status: 404 });
    },
  });

  const fallback = await fallbackService.inspect("markedjs/marked");
  assert.equal(fallback.evidence?.retrievalMode, "rest-api");
  assert.equal(fallback.evidence?.revision, sha);
  assert.equal(fallback.evidence?.licensePath, "LICENSE.md");
  assert.deepEqual(fallbackPaths, [
    "/repos/markedjs/marked",
    "/repos/markedjs/marked/commits",
    `/repos/markedjs/marked/git/trees/${sha}`,
    "/repos/markedjs/marked/license",
    "/repos/markedjs/marked/readme",
  ]);
});

test("shortlist parser and verifier report per-row failures with zero silent drops", async () => {
  const sampleFixture = readFileSync(
    new URL("./fixtures/shortlist-sample.txt", import.meta.url),
    "utf8",
  );
  const parsedFixture = parseGitHubShortlist(sampleFixture);
  assert.equal(parsedFixture.length, 8);
  assert.equal(parsedFixture[7].ok, false);
  assert.match(parsedFixture[7].ok ? "" : parsedFixture[7].reason, /Unsupported host/i);

  const multiline = [
    "https://github.com/markedjs/marked",
    "https://github.com/markedjs/marked.git", // duplicate
    "https://github.com/private/forbidden", // ordinary 403 — must NOT stop next rows
    "https://github.com/ggerganov/ggml/tree/master", // moved repo
    "https://github.com/gorious/gutendex", // 404
    "not a url at all", // invalid
    "https://github.com/triggers/quota", // 429 — stops remaining rows cleanly
    "https://github.com/after/quota", // reported as rate-limited, never silently dropped
  ].join("\n");

  const sha = "f".repeat(40);
  const inspectedRepos: string[] = [];
  const result = await verifyGitHubShortlist({
    input: multiline,
    goal: "Evaluate candidate libraries",
    now: () => Date.parse("2026-04-20T12:00:00.000Z"),
    inspectRepo: async (repo): Promise<Project> => {
      inspectedRepos.push(repo);
      if (repo === "markedjs/marked") {
        return {
          id: "gh-1",
          name: "marked",
          title: "marked",
          description: "Markdown parser",
          category: "Developer Tools",
          source: "https://github.com/markedjs/marked",
          repo: "markedjs/marked",
          license: "MIT",
          art: "notes",
          requirements: "Review setup",
          keywords: ["markdown"],
          possibilities: [],
          evidence: {
            revision: sha,
            checkedAt: "2026-04-20T12:00:00.000Z",
            license: "MIT",
            licensePath: "LICENSE.md",
            licenseStatus: "single-spdx",
            readmePath: "README.md",
            readmeExcerpt: "# Marked",
            retrievalMode: "ref-and-raw",
          },
        };
      }
      if (repo === "private/forbidden") {
        throw new DiscoveryError(403, "GitHub refused access to this repository (HTTP 403).");
      }
      if (repo === "ggerganov/ggml") {
        return {
          id: "gh-2",
          name: "ggml",
          title: "ggml",
          description: "Tensor library",
          category: "Developer Tools",
          source: "https://github.com/ggml-org/ggml",
          repo: "ggml-org/ggml",
          requestedRepo: "ggerganov/ggml",
          license: "MIT",
          art: "notes",
          requirements: "Review setup",
          keywords: ["tensor"],
          possibilities: [],
          evidence: {
            revision: sha,
            checkedAt: "2026-04-20T12:00:00.000Z",
            license: "MIT",
            licensePath: "LICENSE",
            licenseStatus: "single-spdx",
            readmePath: "README.md",
            readmeExcerpt: "# ggml",
            retrievalMode: "ref-and-raw",
          },
        };
      }
      if (repo === "gorious/gutendex") {
        throw new DiscoveryError(404, "That public GitHub repository could not be found.");
      }
      if (repo === "triggers/quota") {
        throw new DiscoveryError(
          429,
          "GitHub rate limit reached.",
          "2026-04-20T12:15:00.000Z",
        );
      }
      throw new Error(`Unexpected inspect call for ${repo}`);
    },
  });

  // Zero silent drops: all 8 input lines are represented in rows and in Markdown
  assert.equal(result.rows.length, 8);
  assert.equal(result.summary.total, 8);
  assert.equal(result.summary.verified, 2);
  assert.equal(result.summary.failed, 6);
  assert.equal(result.summary.rateLimited, 2);
  assert.deepEqual(inspectedRepos, [
    "markedjs/marked",
    "private/forbidden",
    "ggerganov/ggml",
    "gorious/gutendex",
    "triggers/quota",
  ]);

  const markdown = buildShortlistBrief({
    goal: "Evaluate candidate libraries",
    rows: result.rows,
    checkedAt: result.checkedAt,
  });
  assert.equal(markdown, result.markdown);
  assert.match(markdown, /No entries were silently dropped/);
  assert.match(markdown, /Canonical repository: `ggml-org\/ggml` \(redirected from `ggerganov\/ggml`\)/);
  assert.match(markdown, /Line 2 .*Duplicate entry/);
  assert.match(markdown, /Line 3 .*HTTP 403/);
  assert.match(markdown, /Line 5 .*HTTP 404/);
  assert.match(markdown, /Line 6 .*not a url at all/);
  assert.match(markdown, /Line 7 .*HTTP 429.*2026-04-20T12:15:00.000Z/);
  assert.match(markdown, /Line 8 .*after\/quota.*HTTP 429/);
});

test("only GitHub repository metadata 404s are negative-cached, and they expire", async () => {
  for (const status of [403, 404, 429, 503]) {
    let clock = Date.UTC(2026, 10, 27);
    let requests = 0;
    const service = createDiscoveryService({
      now: () => clock,
      fetcher: async () => {
        requests++;
        return new Response(null, { status, headers: status === 429 ? { "Retry-After": "1" } : {} });
      },
    });
    const expected = status === 503 ? 502 : status;
    await assert.rejects(service.inspect("example/fixture"), { status: expected });
    clock += 2000;
    await assert.rejects(service.inspect("example/fixture"), { status: expected });
    assert.equal(requests, status === 404 ? 1 : 2);
    if (status === 404) {
      clock += 60_000;
      await assert.rejects(service.inspect("example/fixture"), { status: 404 });
      assert.equal(requests, 2);
    }
  }
});

test("recorded twelve-row shortlist preserves evidence boundaries offline", async () => {
  // Recorded public replay identities and root paths. File bodies below are bounded test snippets.
  const cases = [
    ["rust-lang/rust", "b8794ab3b96cbe1cd0698ecec35b7ffcedc9e995", "COPYRIGHT LICENSE-APACHE LICENSE-MIT", null],
    ["antiboredom/videogrep", "b24dd7580339c793677d04c256cafdf4e2e16b2b", "LICENSE", null],
    ["markedjs/marked", "393e1dc2acc2f8a28a0a685d51ef0838327fec86", "LICENSE", "MIT"],
    ["ggml-org/ggml", "bb877c0c51f38c52ee2d5e41d58e3d0c20f3fed4", "LICENSE", "MIT"],
    ["atom/atom", "1c3bd35ce238dc0491def9e1780d04748d8e18af", "LICENSE.md", "MIT"],
    ["octocat/boysenberry-repo-1", "d09e445076bbcd163fc9abfbe6d2fce09a611281", "", null],
    ["octocat/Spoon-Knife", "d0dd1f61b33d64e29d8bc1372a94ef6a2fee76a9", "", null],
    ["johnfactotum/foliate-js", "78914aef4466eb960965702401634c2cb348e9b1", "LICENSE", "MIT"],
    ["m-bain/whisperX", "8d8e43bf3698dd1df4b011c0f1a8dd1d468ae365", "LICENSE", "BSD-2-Clause"],
    ["WordPress/openverse", "ad8a393cf3f791329150871ca7bd8789328c06c8", "LICENSE", "MIT"],
  ] as const;
  const fetchedFiles = new Map<string, string>();
  const service = createDiscoveryService({
    preferRefAndRaw: true,
    fetcher: async (input) => {
      const url = new URL(String(input));
      if (url.pathname === "/repos/ggerganov/ggml") {
        return new Response(null, { status: 301, headers: { location: "/repos/ggml-org/ggml" } });
      }
      const fixture = cases.find(([repo]) => url.pathname.startsWith(
        url.hostname === "api.github.com" ? `/repos/${repo}` : `/${repo}`,
      ));
      if (!fixture) return new Response(null, { status: 404 });
      const [repo, sha, fileNames, license] = fixture;
      const files = fileNames.split(" ").filter(Boolean);
      if (url.pathname === `/repos/${repo}`) {
        return Response.json(makeRepo({
          full_name: repo, html_url: `https://github.com/${repo}`,
          archived: repo === "atom/atom", fork: repo === "octocat/boysenberry-repo-1",
          license: { spdx_id: license ?? "NOASSERTION" },
        }));
      }
      if (url.pathname === `/${repo}.git/info/refs`) return new Response(makeGitInfoRefsBody(sha, "master"));
      if (url.pathname === `/repos/${repo}/git/trees/${sha}`) {
        return Response.json({ tree: files.map((path) => ({ path, type: "blob" })) });
      }
      const file = files.find((path) => url.pathname === `/${repo}/${sha}/${path}`);
      assert.ok(file, `unexpected follow-up URL: ${url.href}`);
      const body = repo === "antiboredom/videogrep" ? "ANTI-CAPITALIST LICENSE\n\nCopyright" :
        repo === "rust-lang/rust" ? "The Rust Project is dual-licensed under Apache 2.0 and MIT" :
        `${license} License\n\nCopyright`;
      fetchedFiles.set(`https://github.com/${repo}/blob/${sha}/${file}`, body);
      return new Response(body);
    },
  });
  const input = cases.map(([repo]) => repo === "ggml-org/ggml" ? "ggerganov/ggml" : repo);
  const result = await verifyGitHubShortlist({
    input: [...input, "gorious/gutendex", "https://gitlab.com/gitlab-org/gitlab"].join("\n"),
    inspectRepo: service.inspect,
  });
  assert.deepEqual(result.summary, { total: 12, verified: 10, failed: 2, rateLimited: 0 });
  for (const [index, [repo, sha, paths, license]] of cases.entries()) {
    const row = result.rows[index];
    assert.equal(row.status, "verified");
    if (row.status !== "verified") continue;
    assert.equal(row.repo, repo);
    assert.equal(row.project.evidence?.revision, sha);
    assert.equal(row.project.evidence?.license, license);
    const display = formatPinnedLicenseEvidence(row.project, row.project.source);
    if (paths) {
      assert.ok(display.licenseUrl && display.licenseExcerpt);
      assert.ok(fetchedFiles.get(display.licenseUrl)?.includes(display.licenseExcerpt));
    } else {
      assert.equal(display.licenseUrl, null);
    }
  }
  assert.match(result.markdown, /Terms not interpreted/);
  assert.equal(result.markdown.match(/Model, media, data, and third-party terms were not checked/g)?.length, 10);
});
