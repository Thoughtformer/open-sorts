import { test } from "node:test";
import assert from "node:assert/strict";
import { taxonomy, matchesFacets } from "../lib/taxonomy.ts";
import { buildQuery, normalizeProject } from "../lib/discovery-server.ts";
import {
  applyLocalUpvoteOrdering,
  assessProjectHealth,
  buildInitialExploreShelves,
  canonicalHomepageKey,
  canonicalProjectIdentity,
  classifyLowSignal,
  curateDiscoveryPage,
  extractReplacementTargets,
  vettedReposByCategory,
} from "../lib/discovery-quality.ts";
import {
  classifyCollectionLicense,
  externalDiscoveryDirectories,
  extractCanonicalRepoLeads,
  fetchUserSuppliedAwesomeList,
  leadToInspectableProject,
} from "../lib/community-leads.ts";
import {
  permittedSeeds,
  referenceOnlyDirectories,
} from "../lib/discovery-seeds.ts";
import {
  findLinkedDocPaths,
  findOfficialSitePreview,
  findThumbnail,
  safeOfficialSiteUrl,
  findAppStreamThumbnail,
  safeThumbnailUrl,
} from "../lib/thumbnails.ts";
import { createDiscoveryService } from "../lib/discovery-server.ts";
import {
  initialState,
  readState,
  registerProjects,
  removeFromBoard,
  toggleLocalUpvote,
} from "../lib/workspace.ts";
import {
  catalog,
  curatedCatalog,
  findCuratedProjects,
  type Project,
} from "../lib/catalog.ts";
import {
  grokCatalogHeldLeads,
  grokCuratedCatalog,
} from "../lib/grok-curated-catalog.ts";

function makeRepo(overrides: Record<string, unknown>): Project {
  const project = normalizeProject(
    {
      full_name: "example/tool",
      name: "tool",
      private: false,
      archived: false,
      fork: false,
      description: "An open-source creative application for desktop users.",
      default_branch: "main",
      license: { spdx_id: "MIT" },
      stargazers_count: 400,
      topics: [],
      pushed_at: "2026-10-01T00:00:00Z",
      ...overrides,
    },
    "2026-11-27T00:00:00Z",
  );
  assert.ok(project);
  return project;
}

test("all 17 categories emit bounded GitHub topic queries within operator limits and preserve public constraints", () => {
  assert.equal(taxonomy.length, 17);
  for (const cat of taxonomy) {
    assert.ok(
      (vettedReposByCategory[cat.id]?.length ?? 0) >= 5,
      `expected vetted repos for ${cat.id}`,
    );
    const q = buildQuery("", cat.name, "any", "");
    const orCount = (q.query.match(/\bOR\b/g) ?? []).length;
    assert.ok(
      orCount <= 4,
      `${cat.name} exceeded GitHub 5-operator limit (${orCount} ORs): ${q.query}`,
    );
    assert.match(q.query, /is:public archived:false fork:false$/);
    const licensed = buildQuery("", cat.name, "mit", "");
    assert.match(licensed.query, /is:public archived:false fork:false license:mit$/);
  }
});

test("curation normalizes identity, dedupes mirrors, hides RFC/clone noise, promotes vetted projects, and reports honest counts", () => {
  const noisyArtPage: Project[] = [
    makeRepo({
      full_name: "WebAssembly/design",
      name: "design",
      description: "WebAssembly design documents and specification proposals.",
      stargazers_count: 11656,
    }),
    makeRepo({
      full_name: "ros2/design",
      name: "design",
      description: "Design articles and RFCs for ROS 2.",
      stargazers_count: 247,
    }),
    makeRepo({
      full_name: "student1/paint",
      name: "paint",
      description: "My homework practice project paint app",
      stargazers_count: 4,
    }),
    makeRepo({
      full_name: "awesome-org/awesome-design",
      name: "awesome-design",
      description: "Curated list of design links and resources",
      stargazers_count: 25000,
    }),
    makeRepo({
      full_name: "userA/canvas",
      name: "canvas",
      description: "Digital painting canvas experiment",
      topics: ["digital-painting"],
      stargazers_count: 90,
    }),
    makeRepo({
      full_name: "userB/canvas",
      name: "canvas",
      description: "Another digital painting canvas experiment",
      topics: ["digital-painting"],
      stargazers_count: 40,
    }),
    makeRepo({
      full_name: "penpot/penpot",
      name: "penpot",
      description: "Open-source vector graphic design and prototyping platform",
      homepage: "https://penpot.app",
      topics: ["graphic-design", "vector-graphics"],
      stargazers_count: 35000,
    }),
    makeRepo({
      full_name: "mirror-user/penpot-mirror",
      name: "penpot-mirror",
      description: "Mirror of Penpot graphic design platform",
      homepage: "https://www.penpot.app/",
      topics: ["graphic-design"],
      stargazers_count: 12,
    }),
    makeRepo({
      full_name: "Orama-Interactive/Pixelorama",
      name: "Pixelorama",
      description: "Your free & open-source sprite editor for pixel art",
      topics: ["pixel-art"],
      stargazers_count: 7200,
    }),
    makeRepo({
      full_name: "empty-user/unnamed",
      name: "unnamed",
      description: "",
      topics: [],
      stargazers_count: 3,
    }),
  ];

  const curated = curateDiscoveryPage(noisyArtPage, {
    category: "Make Art & Design",
    sort: "featured",
    limit: 12,
    now: Date.parse("2026-11-27T00:00:00Z"),
  });

  // Vetted relevant projects should lead page 1
  assert.equal(curated.projects[0].repo, "penpot/penpot");
  assert.equal(curated.projects[0].vetted, true);
  assert.equal(curated.projects[1].repo, "Orama-Interactive/Pixelorama");
  assert.equal(curated.projects[1].vetted, true);

  // Duplicate mirror & second generic same-name 'canvas' deduped cleanly
  assert.ok(!curated.projects.some((p) => p.repo === "mirror-user/penpot-mirror"));
  assert.equal(
    curated.projects.filter((p) => p.name.toLowerCase() === "canvas").length,
    1,
  );
  assert.ok(curated.dedupedCount >= 2);

  // RFC design docs, homework clone, awesome list, and empty low-star hidden honestly
  for (const noisy of [
    "WebAssembly/design",
    "ros2/design",
    "student1/paint",
    "awesome-org/awesome-design",
    "empty-user/unnamed",
  ]) {
    assert.ok(
      !curated.projects.some((p) => p.repo === noisy),
      `expected ${noisy} to be hidden`,
    );
  }
  assert.ok(curated.hiddenLowQuality >= 4);
  assert.equal(curated.rawCount, noisyArtPage.length);
});

