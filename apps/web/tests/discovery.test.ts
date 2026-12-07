import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createDiscoveryService,
  buildQuery,
  sourceReadmeExcerpt,
  normalizeProject,
  DiscoveryError,
} from "../lib/discovery-server.ts";
import { createGitLabService } from "../lib/gitlab-server.ts";
import { findThumbnail, safeThumbnailUrl } from "../lib/thumbnails.ts";
import { readState, registerProjects, initialState } from "../lib/workspace.ts";
const revision = "a".repeat(40);
const repo = {
  full_name: "example/lighting",
  name: "Lighting",
  private: false,
  archived: false,
  fork: false,
  description: "LED lighting controls",
  default_branch: "main",
  license: { spdx_id: "MIT" },
  stargazers_count: 12,
};
const result = () => ({
  items: [repo],
  total_count: 20,
  incomplete_results: false,
});
const fake = (fn: (url: string) => Response | Promise<Response>) =>
  (async (url: unknown) => fn(String(url))) as typeof fetch;

test("search input cannot remove public-only constraints and CC0 is explicit", () => {
  const q = buildQuery(
    "I want to build LED software private:true",
    "Everything",
    "cc0-1.0",
  );
  assert.match(q.query, /license:cc0-1.0/);
  assert.match(q.query, /is:public/);
  assert.doesNotMatch(q.query, /private:true/);
  assert.throws(
    () => buildQuery("x".repeat(601), "Everything"),
    DiscoveryError,
  );
  assert.throws(() => buildQuery("test", "invented"), DiscoveryError);
});
test("private and malformed upstream results are excluded", () => {
  assert.equal(normalizeProject({ ...repo, private: true }, "today"), null);
  assert.equal(
    normalizeProject({ ...repo, full_name: "../bad" }, "today"),
    null,
  );
  const p = normalizeProject({ ...repo, html_url: "javascript:bad" }, "today")!;
  assert.equal(p.source, "https://github.com/example/lighting");
  assert.equal(p.license, "MIT");
});
test("concurrent searches share one upstream call and cached pages retain pagination", async () => {
  let calls = 0;
  const service = createDiscoveryService({
    fetcher: fake(() => {
      calls++;
      return Response.json(result());
    }),
  });
  const [a, b] = await Promise.all([
    service.search("led"),
    service.search("led"),
  ]);
  assert.deepEqual(a, b);
  await service.search("led");
  assert.equal(calls, 1);
  assert.equal(a.hasMore, true);
  await service.search("led", "Everything", 2);
  assert.equal(calls, 2);
});
test("upstream throttling surfaces a retry time and blocks repeated requests", async () => {
  let time = 1_800_000,
    calls = 0;
  const service = createDiscoveryService({
    now: () => time,
    fetcher: fake(() => {
      calls++;
      return new Response("", {
        status: 429,
        headers: { "retry-after": "30" },
      });
    }),
  });
  await assert.rejects(
    service.search("led"),
    (e: unknown) =>
      e instanceof DiscoveryError && e.status === 429 && !!e.retryAt,
  );
  await assert.rejects(service.search("other"));
  assert.equal(calls, 1);
  time += 31_000;
  await assert.rejects(service.search("other"));
  assert.equal(calls, 2);
});
test("unreachable and malformed source responses are not reported as empty success", async () => {
  const down = createDiscoveryService({
    fetcher: fake(() => {
      throw new Error("network");
    }),
  });
  await assert.rejects(
    down.search("led"),
    (e: unknown) => e instanceof DiscoveryError && e.status === 503,
  );
  const malformed = createDiscoveryService({
    fetcher: fake(() => Response.json({ items: null })),
  });
  await assert.rejects(
    malformed.search("led"),
    (e: unknown) => e instanceof DiscoveryError && e.status === 502,
  );
});
test("inspection pins license and readme requests to the same immutable revision", async () => {
  const paths: string[] = [];
  const service = createDiscoveryService({
    fetcher: fake((url) => {
      paths.push(url);
      if (url.includes("/commits?")) return Response.json([{ sha: revision }]);
      if (url.includes("/license?"))
        return Response.json({ path: "LICENSE", license: { spdx_id: "MIT" } });
      if (url.includes("/readme?"))
        return Response.json({
          path: "README.md",
          encoding: "base64",
          content: Buffer.from("![Screenshot](docs/screenshot.png)").toString(
            "base64",
          ),
        });
      return Response.json(repo);
    }),
  });
  const p = await service.inspect("example/lighting");
  assert.equal(p.evidence?.revision, revision);
  assert.equal(p.evidence?.license, "MIT");
  assert.ok(
    paths
      .filter((p) => p.includes("/license?") || p.includes("/readme?"))
      .every((p) => p.endsWith(revision)),
  );
  assert.equal(
    p.thumbnail?.url,
    `https://raw.githubusercontent.com/example/lighting/${revision}/docs/screenshot.png`,
  );
  await service.inspect("example/lighting");
  assert.equal(paths.length, 4);
});
test("missing license/readme stay unknown without inventing reuse approval", async () => {
  const service = createDiscoveryService({
    fetcher: fake((url) =>
      url.includes("/commits?")
        ? Response.json([{ sha: revision }])
        : url.includes("/license?") || url.includes("/readme?")
          ? new Response("", { status: 404 })
          : Response.json(repo),
    ),
  });
  const p = await service.inspect("example/lighting");
  assert.equal(p.evidence?.license, null);
  assert.equal(p.evidence?.readmePath, null);
  await assert.rejects(service.inspect("../../etc"), DiscoveryError);
});
test("preview selection skips badges and logos and resolves nested relative screenshots", () => {
  const text =
    "![build](https://img.shields.io/badge.svg)\n![logo screenshot](logo.png)\n![Dashboard screenshot](../images/dashboard.png)";
  const preview = findThumbnail(
    text,
    "example/lighting",
    revision,
    "docs/README.md",
  );
  assert.equal(
    preview?.url,
    `https://raw.githubusercontent.com/example/lighting/${revision}/images/dashboard.png`,
  );
  assert.equal(
    safeThumbnailUrl("http://raw.githubusercontent.com/anything"),
    null,
  );
  assert.equal(
    safeThumbnailUrl(
      "https://raw.githubusercontent.com.evil.test/screenshot.png",
    ),
    null,
  );
  assert.equal(
    safeThumbnailUrl("https://tracking.example/screenshot.png"),
    null,
  );
  assert.equal(
    findThumbnail(
      "![Logo](logo.png)",
      "example/lighting",
      revision,
      "README.md",
    ),
    undefined,
  );
});
test("saved live projects retain source evidence when fresh search metadata arrives", () => {
  const p = normalizeProject(repo, "today")!;
  p.evidence = {
    revision,
    checkedAt: "today",
    license: "MIT",
    licensePath: "LICENSE",
    readmePath: null,
    readmeExcerpt: null,
  };
  let state = registerProjects(initialState, [p]);
  state = { ...state, selected: [p.id], saved: [p.id] };
  state = registerProjects(state, [normalizeProject(repo, "tomorrow")!]);
  const restored = readState(JSON.stringify(state));
  assert.equal(restored.state.selected[0], p.id);
  assert.equal(restored.state.projects[0].evidence?.revision, revision);
});
test("GitLab results preserve nested source identity and unknown license", async () => {
  const service = createGitLabService({
    fetcher: fake(() =>
      Response.json(
        [
          {
            visibility: "public",
            path_with_namespace: "group/team/tool",
            name: "Tool",
            description: "A design tool",
            star_count: 2,
          },
        ],
        { headers: { "x-total": "1", "x-next-page": "" } },
      ),
    ),
  });
  const page = await service.search("design");
  assert.equal(page.projects[0].origin, "gitlab");
  assert.equal(page.projects[0].source, "https://gitlab.com/group/team/tool");
  assert.equal(page.projects[0].license, null);
  assert.equal(page.hasMore, false);
  const state = registerProjects(initialState, page.projects);
  assert.equal(
    readState(JSON.stringify({ ...state, saved: [page.projects[0].id] })).state
      .saved.length,
    1,
  );
});
test("version-one workspaces migrate without losing selections or notes", () => {
  const restored = readState(
    JSON.stringify({
      version: 1,
      selected: ["wled"],
      saved: ["immich"],
      messages: [{ id: "old", role: "user", text: "My first idea" }],
    }),
  );
  assert.equal(restored.state.version, 2);
  assert.deepEqual(restored.state.selected, ["wled"]);
  assert.equal(restored.state.messages[0].text, "My first idea");
  assert.equal(restored.recovered, false);
});

