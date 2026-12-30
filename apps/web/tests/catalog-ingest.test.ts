import { test } from "node:test";
import assert from "node:assert/strict";
import type { Project } from "../lib/catalog.ts";
import { curatedCatalog } from "../lib/catalog.ts";
import {
  buildExistingIdentitySet,
  dedupeForgeRefs,
  extractForgeRefs,
  extractShortLinks,
  identityKey,
  isRepoHostedMediaUrl,
  mergeIngested,
  pinGithubRawUrl,
  selectCover,
  validatePublishableProject,
} from "../lib/catalog-ingest.ts";

const bookmarkHtml = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<DL>
  <DT><A HREF="https://github.com/wled/WLED">WLED</A>
  <DT><A HREF="https://t.co/abcd">tweet</A>
  <DT><A HREF="https://github.com/features/copilot">skip</A>
  <DT><A HREF="https://github.com/antiboredom/videogrep">VideoGrep</A>
  <DT><A HREF="https://github.com/antiboredom/videogrep/tree/main">same</A>
  <DT><A HREF="https://gitlab.com/fdroid/fdroidclient">F-Droid</A>
</DL>`;

const chromeJson = JSON.stringify({
  roots: {
    bookmark_bar: {
      children: [
        { type: "url", url: "https://github.com/penpot/penpot" },
        {
          type: "folder",
          children: [{ url: "https://github.com/immich-app/immich" }],
        },
      ],
    },
  },
});

test("extracts unique GitHub and GitLab repos from bookmark HTML and skips reserved paths", () => {
  const refs = extractForgeRefs(bookmarkHtml);
  const keys = refs.map((ref) => identityKey(ref.origin, ref.repo)).sort();
  assert.deepEqual(keys, [
    "github:antiboredom/videogrep",
    "github:wled/wled",
    "gitlab:fdroid/fdroidclient",
  ]);
});

test("collects t.co and X links for later unwrap", () => {
  const links = extractShortLinks(bookmarkHtml + "\nhttps://x.com/user/status/1");
  assert.ok(links.some((link) => link.includes("t.co")));
  assert.ok(links.some((link) => link.includes("x.com")));
});

test("extracts Chrome bookmark JSON", () => {
  const refs = extractForgeRefs(chromeJson);
  assert.equal(refs.length, 2);
  assert.ok(refs.some((ref) => ref.repo.toLowerCase() === "penpot/penpot"));
  assert.ok(refs.some((ref) => ref.repo.toLowerCase() === "immich-app/immich"));
});

test("dedupes inbox copies and repos already on Explore", () => {
  const existing = buildExistingIdentitySet(curatedCatalog);
  const refs = extractForgeRefs(
    "https://github.com/wled/WLED\nhttps://github.com/wled/WLED.git\nhttps://github.com/acme/brand-new-ingest-target",
  );
  const { unique, duplicates } = dedupeForgeRefs(refs, existing);
  assert.equal(unique.length, 1);
  assert.equal(unique[0].repo.toLowerCase(), "acme/brand-new-ingest-target");
  assert.ok(duplicates.length >= 1);
  assert.ok(
    duplicates.some((row) => /already in the opensorts catalog/i.test(row.reason)),
  );
});

test("inbox-only duplicates are dropped before inspect", () => {
  const refs = extractForgeRefs(
    "https://github.com/acme/new-tool\nhttps://github.com/acme/new-tool/blob/main/README.md",
  );
  assert.equal(refs.length, 1, "extractor collapses tree/blob copies of the same repo");
  const copy = { ...refs[0], input: "https://github.com/acme/new-tool.git" };
  const { unique, duplicates } = dedupeForgeRefs([...refs, copy], new Set());
  assert.equal(unique.length, 1);
  assert.equal(duplicates.length, 1);
  assert.match(duplicates[0].reason, /duplicate in this inbox/i);
});

test("covers prefer pinned repo files over social-preview images", () => {
  const sha = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
  const cover = selectCover({
    repo: "acme/tool",
    revision: sha,
    candidates: [
      {
        url: "https://opengraph.githubassets.com/abc/acme/tool",
        creditUrl: "https://github.com/acme/tool",
        kind: "header",
      },
      {
        url: "https://raw.githubusercontent.com/acme/tool/main/docs/screenshot.png",
        creditUrl: "https://github.com/acme/tool/blob/main/README.md",
        kind: "screenshot",
      },
    ],
  });
  assert.equal(
    cover?.url,
    `https://raw.githubusercontent.com/acme/tool/${sha}/docs/screenshot.png`,
  );
  assert.equal(cover?.kind, "screenshot");
  assert.equal(
    isRepoHostedMediaUrl(
      "https://repository-images.githubusercontent.com/1/2",
      "acme/tool",
    ),
    false,
  );
  assert.equal(
    pinGithubRawUrl(
      "https://raw.githubusercontent.com/acme/tool/main/docs/screenshot.png",
      "acme/tool",
      sha,
    ),
    `https://raw.githubusercontent.com/acme/tool/${sha}/docs/screenshot.png`,
  );
});

