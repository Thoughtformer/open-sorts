import type {
  DiscoveryProvenance,
  Project,
  ProjectHealthStatus,
  SuppressionReasonCode,
} from "./catalog.ts";
import { categoryByName, taxonomy } from "./taxonomy.ts";
import {
  lookupPermittedSeed,
  permittedSeeds,
  resolveEditorialSources,
  type PermittedSeed,
} from "./discovery-seeds.ts";

/**
 * Per-category vetted canonical repo lookup derived directly from the
 * auditable permitted seed registry (apps/web/lib/discovery-seeds.ts).
 */
export const vettedReposByCategory: Record<string, readonly string[]> = (() => {
  const byCategory: Record<string, string[]> = {};
  for (const entry of permittedSeeds) {
    for (const catId of entry.categoryIds) {
      if (!byCategory[catId]) byCategory[catId] = [];
      if (!byCategory[catId].includes(entry.repo)) {
        byCategory[catId].push(entry.repo);
      }
    }
  }
  return byCategory;
})();

const allVettedRepos = new Set(permittedSeeds.map((entry) => entry.repo));

const newcomerTopics = new Set([
  "good-first-issue",
  "good-first-issues",
  "first-timers-only",
  "help-wanted",
  "beginner-friendly",
  "hacktoberfest",
  "up-for-grabs",
]);

const genericRepoNames = new Set([
  "design",
  "art",
  "paint",
  "draw",
  "drawing",
  "canvas",
  "music",
  "audio",
  "sound",
  "video",
  "photo",
  "photos",
  "notes",
  "note",
  "notebook",
  "game",
  "games",
  "editor",
  "studio",
  "app",
  "web",
  "webapp",
  "site",
  "website",
  "tool",
  "tools",
  "project",
  "projects",
  "demo",
  "example",
  "examples",
  "sample",
  "test",
  "starter",
  "template",
  "boilerplate",
  "clone",
  "portfolio",
  "todo",
  "chat",
  "ai",
  "bot",
  "player",
  "gallery",
  "blog",
  "wiki",
  "docs",
  "documentation",
  "dashboard",
  "client",
  "server",
  "core",
  "learning",
  "course",
  "homework",
  "assignment",
  "tutorial",
  "productivity",
  "community",
  "education",
  "visualization",
  "accessibility",
  "fabrication",
  "self-hosted",
  "creative",
  "home",
  "cc0",
]);

const homeworkClonePattern =
  /\b(interview questions?|leetcode|homework|coursework|bootcamp|assignment|my personal notes|study notes|class notes|lecture notes|spotify clone|netflix clone|youtube clone|figma clone|notion clone|twitter clone|instagram clone|tiktok clone|whatsapp clone|practice project|learning project|final project for)\b/i;

const awesomeListPattern =
  /\b(awesome list|curated list of|collection of awesome)\b/i;

const mirrorDescriptionPattern =
  /^\s*(?:read[- ]only\s+)?mirror\s+of\b|\bunofficial\s+mirror\b/i;

