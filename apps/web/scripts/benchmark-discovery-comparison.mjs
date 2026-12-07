#!/usr/bin/env node
/**
 * Before/After Discovery Benchmark & Live Cold/Warm Probe (2026-11-29).
 *
 * Clearly distinguishes:
 *   1. Deterministic Offline Fixture Suite (0 network calls): compares BEFORE
 *      (raw star/un-gated order) vs AFTER (canonical dedupe, keyword/intent
 *      relevance ahead of popularity, low-signal suppression with reason codes,
 *      provenance enrichment, and category/owner diversity).
 *   2. Bounded Live Read-Only Probe (--live, <= 5 API calls + warm cache pass):
 *      measures real cold vs warm latency and request budgets against official
 *      GitHub REST Search API, GitLab REST v4 API, and raw.githubusercontent.com
 *      user-supplied Awesome list verification.
 */
import { performance } from "node:perf_hooks";
import { createDiscoveryService, normalizeProject } from "../lib/discovery-server.ts";
import { createGitLabService } from "../lib/gitlab-server.ts";
import {
  canonicalProjectIdentity,
  curateDiscoveryPage,
  extractRepoOwner,
} from "../lib/discovery-quality.ts";
import { fetchUserSuppliedAwesomeList } from "../lib/community-leads.ts";

const NOW = Date.parse("2026-11-29T00:00:00Z");

function mk(overrides) {
  const base = normalizeProject(
    {
      private: false,
      archived: false,
      fork: false,
      default_branch: "main",
      license: { spdx_id: "MIT" },
      pushed_at: "2026-11-10T00:00:00Z",
      topics: [],
      ...overrides,
    },
    "2026-11-29T00:00:00Z",
    { allowArchivedOrFork: true },
  );
  return {
    ...base,
    ...(overrides.source ? { source: overrides.source } : {}),
    ...(overrides.vetted ? { vetted: true } : {}),
    ...(overrides.thumbnail ? { thumbnail: overrides.thumbnail } : {}),
    ...(overrides.category ? { category: overrides.category } : {}),
    ...(overrides.categoryIds ? { categoryIds: overrides.categoryIds } : {}),
  };
}

// Baseline "BEFORE" comparator: popularity-first (stars desc), no canonical dedupe,
// no reason-code suppression, no relevance gating, no diversity cap.
function runBaselinePopularity(items, limit = 10) {
  return [...items]
    .sort((a, b) => (b.stars ?? 0) - (a.stars ?? 0))
    .slice(0, limit);
}

function countDuplicates(list) {
  const ids = list.map((p) => canonicalProjectIdentity(p));
  const canonicalDups = ids.length - new Set(ids).size;
  const names = list.map((p) => p.name.trim().toLowerCase());
  const sameNameDups = names.length - new Set(names).size;
  return { canonicalDups, sameNameDups };
}

function summarizeDiversity(list) {
  const cats = new Map();
  const owners = new Map();
  for (const p of list) {
    cats.set(p.category, (cats.get(p.category) ?? 0) + 1);
    const owner = extractRepoOwner(p) || p.id;
    owners.set(owner, (owners.get(owner) ?? 0) + 1);
  }
  return {
    uniqueCategories: cats.size,
    maxPerCategory: cats.size ? Math.max(...cats.values()) : 0,
    uniqueOwners: owners.size,
    maxPerOwner: owners.size ? Math.max(...owners.values()) : 0,
  };
}