function sampleProject(over: Partial<Project> = {}): Project {
  return {
    id: "github:acme/new-tool",
    name: "New Tool",
    title: "Paint in the browser",
    description: "Make drawings in the browser without an account.",
    category: "Make Art & Design",
    art: "design",
    repo: "acme/new-tool",
    source: "https://github.com/acme/new-tool",
    origin: "github",
    keywords: ["drawing", "canvas"],
    possibilities: ["Sketch on a shared canvas."],
    requirements: "A current desktop browser.",
    categoryIds: ["art"],
    license: "MIT",
    vetted: true,
    kind: "software",
    evidence: {
      revision: "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
      checkedAt: "2026-12-30T00:00:00.000Z",
      license: "MIT",
      licensePath: "LICENSE",
      licenseStatus: "single-spdx",
      readmePath: "README.md",
      readmeExcerpt: "Paint.",
    },
    thumbnail: {
      url: "https://raw.githubusercontent.com/acme/new-tool/bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb/docs/ui.png",
      creditUrl:
        "https://github.com/acme/new-tool/blob/bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb/README.md",
      kind: "screenshot",
    },
    ...over,
  };
}

test("publish gate rejects missing pins, guessed SPDX, and catalog copies", () => {
  const existing = buildExistingIdentitySet(curatedCatalog);
  assert.equal(validatePublishableProject(sampleProject(), existing).length, 0);
  assert.ok(
    validatePublishableProject(
      sampleProject({ repo: "wled/WLED", source: "https://github.com/wled/WLED", id: "github:wled/wled" }),
      existing,
    ).some((row) => /duplicate/i.test(row)),
  );
  assert.ok(
    validatePublishableProject(
      sampleProject({
        evidence: {
          revision: "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
          checkedAt: "2026-12-30T00:00:00.000Z",
          license: null,
          licensePath: null,
          licenseStatus: "missing",
          readmePath: "README.md",
          readmeExcerpt: "Hi",
        },
      }),
      existing,
    ).some((row) => /license/i.test(row)),
  );
  assert.ok(
    validatePublishableProject(
      sampleProject({
        license: "MIT",
        evidence: {
          revision: "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
          checkedAt: "2026-12-30T00:00:00.000Z",
          license: null,
          licensePath: "LICENSE",
          licenseStatus: "dual-or-multi-file",
          additionalLicensePaths: ["COPYING"],
          readmePath: "README.md",
          readmeExcerpt: "Hi",
        },
      }),
      existing,
    ).some((row) => /dual/i.test(row)),
  );
});

test("inspect holds forks and missing licenses, keeps pinned ready rows", async () => {
  const { inspectForgeRef } = await import("../lib/catalog-ingest-run.ts");
  const ref = {
    origin: "github" as const,
    repo: "acme/new-tool",
    source: "https://github.com/acme/new-tool",
    input: "https://github.com/acme/new-tool",
  };
  const held = await inspectForgeRef(ref, {
    githubInspect: async () => sampleProject({ fork: true }),
  });
  assert.equal(held.status, "held");
  const missing = await inspectForgeRef(ref, {
    githubInspect: async () =>
      sampleProject({
        evidence: {
          revision: "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
          checkedAt: "2026-12-30T00:00:00.000Z",
          license: null,
          licensePath: null,
          licenseStatus: "missing",
          readmePath: "README.md",
          readmeExcerpt: "Hi",
        },
      }),
  });
  assert.equal(missing.status, "held");
  const ready = await inspectForgeRef(ref, {
    githubInspect: async () => sampleProject({ fork: false, archived: false }),
  });
  assert.equal(ready.status, "ready");
  assert.equal(ready.coverFromRepo, true);
});

test("mergeIngested never appends a second copy", () => {
  const first = sampleProject();
  const existing = buildExistingIdentitySet(curatedCatalog);
  const once = mergeIngested([], [first], existing);
  assert.equal(once.projects.length, 1);
  const twice = mergeIngested(once.projects, [first], existing);
  assert.equal(twice.projects.length, 1);
  assert.equal(twice.skipped.length, 1);
});