const placeholderDescriptionPattern =
  /^the maintainers haven[’']t added a description yet|^no description/i;

const rfcOrSpecPattern =
  /\b(rfc|rfcs|specification|working group|design doc|design documents?|standards? proposal|proposals? for)\b/i;

export function normalizeRepoSlug(repo: string): string {
  const cleaned = repo
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\/(?:www\.)?(?:github|gitlab|codeberg)\.(?:com|org)\//i, "")
    .replace(/[?#].*$/, "")
    .replace(/\/(?:tree|blob|releases|issues|pull|pulls|wiki|actions|commits|raw)(?:\/.*)?$/i, "")
    .replace(/\.git$/i, "")
    .replace(/^\/+|\/+$/g, "");
  return cleaned;
}

export function extractRepoOwner(project: Project): string {
  const slug = normalizeRepoSlug(project.repo || project.source || "");
  const parts = slug.split("/").filter(Boolean);
  return parts.length >= 2 ? parts[0] : "";
}

export function normalizeNameKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Normalizes a non-forge homepage URL for canonical deduplication (strips
 * protocol, www., trailing slash, tracking query params, and hashes).
 */
export function canonicalHomepageKey(homepage?: string): string | null {
  if (!homepage) return null;
  try {
    const url = new URL(
      /^https?:\/\//i.test(homepage.trim())
        ? homepage.trim()
        : `https://${homepage.trim()}`,
    );
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (
      !host ||
      host === "github.com" ||
      host === "gitlab.com" ||
      host.endsWith(".github.io") ||
      host.endsWith(".gitlab.io") ||
      host === "localhost"
    ) {
      return null;
    }
    const path = url.pathname.replace(/\/+$/, "").toLowerCase();
    if (path.length > 40) return null;
    return `${host}${path}`;
  } catch {
    return null;
  }
}

/**
 * Computes canonical real identity key from source URL / repo slug so
 * duplicates, redirects, mirrors, and starter-vs-live copies resolve to one project.
 */
export function canonicalProjectIdentity(project: Project): string {
  const fromSource = project.source
    ? project.source.trim().toLowerCase()
    : "";
  if (fromSource.includes("gitlab.com/")) {
    return `gitlab:${normalizeRepoSlug(fromSource)}`;
  }
  if (fromSource.includes("github.com/")) {
    return `github:${normalizeRepoSlug(fromSource)}`;
  }
  if (fromSource.includes("codeberg.org/")) {
    return `codeberg:${normalizeRepoSlug(fromSource)}`;
  }
  if (fromSource.startsWith("http://") || fromSource.startsWith("https://")) {
    try {
      const url = new URL(fromSource);
      const host = url.hostname.toLowerCase().replace(/^www\./, "");
      const path = url.pathname
        .replace(/\.git$/i, "")
        .replace(/\/+$/, "")
        .toLowerCase();
      return `site:${host}${path}`;
    } catch {
      /* fall through */
    }
  }
  if (project.id.startsWith("curated:")) {
    return project.id;
  }
  const slug = normalizeRepoSlug(project.repo);
  const origin = project.origin === "gitlab" ? "gitlab" : "github";
  return `${origin}:${slug}`;
}

export function isVettedRepo(repo: string, categoryId?: string): boolean {
  const slug = normalizeRepoSlug(repo);
  if (categoryId && vettedReposByCategory[categoryId]?.includes(slug)) {
    return true;
  }
  return allVettedRepos.has(slug);
}

export function isGenericRepoName(name: string): boolean {
  const key = normalizeNameKey(name);
  if (genericRepoNames.has(key)) return true;
  return /^(?:my|simple|basic|mini|react|vue|next|js|python|awesome)-?(?:design|music|notes|game|photo|video|paint|editor|app|clone|todo|chat|bot|player)$/.test(
    key,
  );
}

export type HealthAssessment = {
  status: ProjectHealthStatus;
  delta: number;
  label: string;
};

/**
 * Documented recency & health scoring model (see docs/discovery-source-matrix.md).
 */
export function assessProjectHealth(
  project: Project,
  now = Date.now(),
): HealthAssessment {
  if (project.archived) {
    return { status: "archived", delta: -70, label: "Archived" };
  }
  if (!project.updatedAt) {
    return { status: "unknown", delta: 0, label: "Activity unknown" };
  }
  const updatedMs = Date.parse(project.updatedAt);
  if (!Number.isFinite(updatedMs)) {
    return { status: "unknown", delta: 0, label: "Activity unknown" };
  }
  const ageDays = Math.max(0, (now - updatedMs) / 86_400_000);
  if (ageDays <= 90) {
    return { status: "active", delta: 14, label: "Active (≤90d)" };
  }
  if (ageDays <= 365) {
    return { status: "steady", delta: 6, label: "Updated this year" };
  }
  if (ageDays <= 730) {
    return { status: "aging", delta: -6, label: "Updated 1–2y ago" };
  }
  return { status: "stale", delta: -22, label: "Stale (>2y)" };
}

/**
 * Extracts explicit replacement targets from a user query (e.g.
 * "alternative to Photoshop", "Notion alternative", "replaces Trello").
 */
export function extractReplacementTargets(query: string): string[] {
  const clean = query.trim().toLowerCase();
  if (!clean) return [];
  const targets = new Set<string>();
  const patterns = [
    /(?:alternative to|replaces?|instead of|like)\s+([a-z0-9][a-z0-9 .+-]{1,32}?)(?:\s+(?:for|with|on|in|that|app|software)\b|$)/g,
    /\b([a-z0-9][a-z0-9.+-]{1,28}(?:\s+[a-z0-9.+-]{1,20})?)\s+(?:alternative|replacement)\b/g,
  ];
  for (const pattern of patterns) {
    for (const match of clean.matchAll(pattern)) {
      const candidate = match[1]?.trim();
      if (candidate && candidate.length >= 2) targets.add(candidate);
    }
  }
  return [...targets];
}

export function detectNewcomerFriendly(project: Project): boolean {
  const seed = lookupPermittedSeed(project.repo);
  if (seed?.newcomerFriendly) return true;
  return project.keywords.some((kw) => newcomerTopics.has(kw.toLowerCase()));
}

function mergeProvenanceLists(
  a?: readonly DiscoveryProvenance[],
  b?: readonly DiscoveryProvenance[],
): DiscoveryProvenance[] | undefined {
  const map = new Map<string, DiscoveryProvenance>();
  for (const item of [...(a ?? []), ...(b ?? [])]) {
    const key = `${item.source}|${item.url.toLowerCase()}`;
    if (!map.has(key)) map.set(key, item);
  }
  return map.size ? [...map.values()] : undefined;
}

function defaultDiscoveryProvenance(
  project: Project,
  seed: PermittedSeed | undefined,
): DiscoveryProvenance[] {
  const out: DiscoveryProvenance[] = [];
  if (project.origin === "gitlab" || project.source.toLowerCase().includes("gitlab.com/")) {
    out.push({
      source: "gitlab-api",
      label: "GitLab Public Projects API",
      url: project.source,
      method: "Official GitLab REST API v4",
      licenseNote:
        "Discovery metadata only; verify upstream repository license and media rights separately.",
    });
  } else if (project.source.toLowerCase().includes("github.com/")) {
    out.push({
      source: project.discoveredAt ? "github-api" : "curated-catalog",
      label: project.discoveredAt
        ? "GitHub Search API"
        : "OpenSorts verified catalog",
      url: project.source,
      method: project.discoveredAt
        ? "Official GitHub REST Search API"
        : "Verified canonical repository record",
      licenseNote:
        "Public visibility does not grant reuse rights; inspect pinned LICENSE files before reuse.",
    });
  }
  if (seed) {
    for (const src of resolveEditorialSources(seed.sources)) {
      out.push({
        source: "permitted-seed",
        label: src.label,
        url: src.url,
        method: `Permitted seed (${src.license})`,
        licenseNote: src.scopeNote,
      });
    }
  }
  return out;
}

/**
 * Enriches a normalized forge project with auditable permitted seed signals
 * (replacement targets, editorial provenance, discovery provenance, newcomer signal,
 * and health status) without overwriting upstream code license evidence or inventing reuse rights.
 */
export function enrichProjectSignals(
  project: Project,
  options: { categoryId?: string; now?: number } = {},
): Project {
  const now = options.now ?? Date.now();
  const seed = lookupPermittedSeed(project.repo);
  const health = assessProjectHealth(project, now);
  const newcomerFriendly = detectNewcomerFriendly(project);

  const mergedReplaces = seed?.replaces?.length
    ? [...new Set([...(project.replaces ?? []), ...seed.replaces])]
    : project.replaces;

  const mergedCategoryIds = seed?.categoryIds?.length
    ? [...new Set([...(project.categoryIds ?? []), ...seed.categoryIds])]
    : project.categoryIds;

  const mergedSourcesMap = new Map(
    [
      ...(project.editorialSources ?? []),
      ...(seed ? resolveEditorialSources(seed.sources) : []),
    ].map((src) => [src.id, src]),
  );
  const editorialSources = mergedSourcesMap.size
    ? [...mergedSourcesMap.values()]
    : undefined;

  const discoveryProvenance = mergeProvenanceLists(
    project.discoveryProvenance,
    defaultDiscoveryProvenance(project, seed),
  );

  return {
    ...project,
    ...(seed || project.vetted ? { vetted: true } : {}),
    ...(mergedReplaces?.length ? { replaces: mergedReplaces } : {}),
    ...(mergedCategoryIds?.length ? { categoryIds: mergedCategoryIds } : {}),
    ...(editorialSources?.length ? { editorialSources } : {}),
    ...(discoveryProvenance?.length ? { discoveryProvenance } : {}),
    ...(newcomerFriendly ? { newcomerFriendly: true } : {}),
    healthStatus: health.status,
  };
}

/**
 * Classifies low-signal candidates with explicit auditable reason codes.
 * Returns null if the candidate passes quality checks.
 */
export function classifyLowSignal(
  project: Project,
  options: {
    categoryId?: string;
    explicitQuery?: string;
    now?: number;
  } = {},
): SuppressionReasonCode | null {
  const slug = normalizeRepoSlug(project.repo);
  if (project.vetted || isVettedRepo(slug, options.categoryId)) return null;

  const queryLower = (options.explicitQuery ?? "").trim().toLowerCase();
  const text = `${project.name} ${project.description} ${project.keywords.join(" ")}`;
  const stars = project.stars ?? 0;
  const slugParts = slug.split("/").filter(Boolean);
  const ownerLower = slugParts[0] ?? "";
  const repoLower = slugParts.at(-1) ?? project.name.trim().toLowerCase();

  // Org profile (.github) or low-signal personal profile README repos (owner/owner)
  const looksLikeProfileReadme =
    /\b(profile readme|github profile|about me|hi there,? i['’]?m|personal profile)\b/i.test(
      project.description,
    );
  if (
    repoLower === ".github" ||
    (ownerLower &&
      ownerLower === repoLower &&
      (looksLikeProfileReadme || (stars < 50 && project.keywords.length === 0)))
  ) {
    return "org_profile_repo";
  }

  // Archived or severely unmaintained (>4 years stale) low-adoption repos
  if (project.archived) {
    return "archived_or_unmaintained";
  }
  if (project.updatedAt) {
    const updatedMs = Date.parse(project.updatedAt);
    const now = options.now ?? Date.now();
    if (
      Number.isFinite(updatedMs) &&
      now - updatedMs > 4 * 365 * 86_400_000 &&
      stars < 500 &&
      !queryLower
    ) {
      return "archived_or_unmaintained";
    }
  }

  // Unvetted forks or explicit mirrors
  if (
    project.fork ||
    mirrorDescriptionPattern.test(project.description) ||
    /-mirror$/i.test(project.name.trim())
  ) {
    return "mirror_or_fork_noise";
  }

  if (
    (placeholderDescriptionPattern.test(project.description) ||
      project.description.trim().length < 16) &&
    stars < 100 &&
    project.keywords.length === 0
  ) {
    return "placeholder_description";
  }

  if (
    (/^awesome[-_\s]/i.test(project.name) || awesomeListPattern.test(text)) &&
    !queryLower.includes("awesome") &&
    !queryLower.includes("list")
  ) {
    return "awesome_or_link_list";
  }

  if (
    homeworkClonePattern.test(text) &&
    (!queryLower || !homeworkClonePattern.test(queryLower))
  ) {
    return "homework_or_tutorial_clone";
  }

  if (
    options.categoryId === "art" &&
    (rfcOrSpecPattern.test(text) ||
      (normalizeNameKey(project.name) === "design" &&
        !project.categoryIds?.includes("art")))
  ) {
    return "rfc_or_spec_doc";
  }

  if (
    options.categoryId &&
    options.categoryId !== "science" &&
    rfcOrSpecPattern.test(text) &&
    !queryLower
  ) {
    return "rfc_or_spec_doc";
  }

  if (
    options.categoryId &&
    isGenericRepoName(project.name) &&
    !project.categoryIds?.includes(options.categoryId) &&
    !queryLower
  ) {
    return "generic_untagged_name";
  }

  return null;
}

export function isLowQualityCandidate(
  project: Project,
  options: {
    categoryId?: string;
    explicitQuery?: string;
    now?: number;
  } = {},
): boolean {
  return classifyLowSignal(project, options) !== null;
}

export type CurationOptions = {
  category?: string;
  explicitQuery?: string;
  sort?: string;
  limit?: number;
  now?: number;
};

export type DiversityMetrics = {
  uniqueCategories: number;
  uniqueOwners: number;
  maxPerCategory: number;
  maxPerOwner: number;
};

export type CurationResult = {
  projects: Project[];
  hiddenLowQuality: number;
  dedupedCount: number;
  rawCount: number;
  suppressedReasons: Partial<Record<SuppressionReasonCode, number>>;
  suppressedSample: Array<{ repo: string; reason: SuppressionReasonCode }>;
  diversity: DiversityMetrics;
};

function thumbnailPriority(thumbnail?: Project["thumbnail"]): number {
  if (!thumbnail) return 0;
  if (thumbnail.kind === "screenshot") return 3;
  if (thumbnail.kind === "media") return 2;
  if (thumbnail.kind === "header") return 1;
  return 1;
}

function hasRealCover(thumbnail?: Project["thumbnail"]): boolean {
  return thumbnail?.kind === "screenshot" || thumbnail?.kind === "media";
}

function mergeDuplicateProjects(winner: Project, other: Project): Project {
  const bestThumb =
    thumbnailPriority(winner.thumbnail) >= thumbnailPriority(other.thumbnail)
      ? (winner.thumbnail ?? other.thumbnail)
      : (other.thumbnail ?? winner.thumbnail);
  const mergedCategoryIds = [
    ...new Set([...(winner.categoryIds ?? []), ...(other.categoryIds ?? [])]),
  ];
  const mergedReplaces = [
    ...new Set([...(winner.replaces ?? []), ...(other.replaces ?? [])]),
  ];
  const mergedSourcesMap = new Map(
    [
      ...(winner.editorialSources ?? []),
      ...(other.editorialSources ?? []),
    ].map((src) => [src.id, src]),
  );
  const mergedProvenance = mergeProvenanceLists(
    winner.discoveryProvenance,
    other.discoveryProvenance,
  );
  const winnerPlaceholder =
    placeholderDescriptionPattern.test(winner.description) ||
    winner.description.trim().length < 16;
  const otherSubstantive =
    !placeholderDescriptionPattern.test(other.description) &&
    other.description.trim().length >= 16;
  const description =
    winnerPlaceholder && otherSubstantive ? other.description : winner.description;
  const stars = Math.max(winner.stars ?? 0, other.stars ?? 0);
  const updatedAt = winner.updatedAt || other.updatedAt;
  return {
    ...winner,
    description,
    evidence: winner.evidence ?? other.evidence,
    thumbnail: bestThumb,
    homepage: winner.homepage ?? other.homepage,
    license: winner.license ?? other.license,
    vetted: Boolean(winner.vetted || other.vetted),
    newcomerFriendly: Boolean(winner.newcomerFriendly || other.newcomerFriendly),
    ...(stars > 0 ? { stars } : {}),
    ...(updatedAt ? { updatedAt } : {}),
    ...(mergedCategoryIds.length ? { categoryIds: mergedCategoryIds } : {}),
    ...(mergedReplaces.length ? { replaces: mergedReplaces } : {}),
    ...(mergedSourcesMap.size
      ? { editorialSources: [...mergedSourcesMap.values()] }
      : {}),
    ...(mergedProvenance?.length ? { discoveryProvenance: mergedProvenance } : {}),
  };
}

const queryStopWords = new Set([
  "a",
  "an",
  "the",
  "to",
  "for",
  "of",
  "in",
  "on",
  "with",
  "and",
  "or",
  "my",
  "best",
  "free",
  "open",
  "source",
  "opensource",
  "tool",
  "tools",
  "app",
  "apps",
  "software",
  "alternative",
  "alternatives",
  "replacement",
]);

const intentSynonymGroups: readonly (readonly string[])[] = [
  ["budget", "budgeting", "personal finance", "expense", "accounting", "ynab"],
  ["pixel art", "sprite", "pixel-art", "tileset", "aseprite"],
  ["screen recorder", "screen recording", "screencast", "live streaming", "obs"],
  ["photo backup", "photo library", "photo gallery", "photo management", "google photos"],
  ["markdown", "note taking", "notes", "knowledge base", "notebook", "second brain"],
  ["video editor", "video editing", "nonlinear", "timeline", "premiere"],
  ["self-hosted", "selfhosted", "homelab", "home server"],
  ["3d printing", "slicer", "cad", "parametric", "gcode"],
  ["flashcards", "spaced repetition", "anki", "study"],
  ["password manager", "vault", "credentials", "passkey"],
];

const everydayWorkflows = new Map(
  [
  [
    "tv|television",
    "android tv|google tv|tv launcher|tv remote|tv tuner|home theater|tv capture|tv playback|media server"
  ],
  [
    "food|cooking|recipe|recipes|baking",
    "recipe manager|meal plan|plan meals|save recipes|grocery list|baking calculator|sourdough|pantry inventory"
  ],
  [
    "calorie",
    "calorie counter|food diary|calorie tracking|nutrition tracker"
  ],
  [
    "navigation|gps",
    "offline maps|turn by turn|directions|route planning|gpx tracks|gps navigation"
  ],
  [
    "plant|plants|botany|horticulture",
    "plant care|track plants|plant identification|gardening|growing journal|greenhouse|botanical"
  ],
  [
    "agriculture",
    "farm management|farm work|crop monitoring|farming|tractor|precision agriculture|farm records"
  ],
  [
    "astronomy|space",
    "planetarium|night sky|star charts|telescope|astrophotography|orbital mechanics|satellite tracking"
  ],
  [
    "mechanic|automotive",
    "vehicle diagnostics|obd ii|obd2|elm327|vehicle maintenance|car diagnostics|automotive diagnostic"
  ],
  [
    "mechanical",
    "mechanical design|computer aided design|kinematics|mechanical simulation|parametric cad"
  ],
  [
    "study|school",
    "flashcards|spaced repetition|study planner|classroom|school management"
  ],
  [
    "language",
    "language learning|bilingual reading|vocabulary|dictionary|language practice|bilingual translation"
  ],
  [
    "math",
    "interactive math|math practice|geometry|graphing calculator|symbolic mathematics|math visualization"
  ],
  [
    "collection",
    "collection manager|personal library|catalog your|media collection|museum collection|book catalog"
  ],
  [
    "lighting",
    "lighting control|control lights|rgb lighting|lighting design|home assistant|led effects"
  ],
  [
    "typing",
    "typing practice|typing speed|typing test|keyboard practice"
  ],
  [
    "radio",
    "radio streaming|radio player|software defined radio|fm radio|am radio"
  ],
  [
    "dog|cat",
    "pet care|pet tracker|pet health|pet feeder|dog training|cat feeder"
  ],
  [
    "nature|insects",
    "wildlife|species identification|insect identification|citizen science|field guide"
  ],
  [
    "maintenance",
    "equipment maintenance|maintenance records|repair log|service reminders"
  ],
  [
    "tracker",
    "habit tracker|time tracker|activity tracker|gps tracker|expense tracker|issue tracker"
  ],
  [
    "culture|history",
    "cultural heritage|historical map|digital archive|oral history|museum|historical timeline"
  ],
  [
    "song|tune",
    "songwriting|music composition|guitar tuner|instrument tuning|chord progression"
  ],
  [
    "sleep|health|medical",
    "sleep diary|sleep tracker|health records|health tracking|medical records|health journal"
  ],
  [
    "crafts|sewing|fashion",
    "sewing pattern|garment design|pattern drafting|embroidery|knitting|craft patterns"
  ],
  [
    "cute",
    "desktop pet|pixel pets|virtual pet|cute characters"
  ],
  [
    "survival|camping",
    "offline maps|camping gear|trail maps|first aid guide|outdoor navigation|trip planning"
  ]
].flatMap(([queries, evidence]) =>
    queries.split("|").map((query) => [query, evidence.split("|")] as const),
  ),
);

function computeQueryRelevance(
  project: Project,
  queryLower: string,
  replacementTargets: readonly string[],
  seed: PermittedSeed | undefined,
): number {
  if (!queryLower) return 0;

  const nameLower = project.name.trim().toLowerCase();
  const normQuery = normalizeNameKey(queryLower);
  const normName = normalizeNameKey(project.name);
  const replacesLower = (project.replaces ?? []).map((r) => r.toLowerCase());
  const keywordsLower = project.keywords.map((k) => k.toLowerCase());
  const descLower = `${project.title} ${project.description}`.toLowerCase();
  const catLower = project.category.toLowerCase();
  const searchableFull = `${nameLower} ${descLower} ${keywordsLower.join(" ")} ${replacesLower.join(" ")}`;

  const workflow = everydayWorkflows.get(queryLower);
  const projectEvidence = ` ${(project.description + " " + keywordsLower.join(" "))
    .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;
  const matchesWorkflow = workflow?.some((phrase) => projectEvidence.includes(` ${phrase} `));
  let relevance = matchesWorkflow ? 700 : 0;

  // Replacement / outcome intent (e.g. "Photoshop alternative")
  const matchesReplacement =
    replacementTargets.some((target) =>
      replacesLower.some((rep) => rep.includes(target) || target.includes(rep)),
    ) || replacesLower.some((rep) => queryLower.includes(rep));
  if (matchesReplacement) {
    relevance += 340;
  }

  const matchesOutcome = Boolean(
    seed?.outcomes?.some((outcome) => queryLower.includes(outcome.toLowerCase())),
  );
  if (matchesOutcome) {
    relevance += 200;
  }

  // Exact or phrase name match
  if (normQuery && normName === normQuery) {
    relevance += workflow ? 65 : 460;
  } else if (
    queryLower.length >= 3 &&
    (nameLower.includes(queryLower) ||
      (nameLower.length >= 3 && queryLower.includes(nameLower)))
  ) {
    relevance += workflow ? 45 : 340;
  }

  // Exact multi-word phrase match in description or keywords
  const rawTokens = queryLower.match(/[a-z0-9]+/g) ?? [];
  const tokens = rawTokens.filter((t) => t.length >= 2 && !queryStopWords.has(t));
  const checkTokens = tokens.length ? tokens : rawTokens;
  const meaningfulPhrase = checkTokens.join(" ");

  if (checkTokens.length >= 2 && meaningfulPhrase.length >= 5) {
    if (
      descLower.includes(meaningfulPhrase) ||
      keywordsLower.some((k) => k.includes(meaningfulPhrase))
    ) {
      relevance += 220;
    }
  }

  // Intent synonym match when user uses a common plain-language phrase
  let matchedIntentSynonym = false;
  for (const group of intentSynonymGroups) {
    if (group.some((term) => queryLower.includes(term))) {
      if (group.some((term) => searchableFull.includes(term))) {
        matchedIntentSynonym = true;
        relevance += 110;
        break;
      }
    }
  }

  // Token-level relevance so strongly relevant matches always outrank tangential
  // or higher-star entries even when the tangential entry is vetted or has a cover photo.
  if (checkTokens.length) {
    let matchedCount = 0;
    let tokenPoints = 0;
    for (const token of checkTokens) {
      const inName = nameLower.includes(token);
      const inKeywords = keywordsLower.some(
        (k) => k === token || (token.length >= 3 && k.includes(token)),
      );
      const inReplaces = replacesLower.some((r) => r.includes(token));
      const inCategory = catLower.includes(token);
      const inDesc = descLower.includes(token);
      if (inName || inKeywords || inReplaces || inCategory || inDesc) {
        matchedCount++;
        if (inName) tokenPoints += 160;
        else if (inReplaces) tokenPoints += 130;
        else if (inKeywords) tokenPoints += 105;
        else if (inCategory) tokenPoints += 65;
        else if (inDesc) tokenPoints += 60;
      }
    }
    relevance += Math.min(380, tokenPoints);
    if (matchedCount === checkTokens.length && checkTokens.length >= 2) {
      relevance += 110;
    }
    if (
      matchedCount === 0 &&
      !matchesReplacement &&
      !matchesOutcome &&
      !matchedIntentSynonym
    ) {
      relevance -= 300;
    }
  }

  return relevance;
}

function qualityScore(
  project: Project,
  options: {
    categoryId?: string;
    categoryName?: string;
    explicitQuery?: string;
    replacementTargets: readonly string[];
    now: number;
  },
): number {
  const slug = normalizeRepoSlug(project.repo);
  const seed = lookupPermittedSeed(slug);
  const matchesPrimaryCategory = Boolean(
    options.categoryName && project.category === options.categoryName,
  );
  const matchesActiveCategory = Boolean(
    !options.categoryId ||
      matchesPrimaryCategory ||
      project.categoryIds?.includes(options.categoryId),
  );
  const vettedForCategory =
    (!!options.categoryId &&
      (vettedReposByCategory[options.categoryId]?.includes(slug) ?? false)) ||
    Boolean(project.vetted && matchesActiveCategory);
  const vettedAnywhere = Boolean(project.vetted || allVettedRepos.has(slug));
  const realCover = hasRealCover(project.thumbnail);
  const headerCover = project.thumbnail?.kind === "header";
  const stars = Math.max(0, project.stars ?? 0);
  const queryLower = (options.explicitQuery ?? "").trim().toLowerCase();

  const queryRelevance = computeQueryRelevance(
    project,
    queryLower,
    options.replacementTargets,
    seed,
  );

  // Popularity is damped during explicit keyword searches so keyword & intent
  // relevance always outranks sheer star count.
  let score =
    Math.log10(stars + 1) * (queryLower ? 8 : 16) + queryRelevance;

  // During keyword search, gate vetted/visual boosts by relevance so a popular
  // vetted repo with a weak tangential hit cannot outrank a direct match.
  const curationGate = !queryLower
    ? 1
    : queryRelevance <= 0
      ? 0
      : queryRelevance < 140
        ? 0.35
        : 1;

  // Among comparable relevant matches, rank vetted projects with genuine official
  // covers (screenshots > media) ahead of headers, fallbacks, and unvetted repos.
  let visualAndCurationBoost = 0;
  if (vettedForCategory) {
    if (project.thumbnail?.kind === "screenshot") visualAndCurationBoost = 230;
    else if (realCover) visualAndCurationBoost = 175;
    else if (headerCover) visualAndCurationBoost = 105;
    else visualAndCurationBoost = 55;
  } else if (vettedAnywhere) {
    if (project.thumbnail?.kind === "screenshot") visualAndCurationBoost = 170;
    else if (realCover) visualAndCurationBoost = 130;
    else if (headerCover) visualAndCurationBoost = 75;
    else visualAndCurationBoost = 40;
  } else if (realCover) {
    visualAndCurationBoost = project.thumbnail?.kind === "screenshot" ? 28 : 20;
  } else if (headerCover) {
    visualAndCurationBoost = 10;
  }
  score += Math.round(visualAndCurationBoost * curationGate);

  if (options.categoryId) {
    if (matchesPrimaryCategory) score += 90;
    else if (project.categoryIds?.includes(options.categoryId)) score += 45;
  }

  // Documented recency & health delta
  score += assessProjectHealth(project, options.now).delta;

  if (
    project.description.trim().length >= 30 &&
    !placeholderDescriptionPattern.test(project.description)
  ) {
    score += 12;
  }

  if (project.license) {
    score += 6;
  }

  if (project.keywords.length >= 2) {
    score += 6;
  }

  // Downrank generic same-name clones unless vetted
  if (!vettedAnywhere && isGenericRepoName(project.name)) {
    score -= 48;
  }

  // Downrank developer-only libraries / guide lists in featured discovery
  if (project.developerOnly) score -= 35;
  if (project.kind === "guide") score -= 30;
  if (project.fork) score -= 40;

  return score;
}

function computeDiversityMetrics(projects: readonly Project[]): DiversityMetrics {
  const catCounts = new Map<string, number>();
  const ownerCounts = new Map<string, number>();
  for (const p of projects) {
    const cat = p.category || "Other";
    catCounts.set(cat, (catCounts.get(cat) ?? 0) + 1);
    const owner = extractRepoOwner(p) || p.id;
    ownerCounts.set(owner, (ownerCounts.get(owner) ?? 0) + 1);
  }
  return {
    uniqueCategories: catCounts.size,
    uniqueOwners: ownerCounts.size,
    maxPerCategory: catCounts.size ? Math.max(...catCounts.values()) : 0,
    maxPerOwner: ownerCounts.size ? Math.max(...ownerCounts.values()) : 0,
  };
}

function recordSuppression(
  reasons: Partial<Record<SuppressionReasonCode, number>>,
  sample: Array<{ repo: string; reason: SuppressionReasonCode }>,
  repo: string,
  reason: SuppressionReasonCode,
) {
  reasons[reason] = (reasons[reason] ?? 0) + 1;
  if (sample.length < 25) {
    sample.push({ repo, reason });
  }
}

/**
 * Normalizes and deduplicates projects by canonical repo URL, renamed slug, and
 * verified non-forge homepage; enriches permitted seed & API provenance/outcomes/health;
 * suppresses low-signal noise with explicit reason codes; enforces keyword/intent
 * relevance ahead of popularity; and maintains category/owner diversity on featured pages.
 */
export function curateDiscoveryPage(
  items: readonly Project[],
  options: CurationOptions = {},
): CurationResult {
  const now = options.now ?? Date.now();
  const limit = options.limit ?? 12;
  const categoryName =
    options.category && options.category !== "Everything"
      ? options.category
      : undefined;
  const categoryId = categoryName
    ? categoryByName(categoryName)?.id
    : undefined;
  const explicitQuery = (options.explicitQuery ?? "").trim();
  const replacementTargets = extractReplacementTargets(explicitQuery);

  let dedupedCount = 0;
  let hiddenLowQuality = 0;
  const suppressedReasons: Partial<Record<SuppressionReasonCode, number>> = {};
  const suppressedSample: Array<{ repo: string; reason: SuppressionReasonCode }> = [];

  // 1. Enrich & deduplicate by canonical URL/repo identity, renamed requestedRepo, + non-forge homepage
  const byIdentity = new Map<string, Project>();
  const byAlias = new Map<string, string>();
  const byHomepage = new Map<string, string>();
  const orderedKeys: string[] = [];

  for (const raw of items) {
    const project = enrichProjectSignals(raw, { categoryId, now });
    const identityKey = canonicalProjectIdentity(project);
    const requestedAlias = project.requestedRepo
      ? `${project.origin === "gitlab" ? "gitlab" : "github"}:${normalizeRepoSlug(project.requestedRepo)}`
      : null;
    const homepageKey = canonicalHomepageKey(project.homepage);

    const existingKey =
      byIdentity.has(identityKey)
        ? identityKey
        : byAlias.has(identityKey)
          ? byAlias.get(identityKey)!
          : requestedAlias && byIdentity.has(requestedAlias)
            ? requestedAlias
            : requestedAlias && byAlias.has(requestedAlias)
              ? byAlias.get(requestedAlias)!
              : homepageKey && byHomepage.has(homepageKey)
                ? byHomepage.get(homepageKey)!
                : null;

    if (existingKey) {
      dedupedCount++;
      const prev = byIdentity.get(existingKey)!;
      const prevScore = qualityScore(prev, {
        categoryId,
        categoryName,
        explicitQuery,
        replacementTargets,
        now,
      });
      const nextScore = qualityScore(project, {
        categoryId,
        categoryName,
        explicitQuery,
        replacementTargets,
        now,
      });
      if (nextScore > prevScore) {
        byIdentity.set(existingKey, mergeDuplicateProjects(project, prev));
      } else {
        byIdentity.set(existingKey, mergeDuplicateProjects(prev, project));
      }
      if (requestedAlias) byAlias.set(requestedAlias, existingKey);
      continue;
    }

    byIdentity.set(identityKey, project);
    orderedKeys.push(identityKey);
    if (requestedAlias) byAlias.set(requestedAlias, identityKey);
    if (homepageKey) byHomepage.set(homepageKey, identityKey);
  }

  const uniqueItems = orderedKeys.map((key) => byIdentity.get(key)!);

  // 2. Filter low-quality candidates with explicit reason codes
  const kept: Project[] = [];
  const lowQualityFallback: Project[] = [];

  for (const project of uniqueItems) {
    const reason = classifyLowSignal(project, { categoryId, explicitQuery, now });
    if (reason) {
      hiddenLowQuality++;
      recordSuppression(suppressedReasons, suppressedSample, project.repo, reason);
      lowQualityFallback.push(project);
    } else {
      kept.push(project);
    }
  }

  // 3. Rank candidates cleanly
  const scored = kept.map((project, index) => ({
    project,
    index,
    score: qualityScore(project, {
      categoryId,
      categoryName,
      explicitQuery,
      replacementTargets,
      now,
    }),
  }));

  if (!options.sort || options.sort === "featured") {
    scored.sort((a, b) => b.score - a.score || a.index - b.index);
  } else if (options.sort === "stars") {
    scored.sort(
      (a, b) =>
        (b.project.stars ?? 0) - (a.project.stars ?? 0) ||
        b.score - a.score ||
        a.index - b.index,
    );
  } else if (options.sort === "updated") {
    scored.sort(
      (a, b) =>
        (Date.parse(b.project.updatedAt ?? "") || 0) -
          (Date.parse(a.project.updatedAt ?? "") || 0) ||
        b.score - a.score ||
        a.index - b.index,
    );
  }

  // 4. Cap duplicate same-name repos (max 1 non-vetted repo per exact normalized name)
  const seenNames = new Set<string>();
  const dedupedRanked: typeof scored = [];

  for (const entry of scored) {
    const nameKey = normalizeNameKey(entry.project.name);
    if (!entry.project.vetted && nameKey) {
      if (seenNames.has(nameKey)) {
        dedupedCount++;
        recordSuppression(
          suppressedReasons,
          suppressedSample,
          entry.project.repo,
          "duplicate_name_clone",
        );
        continue;
      }
      seenNames.add(nameKey);
    }
    dedupedRanked.push(entry);
  }

  // 5. Diversity re-ranking on featured sort: prevent one category (on Everything)
  // or one repository owner/org from crowding out independent projects.
  let finalProjects: Project[];
  const isFeatured = !options.sort || options.sort === "featured";
  const applyCategoryCap = isFeatured && !categoryId && !explicitQuery;
  const applyOwnerCap =
    isFeatured && (!categoryId ? dedupedRanked.length > 2 : dedupedRanked.length >= 8);

  if (applyCategoryCap || applyOwnerCap) {
    const maxPerCat = Math.max(2, Math.ceil(limit / 5));
    const maxPerOwner = 2;
    const catCounts = new Map<string, number>();
    const ownerCounts = new Map<string, number>();
    const chosen: Project[] = [];
    const deferred: Project[] = [];

    for (const entry of dedupedRanked) {
      if (chosen.length >= limit) break;
      const cat = entry.project.category || "Other";
      const owner = extractRepoOwner(entry.project) || entry.project.id;
      const catFull = applyCategoryCap && (catCounts.get(cat) ?? 0) >= maxPerCat;
      const ownerFull = applyOwnerCap && (ownerCounts.get(owner) ?? 0) >= maxPerOwner;
      if (catFull || ownerFull) {
        deferred.push(entry.project);
        continue;
      }
      chosen.push(entry.project);
      catCounts.set(cat, (catCounts.get(cat) ?? 0) + 1);
      ownerCounts.set(owner, (ownerCounts.get(owner) ?? 0) + 1);
    }

    // Backfill cleanly if pool is small so we never drop valid results needlessly
    for (const project of deferred) {
      if (chosen.length >= limit) break;
      chosen.push(project);
    }
    finalProjects = chosen;
  } else {
    finalProjects = dedupedRanked.slice(0, limit).map((e) => e.project);
  }

  if (!finalProjects.length && explicitQuery && lowQualityFallback.length) {
    const fallbackProjects = lowQualityFallback.slice(0, limit);
    return {
      projects: fallbackProjects,
      hiddenLowQuality: 0,
      dedupedCount,
      rawCount: items.length,
      suppressedReasons: {},
      suppressedSample: [],
      diversity: computeDiversityMetrics(fallbackProjects),
    };
  }

  return {
    projects: finalProjects,
    hiddenLowQuality,
    dedupedCount,
    rawCount: items.length,
    suppressedReasons,
    suppressedSample,
    diversity: computeDiversityMetrics(finalProjects),
  };
}

/**
 * Promotes locally upvoted projects (saved in this browser only) when using
 * the default featured sort, without fabricating global popularity counts.
 */
export function applyLocalUpvoteOrdering(
  projects: readonly Project[],
  upvotedIds: readonly string[],
  sort: string,
): Project[] {
  if (sort !== "featured" || !upvotedIds.length) return [...projects];
  const upvoted = new Set(upvotedIds);
  const boosted: Project[] = [];
  const rest: Project[] = [];
  for (const project of projects) {
    if (upvoted.has(project.id) || upvoted.has(canonicalProjectIdentity(project))) {
      boosted.push(project);
    } else {
      rest.push(project);
    }
  }
  return [...boosted, ...rest];
}

export type ExploreCategoryShelf = {
  categoryId: string;
  categoryName: string;
  description: string;
  projects: Project[];
  totalAvailable: number;
};

/**
 * Builds the initial Explore screen overview: top five distinct projects per
 * category, ranking vetted, strongly relevant projects with genuine official
 * cover images first. Categories with fewer than five eligible entries return
 * all available distinct entries.
 */
export function buildInitialExploreShelves(
  items: readonly Project[],
  options: {
    perCategory?: number;
    upvotedIds?: readonly string[];
    now?: number;
  } = {},
): ExploreCategoryShelf[] {
  const perCategory = options.perCategory ?? 5;
  const now = options.now ?? Date.now();
  const upvotedIds = options.upvotedIds ?? [];
  const usedAcrossShelves = new Set<string>();
  const shelves: ExploreCategoryShelf[] = [];

  for (const cat of taxonomy) {
    const matches = items.filter(
      (p) => p.category === cat.name || p.categoryIds?.includes(cat.id),
    );
    const curated = curateDiscoveryPage(matches, {
      category: cat.name,
      sort: "featured",
      limit: Math.max(perCategory * 4, matches.length),
      now,
    }).projects;
    const ordered = applyLocalUpvoteOrdering(curated, upvotedIds, "featured");

    const chosen: Project[] = [];
    const chosenKeys = new Set<string>();

    // Pass 1: prefer distinct projects not already featured in an earlier shelf
    for (const project of ordered) {
      if (chosen.length >= perCategory) break;
      const key = canonicalProjectIdentity(project);
      if (chosenKeys.has(key) || usedAcrossShelves.has(key)) continue;
      chosen.push(project);
      chosenKeys.add(key);
      usedAcrossShelves.add(key);
    }

    // Pass 2: if fewer than perCategory, backfill from distinct eligible entries in this category
    if (chosen.length < perCategory) {
      for (const project of ordered) {
        if (chosen.length >= perCategory) break;
        const key = canonicalProjectIdentity(project);
        if (chosenKeys.has(key)) continue;
        chosen.push(project);
        chosenKeys.add(key);
      }
    }

    shelves.push({
      categoryId: cat.id,
      categoryName: cat.name,
      description: cat.description,
      projects: chosen,
      totalAvailable: ordered.length,
    });
  }

  return shelves;
}
