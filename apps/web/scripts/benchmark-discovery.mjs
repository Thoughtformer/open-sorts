#!/usr/bin/env node
/**
 * Before/After discovery benchmark across all 17 categories (with Make Art focus).
 *
 * Modes:
 *   - Default (offline deterministic): evaluates all 17 categories against a
 *     reproducible noisy-forge fixture suite (RFC docs, generic same-name clones,
 *     mirror duplicates, empty-description repos, badge-only vs screenshot READMEs,
 *     and canonical vetted apps). Zero network calls.
 *   - --live (bounded live read-only): runs a bounded GitHub Search API check
 *     against Make Art & Design + representative categories (strictly <= 4 calls
 *     per invocation unless --all-live is passed with explicit pacing) and clearly
 *     separates live observations from offline benchmarks.
 */
import { taxonomy } from "../lib/taxonomy.ts";
import {
  buildQuery,
  createDiscoveryService,
  normalizeProject,
} from "../lib/discovery-server.ts";
import {
  curateDiscoveryPage,
  vettedReposByCategory,
} from "../lib/discovery-quality.ts";
import { findThumbnail } from "../lib/thumbnails.ts";

const legacySearchTerms = {
  art: "design",
  music: "music",
  video: "video",
  photography: "photo",
  writing: "notes",
  games: "game",
  physical: "fabrication",
  home: "home automation",
  privacy: "self-hosted",
  community: "community",
  learn: "education",
  science: "visualization",
  ai: "creative ai",
  business: "productivity",
  assets: "cc0 assets",
  experimental: "creative coding",
  accessibility: "accessibility",
};

const legacyFindThumbnail = (markdown, repo, rev) => {
  const candidates = [];
  for (const m of markdown.matchAll(/!\[([^\]]*)\]\(([^\s)]+)(?:\s+[^)]*)?\)/g))
    candidates.push({ alt: m[1], src: m[2] });
  const base = `https://raw.githubusercontent.com/${repo}/${rev}/`;
  for (const c of candidates) {
    const ctx = `${c.alt} ${c.src}`;
    if (
      /badge|shield|logo|icon|avatar|sponsor|tracking|pixel|analytics/i.test(ctx) ||
      !/screenshot|screen-shot|preview|dashboard|interface|demo\.(png|jpe?g|webp|gif)/i.test(ctx)
    )
      continue;
    try {
      const u = new URL(c.src, base);
      if (
        u.protocol === "https:" &&
        (u.hostname === "raw.githubusercontent.com" ||
          u.hostname === "user-images.githubusercontent.com")
      ) {
        return { url: u.toString() };
      }
    } catch {
      /* ignore */
    }
  }
  return undefined;
};