test("thumbnail selection prefers genuine screenshots over badges, logos, tiny icons, and normalizes GitHub raw links with credit", () => {
  const rev = "b".repeat(40);
  const readme = [
    "[![CI](https://github.com/penpot/penpot/actions/workflows/ci.yml/badge.svg)](https://github.com/penpot/penpot/actions)",
    '<img src="docs/logo.png" alt="Penpot logo" width="120" />',
    '<img src="assets/icon.png" alt="Tiny app icon" width="48" height="48" />',
    "![Star History](https://api.star-history.com/svg?repos=penpot/penpot)",
    "![Penpot workspace screenshot](https://github.com/penpot/penpot/blob/main/docs/media/workspace-screenshot.png?raw=true)",
  ].join("\n");

  const found = findThumbnail(readme, "penpot/penpot", rev, "README.md");
  assert.ok(found);
  assert.equal(
    found.url,
    "https://raw.githubusercontent.com/penpot/penpot/main/docs/media/workspace-screenshot.png",
  );
  assert.equal(found.kind, "screenshot");
  assert.match(found.creditLabel, /^Screenshot · penpot\/penpot$/);
  assert.equal(
    found.creditUrl,
    `https://github.com/penpot/penpot/blob/${rev}/README.md`,
  );

  // Genuine user-attachment screenshot without filename extension is also accepted
  const attachmentReadme =
    "![App showcase](https://github.com/user-attachments/assets/12345678-1234-1234-1234-1234567890ab)";
  const attachment = findThumbnail(attachmentReadme, "example/app", rev, "README.md");
  assert.ok(attachment);
  assert.equal(attachment.kind, "screenshot");

  // Full-width percentage <img> and .github/ hero screenshots are accepted
  const fullWidthReadme =
    '<img width="100%" alt="Penpot Design Systems" src="https://github.com/user-attachments/assets/cce75ad6-f783-473f-8803-da9eb8255fef" />';
  const fullWidth = findThumbnail(fullWidthReadme, "penpot/penpot", rev, "README.md");
  assert.ok(fullWidth);
  assert.equal(fullWidth.kind, "screenshot");

  const githubDirReadme =
    '<img alt="Excalidraw whiteboard" src=".github/whiteboard-hero.png" />';
  const githubDir = findThumbnail(githubDirReadme, "excalidraw/excalidraw", rev, "README.md");
  assert.ok(githubDir);
  assert.equal(
    githubDir.url,
    `https://raw.githubusercontent.com/excalidraw/excalidraw/${rev}/.github/whiteboard-hero.png`,
  );

  // Badge-only / tiny-icon-only README yields undefined rather than badge noise
  const badgeOnly = [
    "![License](https://img.shields.io/badge/license-MIT-blue.svg)",
    '<img src="docs/banner-logo.png" alt="Project logo" width="600" />',
    '<img src="docs/small.png" alt="Preview" width="64" height="64" />',
  ].join("\n");
  assert.equal(findThumbnail(badgeOnly, "example/noisy", rev, "README.md"), undefined);
});

test("removeFromBoard deletes only from board selections and preserves Saved library and local upvotes", () => {
  const base = toggleLocalUpvote(
    {
      ...initialState,
      selected: ["penpot", "wled"],
      saved: ["penpot", "immich"],
    },
    "penpot",
  );
  const after = removeFromBoard(base, "penpot");
  assert.deepEqual(after.selected, ["wled"]);
  assert.deepEqual(after.saved, ["penpot", "immich"]);
  assert.deepEqual(after.upvoted, ["penpot"]);
});

test("local upvotes persist in browser workspace storage and boost featured ordering without global counts", () => {
  const registered = registerProjects(initialState, catalog.slice(0, 3));
  const upvoted = toggleLocalUpvote(registered, catalog[2].id);
  const restored = readState(JSON.stringify(upvoted));
  assert.equal(restored.recovered, false);
  assert.deepEqual(restored.state.upvoted, [catalog[2].id]);

  const ordered = applyLocalUpvoteOrdering(
    catalog.slice(0, 3),
    restored.state.upvoted ?? [],
    "featured",
  );
  assert.equal(ordered[0].id, catalog[2].id);

  // Toggling again cleanly removes the local upvote
  const cleared = toggleLocalUpvote(restored.state, catalog[2].id);
  assert.equal(cleared.upvoted, undefined);
});