function buildFixtureScenarios() {
  const shot = (repo) => ({
    url: `https://raw.githubusercontent.com/${repo}/main/docs/screenshot.png`,
    creditUrl: `https://github.com/${repo}`,
    kind: "screenshot",
  });

  return [
    {
      name: 'Keyword: "pixel art"',
      category: "Everything",
      query: "pixel art",
      isRelevant: (p) =>
        /pixel|sprite|aseprite/i.test(`${p.name} ${p.description} ${p.keywords.join(" ")}`),
      items: [
        mk({ full_name: "blender/blender", name: "blender", description: "3D creation suite for modeling, animation, and art.", topics: ["3d", "modeling"], stargazers_count: 250000, vetted: true, thumbnail: shot("blender/blender") }),
        mk({ full_name: "lists/awesome-pixel-art", name: "awesome-pixel-art", description: "A curated list of awesome pixel art tools and links.", stargazers_count: 18000 }),
        mk({ full_name: "Orama-Interactive/Pixelorama", name: "Pixelorama", description: "Free and open-source 2D sprite editor and pixel art studio.", topics: ["pixel-art", "sprite-editor"], stargazers_count: 7400, vetted: true, thumbnail: shot("Orama-Interactive/Pixelorama") }),
        mk({ full_name: "orama-interactive/pixelorama", name: "Pixelorama", source: "https://github.com/Orama-Interactive/Pixelorama/tree/main?tab=readme-ov-file", description: "The maintainers haven’t added a description yet.", stargazers_count: 7400 }),
        mk({ full_name: "LibreSprite/LibreSprite", name: "LibreSprite", description: "Animated sprite editor and pixel art tool.", topics: ["pixel-art", "sprites"], stargazers_count: 4900, vetted: true }),
        mk({ full_name: "acme/pixel-forge", name: "pixel-forge", description: "Lightweight pixel art and tileset canvas for indie games.", topics: ["pixel-art", "tileset"], stargazers_count: 520 }),
        mk({ full_name: "mirrors/pixel-forge-mirror", name: "pixel-forge-mirror", description: "Read-only mirror of acme/pixel-forge.", stargazers_count: 45 }),
        mk({ full_name: "student/pixel-homework", name: "pixel-homework", description: "Pixel art bootcamp homework assignment.", stargazers_count: 14 }),
        mk({ full_name: "artist99/artist99", name: "artist99", description: "My GitHub profile README for pixel art.", stargazers_count: 8 }),
        mk({ full_name: "piskelapp/piskel", name: "piskel", description: "Simple web-based sprite editor for animated pixel art.", topics: ["pixel-art", "sprite"], stargazers_count: 3400 }),
      ],
    },
    {
      name: 'Keyword/Intent: "budget"',
      category: "Everything",
      query: "budget",
      isRelevant: (p) =>
        /budget|finance|expense|accounting|ynab/i.test(`${p.name} ${p.description} ${p.keywords.join(" ")}`),
      items: [
        mk({ full_name: "obsproject/obs-studio", name: "obs-studio", description: "Video recording and streaming studio for creators on any budget.", topics: ["streaming", "video"], stargazers_count: 61000, vetted: true, thumbnail: shot("obsproject/obs-studio") }),
        mk({ full_name: "actualbudget/actual", name: "actual", description: "Local-first personal finance and envelope budgeting app.", topics: ["personal-finance", "budgeting"], stargazers_count: 17500, vetted: true, thumbnail: shot("actualbudget/actual") }),
        mk({ full_name: "firefly-iii/firefly-iii", name: "firefly-iii", description: "Self-hosted personal finances manager and expense tracker.", topics: ["personal-finance", "budget"], stargazers_count: 16800 }),
        mk({ full_name: "firefly-iii/firefly-iii", name: "firefly-iii", source: "https://github.com/firefly-iii/firefly-iii.git", description: "Personal finances manager.", stargazers_count: 16000 }),
        mk({ full_name: "maybe-finance/maybe", name: "maybe", description: "The OS for your personal finances and household budgeting.", topics: ["finance", "budgeting"], stargazers_count: 34000 }),
        mk({ full_name: "lists/awesome-personal-finance", name: "awesome-personal-finance", description: "A curated list of awesome budgeting links.", stargazers_count: 9200 }),
        mk({ full_name: "student/budget-clone", name: "budget-clone", description: "Bootcamp practice project budget tracker assignment.", stargazers_count: 4 }),
        mk({ full_name: "old/budget-2019", name: "budget-2019", description: "Archived personal budget ledger.", stargazers_count: 120, archived: true }),
      ],
    },
    {
      name: 'Replacement Intent: "Photoshop alternative"',
      category: "Everything",
      query: "Photoshop alternative",
      isRelevant: (p) =>
        /photoshop|painting|image edit|raster|krita|gimp|graphite/i.test(`${p.name} ${p.description} ${p.keywords.join(" ")} ${(p.replaces ?? []).join(" ")}`),
      items: [
        mk({ full_name: "excalidraw/excalidraw", name: "excalidraw", description: "Virtual whiteboard for sketching hand-drawn diagrams.", topics: ["whiteboard", "diagrams"], stargazers_count: 89000, vetted: true, thumbnail: shot("excalidraw/excalidraw") }),
        mk({ full_name: "KDE/krita", name: "krita", description: "Digital painting and illustration studio for artists.", topics: ["digital-painting", "illustration"], stargazers_count: 7900, vetted: true, thumbnail: shot("KDE/krita") }),
        mk({ full_name: "GNOME/gimp", name: "gimp", description: "GNU Image Manipulation Program for photo retouching and image editing.", topics: ["image-editor", "photo-editing"], stargazers_count: 5200, vetted: true }),
        mk({ full_name: "GraphiteEditor/Graphite", name: "Graphite", description: "Procedural vector graphics and raster image editor.", topics: ["vector-graphics", "image-editor"], stargazers_count: 13200, vetted: true, thumbnail: shot("GraphiteEditor/Graphite") }),
        mk({ full_name: "student/photoshop-clone", name: "photoshop-clone", description: "Homework assignment photoshop clone practice project.", stargazers_count: 12 }),
        mk({ full_name: "lists/awesome-photoshop-alternatives", name: "awesome-photoshop-alternatives", description: "Curated list of awesome design tools.", stargazers_count: 6500 }),
      ],
    },
    {
      name: 'Intent: "self-hosted photo backup"',
      category: "Everything",
      query: "self-hosted photo backup",
      isRelevant: (p) =>
        /photo|gallery|immich|photoprism|ente/i.test(`${p.name} ${p.description} ${p.keywords.join(" ")}`),
      items: [
        mk({ full_name: "nextcloud/server", name: "server", description: "Self-hosted productivity platform for files and calendars.", topics: ["self-hosted", "cloud"], stargazers_count: 28000 }),
        mk({ full_name: "immich-app/immich", name: "immich", description: "High performance self-hosted photo and video management solution.", topics: ["self-hosted", "photo-library"], stargazers_count: 58000, vetted: true, thumbnail: shot("immich-app/immich") }),
        mk({ full_name: "photoprism/photoprism", name: "photoprism", description: "AI-powered self-hosted photo gallery and private archive.", topics: ["self-hosted", "photo-gallery"], stargazers_count: 36000, vetted: true }),
        mk({ full_name: "ente-io/ente", name: "ente", description: "End-to-end encrypted photo backup and private cloud gallery.", topics: ["photo-backup", "encrypted"], stargazers_count: 15500, vetted: true }),
        mk({ full_name: "Immich-App/Immich", name: "immich", source: "https://github.com/Immich-App/Immich/releases", description: "Self-hosted photo backup.", stargazers_count: 57900 }),
        mk({ full_name: "org/.github", name: ".github", description: "Community health files for self-hosted photo org.", stargazers_count: 3 }),
      ],
    },
    {
      name: 'Category: "Everything" (Diversity & Org-Cap)',
      category: "Everything",
      query: "",
      isRelevant: (p) => !p.archived && !p.fork && p.name !== ".github",
      items: [
        // 5 high-star Art projects from one org + 1 duplicate mirror
        ...[1, 2, 3, 4, 5].map((i) =>
          mk({
            full_name: `mega-art/studio-${i}`,
            name: `studio-${i}`,
            description: `Digital painting and graphic design studio ${i}.`,
            topics: ["digital-painting", "graphic-design"],
            stargazers_count: 50000 - i * 1000,
            category: "Make Art & Design",
            categoryIds: ["art"],
          }),
        ),
        mk({ full_name: "mega-art/studio-1", name: "studio-1", source: "https://github.com/mega-art/studio-1/blob/main/README.md", description: "Duplicate link.", stargazers_count: 49000 }),
        ...[1, 2, 3].map((i) =>
          mk({
            full_name: `sound-lab-${i}/daw-${i}`,
            name: `daw-${i}`,
            description: `Open-source synthesizer and audio production studio ${i}.`,
            topics: ["synthesizer", "audio"],
            stargazers_count: 12000 - i * 500,
            category: "Make Music & Audio",
            categoryIds: ["music"],
          }),
        ),
        ...[1, 2, 3].map((i) =>
          mk({
            full_name: `write-org-${i}/notes-${i}`,
            name: `notes-${i}`,
            description: `Local-first markdown note taking and knowledge base ${i}.`,
            topics: ["note-taking", "markdown"],
            stargazers_count: 9000 - i * 400,
            category: "Writing, Publishing & Knowledge",
            categoryIds: ["writing"],
          }),
        ),
        ...[1, 2].map((i) =>
          mk({
            full_name: `photo-org-${i}/darkroom-${i}`,
            name: `darkroom-${i}`,
            description: `RAW photo editor and family photo gallery ${i}.`,
            topics: ["photo-editor", "photography"],
            stargazers_count: 8500 - i * 300,
            category: "Photography",
            categoryIds: ["photography"],
          }),
        ),
        mk({ full_name: "curators/awesome-everything", name: "awesome-everything", description: "Curated list of awesome repos.", stargazers_count: 90000 }),
      ],
    },
    {
      name: 'Category: "Make Art & Design"',
      category: "Make Art & Design",
      query: "",
      isRelevant: (p) => p.categoryIds?.includes("art") && !/rfc|awesome|homework/i.test(p.description),
      items: [
        mk({ full_name: "ietf/design", name: "design", description: "RFC and design specification working group documents.", stargazers_count: 4200 }),
        mk({ full_name: "lists/awesome-design", name: "awesome-design", description: "Curated list of awesome design links.", stargazers_count: 35000 }),
        mk({ full_name: "penpot/penpot", name: "penpot", description: "Open-source UI design and prototyping platform.", topics: ["ui-design", "vector-graphics"], stargazers_count: 35000, vetted: true, thumbnail: shot("penpot/penpot") }),
        mk({ full_name: "penpot/penpot", name: "penpot", source: "https://github.com/penpot/penpot.git", description: "Design tool.", stargazers_count: 34900 }),
        mk({ full_name: "KDE/krita", name: "krita", description: "Digital painting and illustration application.", topics: ["digital-painting", "illustration"], stargazers_count: 7900, vetted: true, thumbnail: shot("KDE/krita") }),
        mk({ full_name: "GraphiteEditor/Graphite", name: "Graphite", description: "Vector graphics and procedural art editor.", topics: ["vector-graphics", "graphic-design"], stargazers_count: 13200, vetted: true }),
        mk({ full_name: "student/figma-clone", name: "figma-clone", description: "Figma clone practice project for bootcamp.", stargazers_count: 85 }),
        mk({ full_name: "indie/brushcraft", name: "brushcraft", description: "Lightweight digital painting canvas for tablets.", topics: ["digital-painting", "drawing"], stargazers_count: 680 }),
      ],
    },
  ];
}