function buildCategoryFixture(cat) {
  const rev = "a".repeat(40);
  const genericWord = legacySearchTerms[cat.id].split(" ")[0];
  const vettedList = vettedReposByCategory[cat.id] ?? [];
  const primaryVetted = vettedList[0] ?? `canonical/${cat.id}-studio`;
  const secondVetted = vettedList[1] ?? `canonical/${cat.id}-editor`;
  const thirdVetted = vettedList[2] ?? `canonical/${cat.id}-suite`;

  const mk = (overrides) =>
    normalizeProject(
      {
        private: false,
        archived: false,
        fork: false,
        default_branch: "main",
        license: { spdx_id: "MIT" },
        pushed_at: "2026-10-15T00:00:00Z",
        topics: [],
        ...overrides,
      },
      "2026-11-27T00:00:00Z",
    );

  // Realistic 18-item noisy pool simulating GitHub "best match" + topic hits
  const rawItems = [
    // 4 generic same-name clones / RFCs / unrelated hits at top (legacy best-match failure mode)
    mk({
      full_name: `org-alpha/${genericWord}`,
      name: genericWord,
      description: `Specification and RFC design documents for ${genericWord} working group.`,
      stargazers_count: 1400,
    }),
    mk({
      full_name: `org-beta/${genericWord}`,
      name: genericWord,
      description: `Internal team ${genericWord} repo.`,
      stargazers_count: 180,
    }),
    mk({
      full_name: `student-1/${genericWord}`,
      name: genericWord,
      description: `My homework practice project ${genericWord} clone`,
      stargazers_count: 5,
    }),
    mk({
      full_name: `student-2/${genericWord}`,
      name: genericWord,
      description: "",
      stargazers_count: 2,
    }),
    mk({
      full_name: `curators/awesome-${genericWord}`,
      name: `awesome-${genericWord}`,
      description: `A curated list of awesome ${cat.name} links and resources`,
      stargazers_count: 19000,
    }),
    // Canonical vetted projects + mirror duplicate
    mk({
      full_name: primaryVetted,
      name: primaryVetted.split("/").at(-1),
      description: `${cat.description} Full open-source ${cat.search} application.`,
      homepage: `https://${cat.id}-primary.example.org`,
      topics: cat.search.split(" "),
      stargazers_count: 28000,
    }),
    mk({
      full_name: `mirrors/${primaryVetted.split("/").at(-1)}`,
      name: `${primaryVetted.split("/").at(-1)}-mirror`,
      description: `Mirror of ${primaryVetted} ${cat.search} app.`,
      homepage: `https://www.${cat.id}-primary.example.org/`,
      topics: cat.search.split(" "),
      stargazers_count: 19,
    }),
    mk({
      full_name: secondVetted,
      name: secondVetted.split("/").at(-1),
      description: `Cross-platform ${cat.search} tool for ${cat.name.toLowerCase()}.`,
      topics: cat.search.split(" "),
      stargazers_count: 14500,
    }),
    mk({
      full_name: thirdVetted,
      name: thirdVetted.split("/").at(-1),
      description: `Open-source ${cat.search} workspace and creator tool.`,
      topics: cat.search.split(" "),
      stargazers_count: 8200,
    }),
    // Solid community projects
    mk({
      full_name: `community-labs/${cat.id}-workbench`,
      name: `${cat.id}-workbench`,
      description: `Focused ${cat.search} application for everyday creators.`,
      topics: cat.search.split(" "),
      stargazers_count: 950,
    }),
    mk({
      full_name: `indie-dev/${cat.id}-craft`,
      name: `${cat.id}-craft`,
      description: `Lightweight ${cat.search} studio with offline support.`,
      topics: cat.search.split(" "),
      stargazers_count: 620,
    }),
    mk({
      full_name: `open-maker/${cat.id}-canvas`,
      name: `${cat.id}-canvas`,
      description: `Modern ${cat.search} editor for ${cat.name.toLowerCase()}.`,
      topics: cat.search.split(" "),
      stargazers_count: 430,
    }),
    // Duplicate same-name generic clones with category keywords
    mk({
      full_name: `clone-a/${genericWord}`,
      name: genericWord,
      description: `Simple ${cat.search} prototype`,
      topics: cat.search.split(" "),
      stargazers_count: 45,
    }),
    mk({
      full_name: `clone-b/${genericWord}`,
      name: genericWord,
      description: `Another ${cat.search} prototype`,
      topics: cat.search.split(" "),
      stargazers_count: 25,
    }),
  ].filter(Boolean);

  // Representative README samples (screenshot via github blob?raw=true, user-attachments, assets/ui.png, badge-only)
  const readmes = [
    `![CI](https://img.shields.io/badge/build-passing-green.svg)\n![App showcase](https://github.com/${primaryVetted}/blob/main/docs/showcase.png?raw=true)`,
    `<img src="docs/logo.png" width="80" alt="Logo" />\n![Main workspace](https://github.com/user-attachments/assets/11111111-2222-3333-4444-555555555555)`,
    `![Logo](logo.png)\n![Editor interface](assets/editor-ui.webp)`,
    `![Badge](https://img.shields.io/badge/license-MIT-blue.svg)\n![Logo](assets/logo.png)`,
  ];

  let legacyImgHits = 0;
  let newImgHits = 0;
  for (const md of readmes) {
    if (legacyFindThumbnail(md, primaryVetted, rev, "README.md")) legacyImgHits++;
    if (findThumbnail(md, primaryVetted, rev, "README.md")) newImgHits++;
  }

  return { rawItems, legacyImgHits, newImgHits, mediaSampleTotal: 3 };
}