test("canonical URL dedupe, replacement/outcome relevance, documented health, editorial provenance, and newcomer signals", () => {
  const now = Date.parse("2026-11-27T00:00:00Z");

  // 1. Canonical URL & homepage normalization
  assert.equal(
    canonicalHomepageKey("https://www.Penpot.app/?utm_source=demo#top"),
    "penpot.app",
  );
  assert.equal(canonicalHomepageKey("https://github.com/penpot/penpot"), null);
  const dupA = makeRepo({
    full_name: "Penpot/Penpot",
    name: "Penpot",
    homepage: "https://penpot.app/",
    stargazers_count: 35000,
    pushed_at: "2026-11-20T00:00:00Z",
  });
  const dupB = {
    ...makeRepo({
      full_name: "penpot/penpot",
      name: "penpot",
      homepage: "https://www.penpot.app",
      stargazers_count: 10,
      pushed_at: "2022-01-01T00:00:00Z",
    }),
    source: "https://github.com/Penpot/Penpot.git",
  };
  assert.equal(canonicalProjectIdentity(dupA), canonicalProjectIdentity(dupB));

  // 2. Documented recency & health scoring bands
  assert.equal(
    assessProjectHealth({ ...dupA, archived: true }, now).status,
    "archived",
  );
  assert.equal(assessProjectHealth(dupA, now).status, "active");
  assert.equal(
    assessProjectHealth({ ...dupA, updatedAt: "2026-04-01T00:00:00Z" }, now).status,
    "steady",
  );
  assert.equal(
    assessProjectHealth({ ...dupA, updatedAt: "2025-05-01T00:00:00Z" }, now).status,
    "aging",
  );
  assert.equal(
    assessProjectHealth({ ...dupA, updatedAt: "2023-01-01T00:00:00Z" }, now).status,
    "stale",
  );
  assert.equal(
    assessProjectHealth({ ...dupA, updatedAt: undefined }, now).status,
    "unknown",
  );

  // 3. Replacement query expansion & relevance boost
  assert.deepEqual(extractReplacementTargets("alternative to Photoshop"), ["photoshop"]);
  assert.match(buildQuery("Photoshop alternative", "Everything").terms, /digital painting/);
  const staleOther = makeRepo({
    full_name: "other/editor",
    name: "other-editor",
    description: "General drawing editor for canvases.",
    stargazers_count: 20000,
    pushed_at: "2022-01-01T00:00:00Z",
  });
  const krita = makeRepo({
    full_name: "kde/krita",
    name: "krita",
    description: "Free and open source digital painting studio.",
    stargazers_count: 8500,
    pushed_at: "2026-11-15T00:00:00Z",
  });
  const curated = curateDiscoveryPage([staleOther, krita, dupA, dupB], {
    category: "Make Art & Design",
    explicitQuery: "Photoshop alternative",
    sort: "featured",
    now,
  });
  assert.equal(curated.projects[0].repo, "kde/krita");
  assert.equal(curated.projects[0].healthStatus, "active");
  assert.ok(curated.projects[0].replaces?.includes("Photoshop"));
  assert.equal(curated.dedupedCount, 1);

  // 4. Editorial provenance + newcomer-friendly opt-in facet
  const excalidraw = makeRepo({
    full_name: "excalidraw/excalidraw",
    name: "excalidraw",
    description: "Virtual whiteboard for sketching hand-drawn like diagrams.",
    stargazers_count: 90000,
    pushed_at: "2026-11-25T00:00:00Z",
  });
  const enrichedPage = curateDiscoveryPage([excalidraw, staleOther], {
    category: "Make Art & Design",
    now,
  });
  const ex = enrichedPage.projects.find((p) => p.repo === "excalidraw/excalidraw")!;
  assert.equal(ex.newcomerFriendly, true);
  assert.ok(ex.editorialSources?.some((s) => s.id === "openalternative-cc0"));
  assert.ok(ex.editorialSources?.some((s) => s.id === "good-first-issue-mit"));
  assert.equal(
    matchesFacets(ex, {
      platform: "any",
      effort: "any",
      skill: "any",
      recent: false,
      replaces: "",
      tinkerers: false,
      newcomer: true,
    }),
    true,
  );
  assert.equal(
    matchesFacets(staleOther, {
      platform: "any",
      effort: "any",
      skill: "any",
      recent: false,
      replaces: "",
      tinkerers: false,
      newcomer: true,
    }),
    false,
  );

  // 5. Permitted seeds stay compact (no corpus bloat) and reference-only sources stay explicit
  assert.ok(permittedSeeds.length >= 80 && permittedSeeds.length <= 160);
  assert.ok(referenceOnlyDirectories.some((d) => d.name === "DevHunt"));
  assert.ok(referenceOnlyDirectories.some((d) => d.name === "LibHunt"));
  assert.ok(referenceOnlyDirectories.some((d) => d.name === "GitHub Trending"));
});