console.log("=== 1. OFFLINE DETERMINISTIC FIXTURE COMPARISON (0 NETWORK CALLS) ===");
const scenarios = buildFixtureScenarios();
let totBeforeRel = 0;
let totBeforeN = 0;
let totAfterRel = 0;
let totAfterN = 0;
let totBeforeDups = 0;
let totAfterDups = 0;
const totalReasons = {};

for (const sc of scenarios) {
  const beforeList = runBaselinePopularity(sc.items, 10);
  const t0 = performance.now();
  const after = curateDiscoveryPage(sc.items, {
    category: sc.category,
    explicitQuery: sc.query,
    sort: "featured",
    limit: 10,
    now: NOW,
  });
  const coldMs = performance.now() - t0;
  const t1 = performance.now();
  curateDiscoveryPage(sc.items, {
    category: sc.category,
    explicitQuery: sc.query,
    sort: "featured",
    limit: 10,
    now: NOW,
  });
  const warmMs = performance.now() - t1;

  const beforeRel = beforeList.filter(sc.isRelevant).length;
  const afterRel = after.projects.filter(sc.isRelevant).length;
  const beforeDups = countDuplicates(beforeList);
  const afterDups = countDuplicates(after.projects);
  const beforeDiv = summarizeDiversity(beforeList);
  const afterDiv = after.diversity;

  totBeforeRel += beforeRel;
  totBeforeN += beforeList.length;
  totAfterRel += afterRel;
  totAfterN += after.projects.length;
  totBeforeDups += beforeDups.canonicalDups;
  totAfterDups += afterDups.canonicalDups;
  for (const [k, v] of Object.entries(after.suppressedReasons)) {
    totalReasons[k] = (totalReasons[k] ?? 0) + v;
  }

  console.log(`\n[${sc.name}]`);
  console.log(`  Relevance: ${beforeRel}/${beforeList.length} (${Math.round((beforeRel / beforeList.length) * 100)}%) -> ${afterRel}/${after.projects.length} (${Math.round((afterRel / after.projects.length) * 100)}%)`);
  console.log(`  Top-1 BEFORE: ${beforeList[0]?.repo} (${beforeList[0]?.stars ?? 0}★) | Top-1 AFTER: ${after.projects[0]?.repo} (${after.projects[0]?.stars ?? 0}★)`);
  console.log(`  Canonical Dups: ${beforeDups.canonicalDups} -> ${afterDups.canonicalDups} (deduped=${after.dedupedCount})`);
  console.log(`  Diversity (cats/maxCat, owners/maxOwner): (${beforeDiv.uniqueCategories}/${beforeDiv.maxPerCategory}, ${beforeDiv.uniqueOwners}/${beforeDiv.maxPerOwner}) -> (${afterDiv.uniqueCategories}/${afterDiv.maxPerCategory}, ${afterDiv.uniqueOwners}/${afterDiv.maxPerOwner})`);
  console.log(`  Suppressed (${after.hiddenLowQuality}): ${JSON.stringify(after.suppressedReasons)}`);
  console.log(`  Local timing: pass1=${coldMs.toFixed(2)}ms, pass2=${warmMs.toFixed(2)}ms | External reqs=0`);
}