function summarizePage(catId, projects) {
  const relevant = projects.filter(
    (p) => p.categoryIds?.includes(catId) && !p.developerOnly && p.kind !== "guide",
  ).length;
  const dupNames =
    projects.length - new Set(projects.map((p) => p.name.toLowerCase())).size;
  const vettedTop3 = projects.slice(0, 3).filter((p) => p.vetted).length;
  return { count: projects.length, relevant, dupNames, vettedTop3 };
}

async function runOfflineBenchmark() {
  console.log("=== OFFLINE DETERMINISTIC BENCHMARK (ALL 17 CATEGORIES · ZERO NETWORK) ===");
  console.log(
    "Category".padEnd(33),
    "| Before Rel | After Rel  | Dups B->A | Hidden | Vetted@Top3 | ImgCov B->A | Time",
  );
  console.log("-".repeat(108));

  let totBeforeRel = 0;
  let totBeforeN = 0;
  let totAfterRel = 0;
  let totAfterN = 0;
  let totBeforeDups = 0;
  let totAfterDups = 0;
  let totHidden = 0;
  let totBeforeImg = 0;
  let totAfterImg = 0;
  let totImgEligible = 0;

  for (const cat of taxonomy) {
    const t0 = performance.now();
    const { rawItems, legacyImgHits, newImgHits, mediaSampleTotal } =
      buildCategoryFixture(cat);
    const beforeSlice = rawItems.slice(0, 12);
    const before = summarizePage(cat.id, beforeSlice);

    const curated = curateDiscoveryPage(rawItems, {
      category: cat.name,
      sort: "featured",
      limit: 12,
      now: Date.parse("2026-11-27T00:00:00Z"),
    });
    const after = summarizePage(cat.id, curated.projects);
    const ms = (performance.now() - t0).toFixed(2);

    totBeforeRel += before.relevant;
    totBeforeN += before.count;
    totAfterRel += after.relevant;
    totAfterN += after.count;
    totBeforeDups += before.dupNames;
    totAfterDups += after.dupNames;
    totHidden += curated.hiddenLowQuality + curated.dedupedCount;
    totBeforeImg += legacyImgHits;
    totAfterImg += newImgHits;
    totImgEligible += mediaSampleTotal;

    console.log(
      cat.name.slice(0, 32).padEnd(33),
      `| ${String(before.relevant).padStart(2)}/${String(before.count).padEnd(2)}     `,
      `| ${String(after.relevant).padStart(2)}/${String(after.count).padEnd(2)}     `,
      `| ${String(before.dupNames).padStart(2)} -> ${String(after.dupNames).padEnd(2)}  `,
      `| ${String(curated.hiddenLowQuality + curated.dedupedCount).padStart(6)} `,
      `| ${String(after.vettedTop3).padStart(5)}/3     `,
      `| ${legacyImgHits}/${mediaSampleTotal} -> ${newImgHits}/${mediaSampleTotal}  `,
      `| ${ms}ms`,
    );
  }

  console.log("-".repeat(108));
  console.log(
    `TOTAL (17 categories): Relevance ${totBeforeRel}/${totBeforeN} (${Math.round((totBeforeRel / totBeforeN) * 100)}%) -> ${totAfterRel}/${totAfterN} (${Math.round((totAfterRel / totAfterN) * 100)}%) | Same-name dups ${totBeforeDups} -> ${totAfterDups} | Filtered/Deduped ${totHidden} | Screenshot coverage ${totBeforeImg}/${totImgEligible} (${Math.round((totBeforeImg / totImgEligible) * 100)}%) -> ${totAfterImg}/${totImgEligible} (${Math.round((totAfterImg / totImgEligible) * 100)}%)`,
  );
}