test("visual preview extraction fixes root-relative paths, rejects donate/icon noise, separates screenshots from branded headers, and bounds doc/site hops", async () => {
  const rev = "c".repeat(40);

  // 1. Root-relative '/demo.png' resolves against repo root, not raw.githubusercontent.com root
  const actualThumb = findThumbnail(
    "![Actualbudget](/demo.png)",
    "actualbudget/actual",
    rev,
    "README.md",
  );
  assert.ok(actualThumb);
  assert.equal(
    actualThumb.url,
    `https://raw.githubusercontent.com/actualbudget/actual/${rev}/demo.png`,
  );
  assert.equal(actualThumb.kind, "screenshot");

  // 2. Rejects donate/PayPal/icon/social/badge noise (Joplin & LibreSprite failure cases)
  const noisyReadme = [
    "![Donate using PayPal](https://raw.githubusercontent.com/laurent22/joplin/dev/Assets/WebsiteAssets/images/badges/Donate.png)",
    "![](https://raw.githubusercontent.com/laurent22/joplin/dev/Assets/LinuxIcons/256x256.png)",
    "![Translation](https://hosted.weblate.org/widget/app/svg-badge.png)",
    "![Discord](https://discordapp.com/api/guilds/1234/embed.png)",
  ].join("\n");
  assert.equal(findThumbnail(noisyReadme, "laurent22/joplin", rev, "README.md"), undefined);

  // 3. Separates in-use screenshot (Pixelorama Steam UI) from branded header (Excalidraw banner)
  const pixelorama = findThumbnail(
    "![Pixelorama's UI](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2779170/ss_54395040c25b243cb12345.jpg)",
    "Orama-Interactive/Pixelorama",
    rev,
    "README.md",
  );
  assert.ok(pixelorama);
  assert.equal(pixelorama.kind, "screenshot");

  const excalidraw = findThumbnail(
    '<img alt="Excalidraw whiteboard: hand-drawn diagrams" src=".github/assets/banner-light.png" />',
    "excalidraw/excalidraw",
    rev,
    "README.md",
  );
  assert.ok(excalidraw);
  assert.equal(excalidraw.kind, "header");
  assert.match(excalidraw.creditLabel, /^Project header · excalidraw\/excalidraw$/);

  // 4. Detects animated GIFs so UI can honor prefers-reduced-motion
  const gifDemo = findThumbnail(
    "![Live editor demo](docs/demo.gif)",
    "example/tool",
    rev,
    "README.md",
  );
  assert.ok(gifDemo);
  assert.equal(gifDemo.animated, true);

  // 5. Official site preview separates in-use hero screenshot (OBS) from og:image branded header (Aseprite)
  const obsSite = findOfficialSitePreview(
    '<html><body><img src="/assets/images/features-new/hero_32_1_1.png" width="1280" /></body></html>',
    "https://obsproject.com/",
    "obsproject/obs-studio",
  );
  assert.ok(obsSite);
  assert.equal(obsSite.kind, "screenshot");
  assert.equal(obsSite.url, "https://obsproject.com/assets/images/features-new/hero_32_1_1.png");

  const asepriteSite = findOfficialSitePreview(
    '<html><head><meta property="og:image" content="https://www.aseprite.org/assets/images/og-image.png"></head></html>',
    "https://www.aseprite.org/",
    "aseprite/aseprite",
  );
  assert.ok(asepriteSite);
  assert.equal(asepriteSite.kind, "header");
  assert.equal(asepriteSite.url, "https://www.aseprite.org/assets/images/og-image.png");

  // 6. Strict host validation blocks unsafe/private/unapproved hosts
  assert.equal(safeOfficialSiteUrl("http://obsproject.com"), null);
  assert.equal(safeOfficialSiteUrl("https://127.0.0.1/"), null);
  assert.equal(safeOfficialSiteUrl("https://localhost/"), null);
  assert.equal(safeOfficialSiteUrl("https://github.com/foo/bar"), null);
  assert.equal(safeThumbnailUrl("https://tracking.example/screenshot.png"), null);

  // 7. Bounded 1-hop linked doc lookup finds screenshots in docs/screenshots.md without REST core calls
  assert.deepEqual(
    findLinkedDocPaths("See [Screenshots](docs/screenshots.md) and [Bad](../outside.md)", "README.md"),
    ["docs/screenshots.md"],
  );
  let fetchCount = 0;
  const svc = createDiscoveryService({
    preferRefAndRaw: true,
    fetcher: (async (url: unknown) => {
      fetchCount++;
      const s = String(url);
      if (s.includes("/info/refs")) return new Response(`${rev} HEAD\n`, { status: 200 });
      if (s.endsWith("/README.md")) {
        return new Response("Check [Screenshots](docs/screenshots.md)", { status: 200 });
      }
      if (s.endsWith("/docs/screenshots.md")) {
        return new Response("![Workspace screenshot](../assets/main-ui.png)", { status: 200 });
      }
      return new Response("", { status: 404 });
    }) as typeof fetch,
  });
  const docResolved = await svc.thumbnail("example/linked-docs");
  assert.ok(docResolved);
  assert.equal(docResolved.kind, "screenshot");
  assert.equal(
    docResolved.url,
    `https://raw.githubusercontent.com/example/linked-docs/${rev}/assets/main-ui.png`,
  );
  assert.equal(fetchCount, 3);
});

test("AppStream preview prefers the declared primary screenshot and skips thumbnails", () => {
  const pin = "c".repeat(40);
  const path = "data/example.metainfo.xml";
  const screenshot = findAppStreamThumbnail(`
    <screenshots>
      <screenshot><image>preview/secondary.png</image></screenshot>
      <screenshot type="default">
        <image type="thumbnail">preview/small.png</image>
        <image type="source">preview/primary.png</image>
      </screenshot>
    </screenshots>`, "example/project", pin, path);
  assert.equal(screenshot?.kind, "screenshot");
  assert.match(screenshot?.url ?? "", /\/data\/preview\/primary\.png$/);
  assert.match(screenshot?.creditUrl ?? "", /\/data\/example\.metainfo\.xml$/);
});