test("LED search keeps the details of the idea", () => {
  assert.equal(buildQuery("I want LED lights that react to music", "Everything").terms, "led lights react music");
});

test("search maps plain-language goals to tool terms without rewriting project names", () => {
  assert.equal(buildQuery("I want to design a part for 3D printing", "Everything").terms, "parametric cad");
  assert.equal(buildQuery("Help me write a visual novel", "Everything").terms, "visual novel engine");
  assert.equal(buildQuery("visual novel", "Everything").terms, "visual novel");
});

test("background thumbnails leave room for an explicit source check", async () => {
  let calls = 0;
  const service = createDiscoveryService({
    fetcher: async (input) => {
      calls++;
      const url = new URL(String(input));
      if (url.pathname.endsWith("/commits")) return Response.json([{ sha: revision }]);
      if (url.pathname.endsWith("/readme") || url.pathname.endsWith("/license"))
        return new Response(null, { status: 404 });
      return Response.json(repo);
    },
  });
  for (let i = 0; i < 18; i++) await service.thumbnail(`example/project-${i}`);
  await assert.rejects(service.thumbnail("example/over-limit"), { status: 429 });
  assert.equal(calls, 36);
  const inspected = await service.inspect("example/lighting");
  assert.equal(inspected.evidence?.revision, revision);
  assert.equal(calls, 40);
});