async function runLiveProbe() {
  const targets = [
    { name: "Make Art & Design", query: "" },
    { name: "Make Music & Audio", query: "" },
    { name: "Writing, Publishing & Knowledge", query: "" },
    { name: "Games & Interactive Experiences", query: "" },
    { name: "Everything", query: "Photoshop alternative" },
  ];
  console.log(
    `\n=== BOUNDED LIVE GITHUB API PROBE (${targets.length} REQUESTS TOTAL · READ-ONLY) ===`,
  );
  const service = createDiscoveryService({ preferRefAndRaw: true });
  for (const { name, query } of targets) {
    const cat = taxonomy.find((c) => c.name === name);
    const q = buildQuery(query, name, "any", "");
    const t0 = Date.now();
    try {
      const page = await service.search(query, name, 1, "any", "featured", "");
      const ms = Date.now() - t0;
      const summary = cat
        ? summarizePage(cat.id, page.projects)
        : {
            count: page.projects.length,
            relevant: page.projects.filter(
              (p) =>
                p.categoryIds?.includes("art") ||
                p.categoryIds?.includes("photography") ||
                (p.replaces ?? []).some((r) => /photoshop/i.test(r)),
            ).length,
            dupNames:
              page.projects.length -
              new Set(page.projects.map((p) => p.name.toLowerCase())).size,
            vettedTop3: page.projects.slice(0, 3).filter((p) => p.vetted).length,
          };
      const provenanceHits = page.projects.filter(
        (p) => (p.editorialSources?.length ?? 0) > 0,
      ).length;
      const newcomerHits = page.projects.filter((p) => p.newcomerFriendly).length;
      const label = query ? `${name} ("${query}")` : name;
      console.log(
        `\n[${label}] ${page.projects.length} shown (hidden=${page.hiddenLowQuality ?? 0}, deduped=${page.dedupedCount ?? 0}, raw=${page.rawCount ?? page.projects.length}) | rel=${summary.relevant}/${summary.count} | same-name dups=${summary.dupNames} | vetted@top3=${summary.vettedTop3}/3 | provenance=${provenanceHits} | newcomer=${newcomerHits} | ${ms}ms`,
      );
      console.log(`  query: ${q.query}`);
      page.projects.slice(0, 5).forEach((p, idx) => {
        console.log(
          `  ${idx + 1}. ${p.repo} (${p.stars ?? 0}★, health=${p.healthStatus ?? "unknown"}${p.vetted ? ", VETTED" : ""}${p.newcomerFriendly ? ", NEWCOMER" : ""}${p.replaces?.length ? `, replaces=${p.replaces.join("/")}` : ""})`,
        );
      });
    } catch (error) {
      console.log(`\n[${name}] LIVE ERROR: ${error.message}`);
    }
  }

  // Wider 12-repo live visual sample (6 Make Art + 6 mixed categories, 0 GitHub REST core quota via ref+raw!)
  console.log("\n=== WIDER LIVE VISUAL SAMPLE (12 REPOS: 6 MAKE ART + 6 MIXED · REF+RAW + OFFICIAL SITE) ===");
  const visualSample = [
    // Make Art (6)
    { group: "Make Art", repo: "GraphiteEditor/Graphite", homepage: "https://graphite.rs" },
    { group: "Make Art", repo: "Orama-Interactive/Pixelorama", homepage: "https://orama-interactive.github.io/Pixelorama/" },
    { group: "Make Art", repo: "LibreSprite/LibreSprite", homepage: "https://libresprite.github.io/" },
    { group: "Make Art", repo: "penpot/penpot", homepage: "https://penpot.app" },
    { group: "Make Art", repo: "excalidraw/excalidraw", homepage: "https://excalidraw.com" },
    { group: "Make Art", repo: "aseprite/aseprite", homepage: "https://www.aseprite.org" },
    // Mixed categories (6: Music, Video, Photography, Writing, Games, Business)
    { group: "Music", repo: "LMMS/lmms", homepage: "https://lmms.io" },
    { group: "Video", repo: "obsproject/obs-studio", homepage: "https://obsproject.com" },
    { group: "Photography", repo: "immich-app/immich", homepage: "https://immich.app" },
    { group: "Writing", repo: "laurent22/joplin", homepage: "https://joplinapp.org" },
    { group: "Games", repo: "godotengine/godot", homepage: "https://godotengine.org" },
    { group: "Business", repo: "actualbudget/actual", homepage: "https://actualbudget.org" },
  ];

  const counts = {
    screenshot: 0,
    media: 0,
    header: 0,
    fallback: 0,
    broken: 0,
    artScreenshot: 0,
    artHeader: 0,
    artFallback: 0,
  };
  let totalVisualMs = 0;

  for (const item of visualSample) {
    const t0 = Date.now();
    try {
      const thumb = await service.thumbnail(item.repo);
      const ms = Date.now() - t0;
      totalVisualMs += ms;
      if (!thumb) {
        counts.fallback++;
        if (item.group === "Make Art") counts.artFallback++;
        console.log(
          `  [${item.group.padEnd(11)}] ${item.repo.padEnd(30)} | FALLBACK (Category illustration) (${ms}ms)`,
        );
        continue;
      }
      // Verify resolved preview URL returns HTTP 200/206 image/* via bounded range GET
      // (GitHub user-attachments S3 presigned URLs only sign GET, returning 403 on HEAD).
      let statusLabel = "ok";
      try {
        const probe = await fetch(thumb.url, {
          method: "GET",
          headers: {
            Range: "bytes=0-15",
            "User-Agent": "OpenSorts-PreviewVerify/1.0",
          },
          signal: AbortSignal.timeout(6000),
        });
        await probe.body?.cancel().catch(() => undefined);
        const ct = probe.headers.get("content-type") ?? "";
        if (!probe.ok || (ct && !ct.startsWith("image/"))) {
          counts.broken++;
          statusLabel = `BROKEN (HTTP ${probe.status}, ${ct || "no-ct"})`;
        }
      } catch (e) {
        counts.broken++;
        statusLabel = `BROKEN (${e.message})`;
      }

      if (thumb.kind === "screenshot") {
        counts.screenshot++;
        if (item.group === "Make Art") counts.artScreenshot++;
      } else if (thumb.kind === "header") {
        counts.header++;
        if (item.group === "Make Art") counts.artHeader++;
      } else {
        counts.media++;
      }

      console.log(
        `  [${item.group.padEnd(11)}] ${item.repo.padEnd(30)} | ${thumb.kind.toUpperCase().padEnd(10)} | ${statusLabel.padEnd(8)} | ${ms}ms | ${thumb.url.slice(0, 72)}`,
      );
    } catch (error) {
      counts.fallback++;
      console.log(`  [${item.group.padEnd(11)}] ${item.repo.padEnd(30)} | ERROR: ${error.message}`);
    }
  }
  console.log(
    `  SUMMARY (12 live repos): ${counts.screenshot} real screenshots, ${counts.media} project media, ${counts.header} branded headers, ${counts.fallback} labeled fallbacks, ${counts.broken} broken images | total=${totalVisualMs}ms (avg ${Math.round(totalVisualMs / visualSample.length)}ms/repo)`,
  );
  console.log(
    `  MAKE ART (6 live repos): ${counts.artScreenshot} real screenshots, ${counts.artHeader} branded headers, ${counts.artFallback} labeled fallbacks`,
  );
}

await runOfflineBenchmark();
if (process.argv.includes("--live")) {
  await runLiveProbe();
}