test("verified Grok curated catalog preserves all 134 eligible entries, categories, cross-listings, held leads, and non-GitHub workspace persistence", () => {
  assert.equal(grokCuratedCatalog.length, 134);
  assert.equal(grokCatalogHeldLeads.length, 2);

  // Zero duplicate IDs or canonical identities
  assert.equal(
    new Set(grokCuratedCatalog.map((p) => p.id)).size,
    grokCuratedCatalog.length,
  );
  assert.equal(
    new Set(grokCuratedCatalog.map((p) => canonicalProjectIdentity(p))).size,
    grokCuratedCatalog.length,
  );

  // Every entry is vetted, has a valid HTTPS source, and maps to known taxonomy categories
  const validCatIds = new Set(taxonomy.map((c) => c.id));
  const validCatNames = new Set(taxonomy.map((c) => c.name));
  for (const item of grokCuratedCatalog) {
    assert.equal(item.vetted, true, `${item.name} should be vetted`);
    assert.match(item.source, /^https:\/\//, `${item.name} needs HTTPS source`);
    assert.ok(
      validCatNames.has(item.category),
      `${item.name} has unknown category ${item.category}`,
    );
    assert.ok(
      (item.categoryIds?.length ?? 0) >= 1,
      `${item.name} needs at least one categoryId`,
    );
    for (const cid of item.categoryIds ?? []) {
      assert.ok(validCatIds.has(cid), `${item.name} has unknown categoryId ${cid}`);
    }
  }

  // All 17 taxonomy categories are covered by curatedCatalog
  for (const cat of taxonomy) {
    assert.ok(
      curatedCatalog.some((p) => p.categoryIds?.includes(cat.id)),
      `expected curated projects in ${cat.name}`,
    );
  }

  const anthropicSkills = curatedCatalog.find((p) => p.repo === "anthropics/skills");
  assert.equal(anthropicSkills?.license, null);
  assert.match(anthropicSkills?.requirements ?? "", /per skill/);
  assert.ok(curatedCatalog.find((p) => p.repo === "google-labs-code/stitch-skills")?.categoryIds?.includes("art"));
  assert.ok(curatedCatalog.find((p) => p.repo === "obsidianmd/obsidian-skills")?.categoryIds?.includes("writing"));

  // Preserved cross-listings
  const pixelorama = curatedCatalog.find((p) => p.name === "Pixelorama")!;
  assert.ok(pixelorama);
  for (const cid of ["art", "games", "video"]) {
    assert.ok(pixelorama.categoryIds?.includes(cid), `Pixelorama missing ${cid}`);
  }
  const owncast = curatedCatalog.find((p) => p.name === "Owncast")!;
  assert.ok(owncast?.categoryIds?.includes("community"));
  assert.ok(owncast?.categoryIds?.includes("video"));
  const opendyslexic = curatedCatalog.find((p) => p.name === "OpenDyslexic")!;
  assert.ok(opendyslexic?.categoryIds?.includes("accessibility"));
  assert.ok(opendyslexic?.categoryIds?.includes("assets"));

  // Held leads excluded honestly
  assert.ok(
    !grokCuratedCatalog.some((p) =>
      p.source.toLowerCase().includes("hashem-al-ghaili/music-maker"),
    ),
  );
  assert.ok(
    !grokCuratedCatalog.some((p) =>
      p.source.toLowerCase().includes("pimatic/pimatic"),
    ),
  );

  // Curated search finds non-GitHub verified entries cleanly
  assert.ok(findCuratedProjects("glaxnimate").some((p) => p.name === "Glaxnimate"));
  assert.ok(findCuratedProjects("poly haven").some((p) => p.name === "Poly Haven"));

  // Non-GitHub curated IDs persist cleanly in workspace readState without recovery warnings
  const glaxnimate = curatedCatalog.find((p) => p.id === "curated:glaxnimate")!;
  const polyHaven = curatedCatalog.find((p) => p.id === "curated:poly-haven")!;
  const orca = curatedCatalog.find((p) => p.id === "curated:orca")!;
  assert.ok(glaxnimate && polyHaven && orca);
  const savedState = registerProjects(
    {
      ...initialState,
      selected: [glaxnimate.id, polyHaven.id],
      saved: [orca.id],
      upvoted: [glaxnimate.id],
    },
    [glaxnimate, polyHaven, orca],
  );
  const restored = readState(JSON.stringify(savedState));
  assert.equal(restored.recovered, false);
  assert.deepEqual(restored.state.selected, [glaxnimate.id, polyHaven.id]);
  assert.deepEqual(restored.state.saved, [orca.id]);
  assert.deepEqual(restored.state.upvoted, [glaxnimate.id]);

  // Icon-like assets (android-chrome, *_icon.png) rejected by thumbnail extractor
  const rev = "d".repeat(40);
  assert.equal(
    findThumbnail(
      "![Icon](assets/pencil_icon.png)\n![Chrome](assets/android-chrome-512x512.png)",
      "example/app",
      rev,
      "README.md",
    ),
    undefined,
  );
});

test("curateDiscoveryPage ranks vetted projects with real covers ahead of vetted headers, vetted fallbacks, and unvetted repos", () => {
  const now = Date.parse("2026-11-27T00:00:00Z");
  const baseThumb = (kind: "screenshot" | "media" | "header") => ({
    url: `https://raw.githubusercontent.com/example/app/main/${kind}.png`,
    creditUrl: "https://github.com/example/app/blob/main/README.md",
    creditLabel: `Preview · example/app`,
    kind,
  });

  const unvettedHighStarWithShot: Project = {
    ...makeRepo({
      full_name: "viral/unvetted-paint",
      name: "viral-paint",
      description: "Digital painting studio with many stars.",
      topics: ["digital-painting"],
      stargazers_count: 95000,
      pushed_at: "2026-11-26T00:00:00Z",
    }),
    vetted: false,
    thumbnail: baseThumb("screenshot"),
  };

  const vettedFallbackHighStar: Project = {
    ...makeRepo({
      full_name: "vetted/fallback-art",
      name: "FallbackArt",
      description: "Vetted digital painting studio without a verified cover yet.",
      topics: ["digital-painting"],
      stargazers_count: 80000,
      pushed_at: "2026-11-26T00:00:00Z",
    }),
    vetted: true,
    categoryIds: ["art"],
    thumbnail: undefined,
  };

  const vettedHeaderHighStar: Project = {
    ...makeRepo({
      full_name: "vetted/header-art",
      name: "HeaderArt",
      description: "Vetted vector illustration studio with branded header card.",
      topics: ["vector-graphics"],
      stargazers_count: 60000,
      pushed_at: "2026-11-26T00:00:00Z",
    }),
    category: "Make Art & Design",
    vetted: true,
    categoryIds: ["art"],
    thumbnail: baseThumb("header"),
  };

  const vettedMediaCover: Project = {
    ...makeRepo({
      full_name: "vetted/media-art",
      name: "MediaArt",
      description: "Vetted illustration studio with verified official project media.",
      topics: ["digital-painting"],
      stargazers_count: 500,
      pushed_at: "2026-11-26T00:00:00Z",
    }),
    vetted: true,
    categoryIds: ["art"],
    thumbnail: baseThumb("media"),
  };

  const vettedRealScreenshot: Project = {
    ...makeRepo({
      full_name: "vetted/real-shot-art",
      name: "RealShotArt",
      description: "Vetted pixel art studio with a verified in-use screenshot.",
      topics: ["pixel-art"],
      stargazers_count: 0,
      pushed_at: "2026-11-26T00:00:00Z",
    }),
    vetted: true,
    categoryIds: ["art"],
    thumbnail: baseThumb("screenshot"),
  };

  const curated = curateDiscoveryPage(
    [
      unvettedHighStarWithShot,
      vettedFallbackHighStar,
      vettedHeaderHighStar,
      vettedMediaCover,
      vettedRealScreenshot,
    ],
    {
      category: "Make Art & Design",
      sort: "featured",
      limit: 10,
      now,
    },
  );

  assert.deepEqual(
    curated.projects.map((p) => p.name),
    ["RealShotArt", "MediaArt", "HeaderArt", "FallbackArt", "viral-paint"],
  );
});

test("initial Explore shelves cap at top five distinct projects per category, prefer official covers, and keep categories unpolluted", () => {
  const shelves = buildInitialExploreShelves(curatedCatalog, { perCategory: 5 });
  assert.equal(shelves.length, 17);

  for (const shelf of shelves) {
    assert.ok(
      shelf.projects.length >= 1 && shelf.projects.length <= 5,
      `shelf ${shelf.categoryId} should have 1..5 items, got ${shelf.projects.length}`,
    );
    const ids = shelf.projects.map((p) => canonicalProjectIdentity(p));
    assert.equal(
      new Set(ids).size,
      ids.length,
      `shelf ${shelf.categoryId} contains duplicate canonical identities`,
    );
  }

  // Free Assets should contain genuine asset collections (not CC0 hardware like LED Art Panel)
  const assetsShelf = shelves.find((s) => s.categoryId === "assets")!;
  assert.ok(!assetsShelf.projects.some((p) => p.name === "LED Art Panel"));
  assert.ok(assetsShelf.projects.some((p) => p.name === "Poly Haven"));
});

test("search ranking never lets a cover photo outrank strong keyword relevance, while screenshots still break ties among comparable matches", () => {
  const now = Date.parse("2026-11-27T00:00:00Z");
  const subtitleEdit = curatedCatalog.find((p) => p.name === "Subtitle Edit")!;
  const cutVoke = curatedCatalog.find((p) => p.name === "CutVoke")!;
  const pixelorama = curatedCatalog.find((p) => p.name === "Pixelorama")!;
  const libreSprite = curatedCatalog.find((p) => p.name === "LibreSprite")!;
  assert.ok(subtitleEdit && cutVoke && pixelorama && libreSprite);

  // Subtitle Edit (fallback/header) must beat CutVoke (screenshot) for "subtitle"
  const subtitleSearch = curateDiscoveryPage([cutVoke, subtitleEdit], {
    explicitQuery: "subtitle",
    sort: "featured",
    now,
  });
  assert.equal(subtitleSearch.projects[0].name, "Subtitle Edit");

  // Among comparable relevant matches for "pixel art", Pixelorama (official screenshot) leads LibreSprite (fallback)
  const pixelSearch = curateDiscoveryPage([libreSprite, pixelorama], {
    explicitQuery: "pixel art",
    sort: "featured",
    now,
  });
  assert.equal(pixelSearch.projects[0].name, "Pixelorama");
});

test("low-signal suppression reports auditable reason codes, canonical dedupe handles tree/query suffixes & redirects, and keyword relevance beats sheer star count", () => {
  const now = Date.parse("2026-11-29T00:00:00Z");

  // Canonical dedupe strips /tree/main, query strings, and resolves requestedRepo aliases
  const a = makeRepo({
    full_name: "acme/pixel-forge",
    name: "pixel-forge",
    description: "Fast open-source pixel art and sprite editor for indie creators.",
    topics: ["pixel-art", "sprite"],
    stargazers_count: 420,
    pushed_at: "2026-11-15T00:00:00Z",
  });
  const b: Project = {
    ...makeRepo({
      full_name: "acme/pixel-forge",
      name: "pixel-forge",
      description: "The maintainers haven’t added a description yet.",
      stargazers_count: 410,
      pushed_at: "2026-11-15T00:00:00Z",
    }),
    source: "https://github.com/Acme/Pixel-Forge/tree/main?tab=readme-ov-file#top",
  };
  assert.equal(canonicalProjectIdentity(a), canonicalProjectIdentity(b));

  // Mega-popular vetted project with screenshot that only mentions "art" tangentially
  // must NOT beat a direct "pixel art" match on keyword search!
  const popularTangential: Project = {
    ...makeRepo({
      full_name: "blender/blender",
      name: "blender",
      description: "3D creation suite for modeling, rigging, and art.",
      topics: ["3d", "modeling"],
      stargazers_count: 250000,
      pushed_at: "2026-11-20T00:00:00Z",
    }),
    vetted: true,
    thumbnail: {
      url: "https://raw.githubusercontent.com/blender/blender/main/shot.png",
      creditUrl: "https://github.com/blender/blender",
      kind: "screenshot",
    },
  };

  // Low-signal noise items covering distinct suppression reason codes
  const profileNoise = makeRepo({
    full_name: "jane-doe/jane-doe",
    name: "jane-doe",
    description: "My GitHub profile README for pixel art.",
    stargazers_count: 12,
  });
  const awesomeNoise = makeRepo({
    full_name: "lists/awesome-pixel-art",
    name: "awesome-pixel-art",
    description: "A curated list of awesome pixel art tools.",
    stargazers_count: 9500,
  });
  const homeworkNoise = makeRepo({
    full_name: "student/pixel-homework",
    name: "pixel-homework",
    description: "Final project for bootcamp homework assignment.",
    stargazers_count: 3,
  });
  const mirrorNoise = makeRepo({
    full_name: "mirrors/pixel-forge-mirror",
    name: "pixel-forge-mirror",
    description: "Read-only mirror of acme/pixel-forge.",
    stargazers_count: 15,
  });
  const staleNoise = makeRepo({
    full_name: "olddev/ancient-tool",
    name: "ancient-tool",
    description: "Old abandoned pixel canvas from 2019.",
    stargazers_count: 20,
    pushed_at: "2019-06-01T00:00:00Z",
  });

  assert.equal(classifyLowSignal(profileNoise, { now }), "org_profile_repo");
  assert.equal(classifyLowSignal(awesomeNoise, { now }), "awesome_or_link_list");
  assert.equal(classifyLowSignal(homeworkNoise, { now }), "homework_or_tutorial_clone");
  assert.equal(classifyLowSignal(mirrorNoise, { now }), "mirror_or_fork_noise");
  assert.equal(classifyLowSignal(staleNoise, { now }), "archived_or_unmaintained");

  const curated = curateDiscoveryPage(
    [popularTangential, b, a, profileNoise, awesomeNoise, homeworkNoise, mirrorNoise],
    {
      explicitQuery: "pixel art",
      sort: "featured",
      limit: 10,
      now,
    },
  );
  assert.equal(curated.projects[0].repo, "acme/pixel-forge");
  assert.ok(!curated.projects[0].description.includes("haven’t added"));
  assert.equal(curated.dedupedCount, 1);
  assert.equal(curated.suppressedReasons.org_profile_repo, 1);
  assert.equal(curated.suppressedReasons.awesome_or_link_list, 1);
  assert.equal(curated.suppressedReasons.homework_or_tutorial_clone, 1);
  assert.equal(curated.suppressedReasons.mirror_or_fork_noise, 1);
  assert.ok((curated.projects[0].discoveryProvenance?.length ?? 0) >= 1);
});

test("featured Everything discovery maintains category and owner diversity without starving small pools", () => {
  const now = Date.parse("2026-11-29T00:00:00Z");
  const pool: Project[] = [
    // 5 high-star Art projects from the same org `mega-art`
    ...[1, 2, 3, 4, 5].map((i) => ({
      ...makeRepo({
        full_name: `mega-art/studio-${i}`,
        name: `studio-${i}`,
        description: `Digital painting and illustration app ${i} for artists.`,
        topics: ["digital-painting", "illustration"],
        stargazers_count: 40000 - i * 1000,
        pushed_at: "2026-11-20T00:00:00Z",
      }),
      category: "Make Art & Design",
      categoryIds: ["art"],
    })),
    // 3 Music projects from distinct owners
    ...[1, 2, 3].map((i) => ({
      ...makeRepo({
        full_name: `audio-org-${i}/synth-${i}`,
        name: `synth-${i}`,
        description: `Open-source synthesizer and DAW tool ${i} for music.`,
        topics: ["synthesizer", "audio"],
        stargazers_count: 8000 - i * 500,
        pushed_at: "2026-11-18T00:00:00Z",
      }),
      category: "Make Music & Audio",
      categoryIds: ["music"],
    })),
    // 3 Writing projects from distinct owners
    ...[1, 2, 3].map((i) => ({
      ...makeRepo({
        full_name: `notes-org-${i}/writer-${i}`,
        name: `writer-${i}`,
        description: `Local-first markdown note taking and knowledge base ${i}.`,
        topics: ["markdown", "note-taking"],
        stargazers_count: 6000 - i * 500,
        pushed_at: "2026-11-18T00:00:00Z",
      }),
      category: "Writing, Publishing & Knowledge",
      categoryIds: ["writing"],
    })),
    // 2 Photography projects
    ...[1, 2].map((i) => ({
      ...makeRepo({
        full_name: `photo-org-${i}/rawlab-${i}`,
        name: `rawlab-${i}`,
        description: `RAW photo editor and family photo gallery ${i}.`,
        topics: ["photography", "photo-editor"],
        stargazers_count: 5000 - i * 500,
        pushed_at: "2026-11-18T00:00:00Z",
      }),
      category: "Photography",
      categoryIds: ["photography"],
    })),
  ];

  const curated = curateDiscoveryPage(pool, {
    category: "Everything",
    sort: "featured",
    limit: 8,
    now,
  });
  assert.equal(curated.projects.length, 8);
  assert.ok(curated.diversity.uniqueCategories >= 4, `expected >=4 categories, got ${curated.diversity.uniqueCategories}`);
  assert.ok(curated.diversity.maxPerOwner <= 2, `expected maxPerOwner<=2, got ${curated.diversity.maxPerOwner}`);
  assert.ok(curated.diversity.maxPerCategory <= 3, `expected maxPerCategory<=3, got ${curated.diversity.maxPerCategory}`);
});

test("community-leads classifies collection licenses accurately, extracts canonical repo links without retaining prose, and fetches Awesome lists via raw GitHub", async () => {
  // Verify audited external link-out directory covers Reddit megathreads and Awesome lists
  assert.ok(externalDiscoveryDirectories.some((d) => d.id === "reddit-r-opensource-megathreads"));
  assert.ok(externalDiscoveryDirectories.some((d) => d.id === "reddit-r-selfhosted-megathreads"));
  assert.ok(externalDiscoveryDirectories.some((d) => d.id === "github-sindresorhus-awesome"));

  // Collection license classification
  assert.equal(classifyCollectionLicense("CC0 1.0 Universal").spdx, "CC0-1.0");
  assert.equal(classifyCollectionLicense("Creative Commons Attribution-ShareAlike 3.0 Unported").spdx, "CC-BY-SA-3.0");
  assert.equal(classifyCollectionLicense("Creative Commons Attribution-ShareAlike 3.0 Unported").shareAlike, true);
  assert.equal(classifyCollectionLicense("Creative Commons Attribution 4.0 International License (CC BY 4.0)").spdx, "CC-BY-4.0");
  assert.equal(classifyCollectionLicense(null).spdx, "Unlicensed / All Rights Reserved");

  // User-pasted Reddit megathread text -> canonical repo links ONLY, zero prose retained, deduped + reason codes
  const redditPaste = `
    Check out my self-hosted photo app: https://github.com/immich-app/immich/tree/main?tab=readme
    Also duplicate link https://github.com/Immich-App/Immich.git
    And a GitLab editor https://gitlab.com/inkscape/inkscape/-/issues/1
    Skip profile https://github.com/acme/.github and awesome list https://github.com/curators/awesome-photos
    Skip GitHub nav https://github.com/topics/self-hosted
    PRIVATE REDDIT COMMENT TEXT THAT MUST NOT BE COPIED
  `;
  const extracted = extractCanonicalRepoLeads(redditPaste);
  assert.deepEqual(
    extracted.leads.map((l) => l.id),
    ["github:immich-app/immich", "gitlab:inkscape/inkscape"],
  );
  assert.equal(extracted.dedupedCount, 1);
  assert.equal(extracted.suppressedReasons.org_profile_repo, 1);
  assert.equal(extracted.suppressedReasons.awesome_or_link_list, 1);

  const stub = leadToInspectableProject(extracted.leads[0], {
    label: "User-pasted Reddit lead",
    url: extracted.leads[0].source,
    licenseNote: "Verify upstream repo license.",
  });
  assert.equal(JSON.stringify(stub).includes("PRIVATE REDDIT COMMENT TEXT"), false);
  assert.equal(stub.license, null);

  // Mocked user-supplied Awesome list fetch (0 REST core quota via raw.githubusercontent.com)
  const mockFetcher: typeof fetch = async (input) => {
    const url = String(input);
    if (url.endsWith("/main/README.md")) {
      return new Response(
        "- [Penpot](https://github.com/penpot/penpot) - CC-BY-SA prose that must never be copied\n- [Krita](https://github.com/KDE/krita)\n",
        { status: 200 },
      );
    }
    if (url.endsWith("/main/LICENSE")) {
      return new Response("Creative Commons Attribution-ShareAlike 3.0 Unported", { status: 200 });
    }
    return new Response("Not Found", { status: 404 });
  };
  const fetched = await fetchUserSuppliedAwesomeList(
    "https://github.com/example/awesome-design",
    mockFetcher,
  );
  assert.equal(fetched.ok, true);
  if (!fetched.ok) return;
  assert.equal(fetched.collectionLicense.spdx, "CC-BY-SA-3.0");
  assert.equal(fetched.collectionLicense.allowsProseReuse, false);
  assert.deepEqual(
    fetched.extraction.leads.map((l) => l.repo),
    ["penpot/penpot", "KDE/krita"],
  );
});

test("pilot regression queries: agriculture and automotive exclude off-topic business tools, and reported zero/thin terms return relevant workflow projects", () => {
  const offTopicBusiness = new Set([
    "Invio",
    "Shopnex",
    "Formbricks",
    "Easy!Appointments",
    "OpnForm",
    "Vikunja",
  ]);

  const agResults = findCuratedProjects("agriculture");
  assert.ok(agResults.length >= 3, `expected >=3 agriculture results, got ${agResults.length}`);
  assert.ok(
    agResults.every((p) => !offTopicBusiness.has(p.name)),
    `off-topic business project leaked into agriculture: ${agResults.map((p) => p.name).join(", ")}`,
  );

  const autoResults = findCuratedProjects("automotive");
  assert.ok(autoResults.length >= 3, `expected >=3 automotive results, got ${autoResults.length}`);
  assert.ok(
    autoResults.every((p) => !offTopicBusiness.has(p.name)),
    `off-topic business project leaked into automotive: ${autoResults.map((p) => p.name).join(", ")}`,
  );

  const expectedMin: Record<string, number> = {
    study: 4,
    language: 3,
    navigation: 3,
    collection: 5,
    math: 3,
    lighting: 4,
    TV: 3,
    food: 3,
    television: 3,
    typing: 1,
    radio: 3,
    mechanic: 3,
    mechanical: 1,
    cooking: 3,
    calorie: 2,
    dog: 1,
    cat: 1,
    nature: 2,
    maintenance: 3,
    school: 3,
    tracker: 4,
    culture: 3,
    song: 1,
    tune: 1,
    sleep: 2,
    health: 4,
    insects: 1,
    medical: 3,
    history: 3,
    crafts: 2,
    plants: 1,
    GPS: 4,
    baking: 2,
    recipe: 3,
    recipes: 3,
    cute: 1,
    sewing: 2,
    fashion: 2,
    survival: 2,
    camping: 3,
  };

  for (const [term, minCount] of Object.entries(expectedMin)) {
    const hits = findCuratedProjects(term);
    assert.ok(
      hits.length >= minCount,
      `expected >=${minCount} curated results for "${term}", got ${hits.length} (${hits.map((p) => p.name).join(", ")})`,
    );
  }
});

test("everyday search matches whole words and finds tagged astronomy projects", () => {
  for (const query of ["astronomy", "space"]) {
    const names = findCuratedProjects(query).map((project) => project.name);
    for (const name of ["Starplot", "Astrometry.net", "PlanetMapper"]) {
      assert.ok(names.includes(name), query + " should find " + name);
    }
    assert.ok(!names.includes("Invio"));
  }
  for (const query of ["agriculture", "automotive"]) {
    assert.ok(!findCuratedProjects(query).some((project) => project.name === "Invio"));
  }
  assert.ok(!findCuratedProjects("cat").some((project) => project.name === "RAWmakase"));
});

test("everyday queries rank documented workflows above misleading exact repo names", () => {
  const cases = [
    ["cooking", "Cook things in a voxel game mod.", "Mealie"],
    ["navigation", "Scene routing for React applications.", "Organic Maps"],
    ["television", "A portable fuzzy finder for terminal files.", "Aerial TV"],
    ["astronomy", "A collection of public web design examples.", "Stellarium"],
    ["horticulture", "A programming exercise for building web forms.", "HortusFox"],
    ["agriculture", "Public resources for Kubernetes deployments.", "farmOS"],
  ];
  for (const [query, misleadingDescription, expectedName] of cases) {
    const exactName = makeRepo({
      full_name: "example/" + query,
      name: query,
      description: misleadingDescription,
      stargazers_count: 100000,
    });
    const candidate = curatedCatalog.find((p) => p.name === expectedName);
    assert.ok(candidate, expectedName);
    const page = curateDiscoveryPage([exactName, candidate], {
      explicitQuery: query,
    });
    assert.equal(page.projects[0]?.name, expectedName, query);
  }
});