console.log("\n--- FIXTURE SUMMARY ---");
console.log(
  `Relevance: ${totBeforeRel}/${totBeforeN} (${Math.round((totBeforeRel / totBeforeN) * 100)}%) -> ${totAfterRel}/${totAfterN} (${Math.round((totAfterRel / totAfterN) * 100)}%) | Canonical Dups: ${totBeforeDups} -> ${totAfterDups} | Suppression Reasons: ${JSON.stringify(totalReasons)}`,
);

if (process.argv.includes("--live")) {
  console.log("\n=== 2. BOUNDED LIVE READ-ONLY PROBE (COLD vs WARM LATENCY & REQUEST BUDGETS) ===");
  let githubCalls = 0;
  let gitlabCalls = 0;
  let rawCalls = 0;
  const countingFetch = (counter) => async (input, init) => {
    counter();
    return fetch(input, init);
  };
  const gh = createDiscoveryService({
    fetcher: countingFetch(() => githubCalls++),
    preferRefAndRaw: true,
  });
  const gl = createGitLabService({
    fetcher: countingFetch(() => gitlabCalls++),
  });

  const liveQueries = [
    { label: 'GitHub Category: "Make Art & Design"', fn: () => gh.search("", "Make Art & Design", 1, "any", "featured", "") },
    { label: 'GitHub Keyword: "pixel art"', fn: () => gh.search("pixel art", "Everything", 1, "any", "featured", "") },
    { label: 'GitHub Replacement: "Photoshop alternative"', fn: () => gh.search("Photoshop alternative", "Everything", 1, "any", "featured", "") },
    { label: 'GitLab Category: "Writing, Publishing & Knowledge"', fn: () => gl.search("", "Writing, Publishing & Knowledge", 1, "featured", "") },
  ];

  for (const q of liveQueries) {
    const ghBefore = githubCalls;
    const glBefore = gitlabCalls;
    const tCold = performance.now();
    try {
      const coldRes = await q.fn();
      const coldMs = performance.now() - tCold;
      const coldReqs = (githubCalls - ghBefore) + (gitlabCalls - glBefore);

      const ghMid = githubCalls;
      const glMid = gitlabCalls;
      const tWarm = performance.now();
      await q.fn();
      const warmMs = performance.now() - tWarm;
      const warmReqs = (githubCalls - ghMid) + (gitlabCalls - glMid);

      const dups = countDuplicates(coldRes.projects);
      console.log(`\n[LIVE] ${q.label}`);
      console.log(`  Shown=${coldRes.projects.length} (raw=${coldRes.rawCount}, deduped=${coldRes.dedupedCount}, hidden=${coldRes.hiddenLowQuality}) | canonicalDups=${dups.canonicalDups}`);
      console.log(`  Cold=${coldMs.toFixed(0)}ms (${coldReqs} upstream req) | Warm=${warmMs.toFixed(2)}ms (${warmReqs} upstream req)`);
      console.log(`  SuppressedReasons=${JSON.stringify(coldRes.suppressedReasons ?? {})} | Diversity=${JSON.stringify(coldRes.diversity ?? {})}`);
      console.log(`  Top-3: ${coldRes.projects.slice(0, 3).map((p) => `${p.repo} (${p.stars ?? 0}★${p.vetted ? ",V" : ""})`).join(" | ")}`);
    } catch (err) {
      console.log(`\n[LIVE] ${q.label} -> ERROR: ${err.message}`);
    }
  }

  // Live zero-REST-quota user-supplied Awesome list check via raw.githubusercontent.com
  const tList = performance.now();
  const awesomeRes = await fetchUserSuppliedAwesomeList(
    "https://github.com/awesome-selfhosted/awesome-selfhosted",
    countingFetch(() => rawCalls++),
  );
  const listMs = performance.now() - tList;
  console.log(`\n[LIVE RAW] User-supplied Awesome list: awesome-selfhosted/awesome-selfhosted (${listMs.toFixed(0)}ms, ${rawCalls} raw reqs, 0 GitHub REST core quota)`);
  if (awesomeRes.ok) {
    console.log(`  License=${awesomeRes.collectionLicense.spdx} (shareAlike=${awesomeRes.collectionLicense.shareAlike}, allowsProseReuse=${awesomeRes.collectionLicense.allowsProseReuse})`);
    console.log(`  Extracted=${awesomeRes.extraction.leads.length} canonical repo links | deduped=${awesomeRes.extraction.dedupedCount} | suppressed=${JSON.stringify(awesomeRes.extraction.suppressedReasons)}`);
  } else {
    console.log(`  ERROR: ${awesomeRes.error}`);
  }
  console.log(`\nTOTAL LIVE REQUEST BUDGET: GitHub REST=${githubCalls}, GitLab REST=${gitlabCalls}, Raw GitHub=${rawCalls}`);
}