test("README handoff surfaces maintainer setup even after a long introduction", () => {
  const readme = "# Project\n" + "intro ".repeat(400) + "\n## Installing\nUse the release for your platform.\n## Credits\nMaintainers";
  assert.equal(sourceReadmeExcerpt(readme), "## Installing\nUse the release for your platform.");
  assert.equal(sourceReadmeExcerpt("No setup heading"), "No setup heading");
});

test("ten simultaneous distinct searches share the unauthenticated request ceiling", async () => {
  let now = 2_000_000;
  let calls = 0;
  const service = createDiscoveryService({
    now: () => now,
    fetcher: fake(() => {
      calls++;
      return Response.json(result());
    }),
  });
  const outcomes = await Promise.allSettled(
    Array.from({ length: 10 }, (_, index) => service.search(`trial-${index}`)),
  );
  const paused = outcomes.filter((outcome) => outcome.status === "rejected");
  assert.equal(calls, 8);
  assert.equal(paused.length, 2);
  for (const outcome of paused) {
    assert.equal(outcome.reason.status, 429);
    assert.equal(Date.parse(outcome.reason.retryAt), now + 60_000);
  }
  await service.search("trial-0");
  assert.equal(calls, 8);
  now += 60_000;
  await service.search("trial-9");
  assert.equal(calls, 9);
});

test("README setup ignores headings and shorter fence markers inside code", () => {
  const readme = [
    "~~~~markdown", "~~~", "## Install fake example", "~~~~",
    "## Setup", "Open the releases page.", "~~~sh", "# comment", "~~~",
    "Choose your system.", "## Credits",
  ].join("\n");
  const excerpt = sourceReadmeExcerpt(readme);
  assert.match(excerpt, /^## Setup/);
  assert.match(excerpt, /Choose your system\.$/);
  assert.doesNotMatch(excerpt, /fake example|Credits/);
});

test("a complex query may broaden once without dropping license or visibility filters", async () => {
  const queries: string[] = [];
  const service = createDiscoveryService({
    fetcher: fake((url) => {
      queries.push(new URL(String(url)).searchParams.get("q") ?? "");
      return Response.json(queries.length === 1 ? { items: [], total_count: 0 } : result());
    }),
  });
  const page = await service.search("I want a lightweight digital music workstation for students and teachers to record multiple tracks at home.", "Everything", 1, "mit");
  assert.equal(queries.length, 2);
  assert.equal(page.projects.length, 1);
  assert.equal(page.hasMore, false);
  for (const q of queries) assert.match(q, /is:public archived:false fork:false license:mit$/);
  assert.notEqual(queries[0], queries[1]);
});

test("live results reuse audited project screenshots without a thumbnail request", async () => {
  const calls: string[] = [];
  const service = createDiscoveryService({
    fetcher: fake((url) => {
      calls.push(url);
      return Response.json({
        items: [{
          ...repo,
          full_name: "yomidevs/yomitan",
          name: "Yomitan",
          description: "Dictionary lookup for language learners",
        }],
        total_count: 1,
        incomplete_results: false,
      });
    }),
  });
  const page = await service.search("yomitan");
  assert.equal(page.projects[0]?.thumbnail?.kind, "screenshot");
  assert.match(page.projects[0]?.thumbnail?.creditUrl ?? "", /github\.com\/yomidevs\/yomitan/);
  assert.equal(calls.length, 1);
  assert.match(calls[0], /\/search\/repositories/);
});

test("automatic previews find a pinned docs README animation without spending REST quota", async () => {
  const calls: string[] = [];
  const service = createDiscoveryService({
    preferRefAndRaw: true,
    fetcher: fake((url) => {
      calls.push(url);
      if (url.includes("/info/refs")) return new Response(revision + " HEAD\n");
      if (url.endsWith("/docs/README.md")) {
        return new Response("![Application demo](./screenshots/workflow.gif)");
      }
      return new Response(null, { status: 404 });
    }),
  });
  const thumbnail = await service.thumbnail("example/workflow", {
    allowRestFallback: false,
  });
  assert.ok(thumbnail);
  assert.equal(thumbnail.animated, true);
  assert.match(thumbnail.creditLabel, /Animated demo/);
  assert.equal(thumbnail.creditUrl, "https://github.com/example/workflow/blob/" + revision + "/docs/README.md");
  assert.equal(thumbnail.url, "https://raw.githubusercontent.com/example/workflow/" + revision + "/docs/screenshots/workflow.gif");
  assert.equal(calls.length, 4);
  assert.ok(calls.every((url) => !url.includes("api.github.com")));
});
