import type { DiscoveryStore } from "./discovery-store.ts";
import { applyVerifiedVisual } from "./verified-visuals.ts";
import {
  categories,
  type Project,
  type SourceEvidence,
  type SuppressionReasonCode,
} from "./catalog.ts";
import {
  findLinkedDocPaths,
  findAppStreamThumbnail,
  findOfficialSitePreview,
  findThumbnail,
  safeOfficialSiteUrl,
  type ThumbnailResult,
} from "./thumbnails.ts";
import {
  categoryForgeQuery,
  categorySearch,
  inferTaxonomy,
} from "./taxonomy.ts";
import {
  curateDiscoveryPage,
  type DiversityMetrics,
} from "./discovery-quality.ts";

export type SearchPage = {
  projects: Project[];
  total: number;
  totalIsEstimate?: boolean;
  hiddenLowQuality?: number;
  suppressedReasons?: Partial<Record<SuppressionReasonCode, number>>;
  diversity?: DiversityMetrics;
  dedupedCount?: number;
  rawCount?: number;
  page: number;
  perPage?: number;
  maxPages?: number;
  hasMore: boolean;
  incomplete: boolean;
  query: string;
  checkedAt: string;
};
export class DiscoveryError extends Error {
  status: number;
  retryAt?: string;
  constructor(status: number, message: string, retryAt?: string) {
    super(message);
    this.status = status;
    this.retryAt = retryAt;
  }
}
const pageSize = 12;
const stopWords = new Set(
  "i a an the to for my want build make with and of software something could how these projects please would like that can me create need it app application".split(
    " ",
  ),
);
const repoPattern = /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,99}\/[a-zA-Z0-9_.-]{1,100}$/;
export function validRepo(repo: string) {
  return (
    repoPattern.test(repo) &&
    !repo.split("/").some((p) => p === "." || p === "..")
  );
}
const goalSearchTerms: readonly (readonly [RegExp, string])[] = [
  [/\b(?:draw|create|make)\b.*\bpixel art\b/, "pixel art editor"],
  [/\borganize\b.*\bphotos?\b/, "self-hosted photo management"],
  [/\b(?:write|create|make)\b.*\bvisual novels?\b/, "visual novel engine"],
  [/\bdesign\b.*\b3d print(?:ing)?\b/, "parametric cad"],
  [/\borganize\b.*\bresearch notes?\b/, "reference manager bibliography"],
  [/\b(?:run|host|set up)\b.*\bmedia server\b/, "self-hosted media server"],
  [/\b(?:learn|study)\b.*\bflashcards?\b/, "flashcards spaced repetition"],
  [/\btranscribe\b.*\b(?:audio|speech)\b/, "speech to text transcription"],
  [/\b(?:track|manage)\b.*\b(?:household|personal) budget\b/, "personal budgeting app"],
];

const replacementSearchTerms: readonly (readonly [RegExp, string])[] = [
  [/\b(?:alternative to|replace|instead of)\s+photoshop\b|\bphotoshop\s+alternative\b/, '"digital painting" OR "image editor"'],
  [/\b(?:alternative to|replace|instead of)\s+figma\b|\bfigma\s+alternative\b/, '"ui design" OR "vector graphics"'],
  [/\b(?:alternative to|replace|instead of)\s+illustrator\b|\billustrator\s+alternative\b/, '"vector graphics" OR "svg editor"'],
  [/\b(?:alternative to|replace|instead of)\s+notion\b|\bnotion\s+alternative\b/, '"note taking" OR "knowledge base"'],
  [/\b(?:alternative to|replace|instead of)\s+google photos\b|\bgoogle photos\s+alternative\b/, '"photo management" OR "photo gallery"'],
  [/\b(?:alternative to|replace|instead of)\s+lightroom\b|\blightroom\s+alternative\b/, '"raw processing" OR "photo editor"'],
  [/\b(?:alternative to|replace|instead of)\s+premiere\b|\bpremiere\s+alternative\b/, '"video editor" OR "video editing"'],
  [/\b(?:alternative to|replace|instead of)\s+(?:ableton|fl studio)\b|\b(?:ableton|fl studio)\s+alternative\b/, '"digital audio workstation" OR "music production"'],
  [/\b(?:alternative to|replace|instead of)\s+(?:autocad|fusion 360)\b|\b(?:autocad|fusion 360)\s+alternative\b/, '"parametric cad" OR "3d modeling"'],
  [/\b(?:alternative to|replace|instead of)\s+(?:1password|lastpass)\b|\b(?:1password|lastpass)\s+alternative\b/, '"password manager"'],
  [/\b(?:alternative to|replace|instead of)\s+plex\b|\bplex\s+alternative\b/, '"media server"'],
  [/\b(?:alternative to|replace|instead of)\s+trello\b|\btrello\s+alternative\b/, '"kanban" OR "project management"'],
  [/\b(?:alternative to|replace|instead of)\s+calendly\b|\bcalendly\s+alternative\b/, '"scheduling" OR "booking calendar"'],
  [/\b(?:alternative to|replace|instead of)\s+ynab\b|\bynab\s+alternative\b/, '"personal finance" OR "budgeting"'],
];

export function searchTerms(input: string) {
  const normalized = input.toLowerCase();
  const replacement = replacementSearchTerms.find(([pattern]) =>
    pattern.test(normalized),
  );
  if (replacement) return replacement[1];
  // Rewrite complete intent phrases, leaving project names and short searches intact.
  if (/^(?:i want to|i'd like to|help me)\s/.test(normalized.trim())) {
    const goal = goalSearchTerms.find(([pattern]) => pattern.test(normalized));
    if (goal) return goal[1];
  }
  const words =
    input
      .toLowerCase()
      .match(/[a-z0-9][a-z0-9-]*/g)
      ?.filter((w) => !stopWords.has(w)) ?? [];
  return [...new Set(words)].slice(0, 6).join(" ");
}
const proseWords = new Set(
  "utility tool tools platform system interface where readers explore what any every different allows allow lets letting simulates streamlined creates lightweight based from into in on at by about including using use users select selecting context menu right click or also should that which when then maybe who your you".split(" "),
);

export function planDiscoveryTerms(input: string) {
  const terms = searchTerms(input);
  const longIdea = input.trim().split(/\s+/).length >= 12;
  if (!longIdea) return { primary: terms, fallback: "" };

  // Extract the first substantive clause for forge search. Keep the
  // complete idea in the workspace; only send compact terms to a forge.
  const clauses = input.toLowerCase().split(/[,;:?!]|\b(?:and (?:also |then )?|plus|as well as)\b/);
  const groups = clauses.map((clause) => [...new Set(
    (clause.match(/[a-z0-9][a-z0-9-]*/g) ?? [])
      .filter((word) => !stopWords.has(word) && !proseWords.has(word)),
  )]).filter((group) => group.length >= 2);

  if (!groups.length) return { primary: terms, fallback: "" };
  const first = groups[0];
  return {
    primary: first.slice(0, 3).join(" "),
    fallback: first.length >= 3 ? first.slice(0, 2).join(" ") : "",
  };
}


export const discoveryQueryLimit = 600;
export function buildQuery(
  input: string,
  category: string,
  license = "any",
  subcategory = "",
) {
  if (input.length > discoveryQueryLimit || !categories.includes(category))
    throw new DiscoveryError(
      400,
      "Try a shorter search or choose one of the categories.",
    );
  if (!["any", "cc0-1.0", "mit", "apache-2.0", "gpl-3.0"].includes(license))
    throw new DiscoveryError(400, "Choose an available license filter.");
  let categoryTerms: string;
  let forgeCategoryQuery = "";
  try {
    categoryTerms = categorySearch(category, subcategory);
    if (category !== "Everything") {
      forgeCategoryQuery = categoryForgeQuery(category, subcategory);
    }
  } catch {
    throw new DiscoveryError(
      400,
      "Choose a subcategory within the selected category.",
    );
  }
  const plan = planDiscoveryTerms(input);
  const hasUserInput = Boolean(plan.primary);
  const terms = [plan.primary, categoryTerms].filter(Boolean).join(" ");
  const fallbackTerms = plan.fallback
    ? [plan.fallback, categoryTerms].filter(Boolean).join(" ")
    : "";
  const licenseFilter = license !== "any" ? ` license:${license}` : "";
  const constraints = `is:public archived:false fork:false${licenseFilter}`;
  const queryFor = (value: string, useCategoryTopics: boolean) => {
    if (useCategoryTopics && forgeCategoryQuery) {
      const starFloor =
        license === "any" ? (subcategory ? " stars:>=15" : " stars:>=25") : "";
      return `${forgeCategoryQuery}${starFloor} ${constraints}`;
    }
    if (value) {
      return `${value} in:name,description,topics ${constraints}`;
    }
    const defaultFeed =
      license === "any" ? "topic:self-hosted stars:>250 " : "";
    return `${defaultFeed}${constraints}`;
  };
  return {
    terms,
    query: queryFor(terms, !hasUserInput),
    fallbackTerms,
    fallbackQuery: fallbackTerms ? queryFor(fallbackTerms, false) : "",
  };
}
export function classify(repo: Record<string, unknown>) {
  return inferTaxonomy(
    typeof repo.name === "string" ? repo.name : "",
    typeof repo.description === "string" ? repo.description : "",
    Array.isArray(repo.topics)
      ? repo.topics.filter((x): x is string => typeof x === "string")
      : [],
  );
}
const numericRepoSegment = /^\d{1,20}$/;
const gitShaPattern = /^[a-f0-9]{40}$/i;
const reviewedPreviewSites = new Map([
  ["obsproject/obs-studio", "https://obsproject.com/"],
  ["aseprite/aseprite", "https://www.aseprite.org/"],
]);
const redirectStatuses = new Set([301, 302, 307, 308]);
const rootLicenseName = /^(?:licen[cs]es?|copying|copyright|unlicense|notice)(?:[._-][\w.-]+)?$/i;
const rootReadmeName = /^readme(?:\.[\w.-]+)?$/i;

export function safeGitHubRedirectPath(location: string | null): string | null {
  if (!location || location.length > 1000) return null;
  let url: URL;
  try {
    url = new URL(location.trim(), "https://api.github.com");
  } catch {
    return null;
  }
  if (
    url.protocol !== "https:" ||
    url.hostname !== "api.github.com" ||
    url.username ||
    url.password ||
    url.port ||
    url.hash
  )
    return null;
  const segments = url.pathname.split("/").filter(Boolean);
  if (segments.some((segment) => segment === "." || segment === "..")) return null;
  if (segments[0] === "repos" && segments.length >= 3) {
    const candidate = `${decodeURIComponent(segments[1])}/${decodeURIComponent(segments[2])}`;
    if (!validRepo(candidate)) return null;
    return `${url.pathname}${url.search}`;
  }
  if (
    segments[0] === "repositories" &&
    segments.length >= 2 &&
    numericRepoSegment.test(segments[1])
  ) {
    return `${url.pathname}${url.search}`;
  }
  return null;
}

export function isGitHubRateLimitResponse(
  status: number,
  headers: Headers,
  bodyText = "",
): boolean {
  if (status === 429) return true;
  if (status !== 403) return false;
  if (headers.get("x-ratelimit-remaining") === "0") return true;
  if (Number(headers.get("retry-after")) > 0) return true;
  return /rate limit|secondary rate limit|abuse detection/i.test(bodyText);
}

export function parseGitInfoRefsHead(
  pktText: string,
  defaultBranch?: string,
): string | null {
  if (!pktText) return null;
  if (defaultBranch) {
    const escaped = defaultBranch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const branchMatch = pktText.match(
      new RegExp(`([a-f0-9]{40}) refs/heads/${escaped}(?:\\r|\\n|\\0|$)`, "i"),
    );
    if (branchMatch) return branchMatch[1].toLowerCase();
  }
  const headMatch = pktText.match(/([a-f0-9]{40}) HEAD(?:\0|\r|\n|\s|$)/i);
  return headMatch ? headMatch[1].toLowerCase() : null;
}

function licenseExcerptFromText(text: string): string | null {
  const excerpt = text.trimStart().slice(0, 320).trimEnd();
  return excerpt || null;
}

function looksDualLicenseText(text: string): boolean {
  return /\bdual[- ]licens|under (?:either of|both)[\s\S]{0,160}(?:apache|mit)/i.test(
    text.slice(0, 2000),
  );
}

function licenseName(value: unknown): string | null {
  if (!value || typeof value !== "object") return null;
  const id = (value as Record<string, unknown>).spdx_id;
  return typeof id === "string" && id !== "NOASSERTION"
    ? id.slice(0, 80)
    : null;
}
export function normalizeProject(
  value: unknown,
  checkedAt: string,
  options: { allowArchivedOrFork?: boolean } = {},
): Project | null {
  if (!value || typeof value !== "object") return null;
  const r = value as Record<string, unknown>;
  const allowArchivedOrFork = options.allowArchivedOrFork === true;
  if (
    typeof r.full_name !== "string" ||
    !validRepo(r.full_name) ||
    r.private !== false ||
    (!allowArchivedOrFork && (r.archived === true || r.fork === true))
  )
    return null;
  const name =
    typeof r.name === "string"
      ? r.name.slice(0, 100)
      : r.full_name.split("/")[1];
  return {
    id: `github:${r.full_name.toLowerCase()}`,
    name,
    title: name.replace(/[-_]+/g, " "),
    repo: r.full_name,
    source: `https://github.com/${r.full_name}`,
    description:
      typeof r.description === "string" && r.description.trim()
        ? r.description.slice(0, 700)
        : "The maintainers haven’t added a description yet. Open the source to learn more.",
    ...classify(r),
    keywords: Array.isArray(r.topics)
      ? r.topics.filter((x): x is string => typeof x === "string").slice(0, 20)
      : [],
    possibilities: [
      "Explore the maintainers’ description and documentation.",
      "Describe which part you would like to adapt or connect.",
    ],
    requirements:
      "Runtime requirements and compatibility have not been inspected.",
    origin: "github",
    license: licenseName(r.license),
    updatedAt: typeof r.pushed_at === "string" ? r.pushed_at : undefined,
    discoveredAt: checkedAt,
    defaultBranch:
      typeof r.default_branch === "string"
        ? r.default_branch.slice(0, 250)
        : undefined,
    stars: typeof r.stargazers_count === "number" ? r.stargazers_count : 0,
    ...(typeof r.homepage === "string" && r.homepage.trim()
      ? { homepage: r.homepage.trim().slice(0, 300) }
      : {}),
    ...(r.archived === true ? { archived: true } : {}),
    ...(r.fork === true ? { fork: true } : {}),
  };
}

export function sourceReadmeExcerpt(text: string) {
  const lines = text.split(/\r?\n/);
  const heading = /^(#{1,6})\s+(.*)$/;
  let fence = "";
  let start = -1;
  let depth = 0;
  for (const [index, line] of lines.entries()) {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (marker) {
      if (!fence) {
        fence = marker[1];
      } else if (
        marker[1][0] === fence[0] &&
        marker[1].length >= fence.length &&
        !marker[2].trim()
      ) {
        fence = "";
      }
      continue;
    }
    if (fence) continue;
    const match = line.match(heading);
    if (!match) continue;
    if (start >= 0 && match[1].length <= depth)
      return lines.slice(start, index).join("\n").slice(0, 1800);
    if (
      start < 0 &&
      /^(?:install(?:ation|ing)?|setup|set up|getting started|quick ?start|requirements|prerequisites)\b/i.test(match[2])
    ) {
      start = index;
      depth = match[1].length;
    }
  }
  return (start >= 0 ? lines.slice(start).join("\n") : text).slice(0, 1800);
}
export function createDiscoveryService({
  fetcher = fetch,
  now = Date.now,
  token = "",
  store,
  preferRefAndRaw = false,
}: {
  fetcher?: typeof fetch;
  now?: () => number;
  token?: string;
  store?: DiscoveryStore;
  preferRefAndRaw?: boolean;
} = {}) {
  const cache = new Map<string, { until: number; value: unknown }>();
  const pending = new Map<string, Promise<unknown>>();
  let blockedUntil = 0,
    minuteStart = 0,
    minuteCount = 0,
    hourStart = 0,
    hourCount = 0,
    dayStart = 0,
    dayCount = 0;
  const searchLimit = token ? 20 : 8;
  const hourlyLimit = token ? 480 : 48;
  const dailyLimit = token ? 4_000 : 400;
  const inspectionReserve = 12;
  function reserve(search: boolean, purpose: "search" | "inspect" | "thumbnail") {
    const t = now();
    if (t < blockedUntil)
      throw new DiscoveryError(
        429,
        "GitHub requests are temporarily limited.",
        new Date(blockedUntil).toISOString(),
      );
    if (t - minuteStart >= 60_000) {
      minuteStart = t;
      minuteCount = 0;
    }
    if (t - hourStart >= 3_600_000) {
      hourStart = t;
      hourCount = 0;
    }
    if (t - dayStart >= 86_400_000) {
      dayStart = t;
      dayCount = 0;
    }
    const hourlyCeiling = purpose === "thumbnail"
      ? hourlyLimit - inspectionReserve
      : hourlyLimit;
    if (
      (search && minuteCount >= searchLimit) ||
      hourCount >= hourlyCeiling ||
      dayCount >= dailyLimit
    )
      throw new DiscoveryError(
        429,
        "GitHub request limit reached.",
        new Date(
          dayCount >= dailyLimit
            ? dayStart + 86_400_000
            : search && minuteCount >= searchLimit
              ? minuteStart + 60_000
              : hourStart + 3_600_000,
        ).toISOString(),
      );
    if (search) minuteCount++;
    hourCount++;
    dayCount++;
  }
  async function request(
    path: string,
    allowMissing = false,
    purpose: "search" | "inspect" | "thumbnail" = path.startsWith("/search/") ? "search" : "inspect",
  ): Promise<unknown> {
    reserve(purpose === "search", purpose);
    if (store) {
      const time = now();
      let retry = await store.cooldown("github").catch(() => 0);
      if (retry <= time && purpose === "search")
        retry = (await store.reserve("github:search", time, 60_000, searchLimit).catch(() => undefined)) ?? 0;
      if (retry <= time)
        retry = (await store.reserve("github:core", time, 3_600_000,
          purpose === "thumbnail" ? hourlyLimit - inspectionReserve : hourlyLimit).catch(() => undefined)) ?? 0;
      if (retry <= time)
        retry = (await store.reserve("github:daily", time, 86_400_000, dailyLimit).catch(() => undefined)) ?? 0;
      if (retry > time)
        throw new DiscoveryError(429, "GitHub request limit reached.", new Date(retry).toISOString());
    }
    let currentPath = path;
    let response: Response | null = null;
    for (let hop = 0; hop <= 2; hop++) {
      try {
        response = await fetcher(`https://api.github.com${currentPath}`, {
          headers: {
            Accept: "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "OpenSorts-Discovery",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          signal: AbortSignal.timeout(12_000),
          redirect: "manual",
        });
      } catch {
        throw new DiscoveryError(
          503,
          "GitHub couldn’t be reached. Please try again shortly.",
        );
      }
      if (!redirectStatuses.has(response.status)) break;
      if (hop === 2) {
        throw new DiscoveryError(
          502,
          "GitHub redirected too many times for this project.",
        );
      }
      const nextPath = safeGitHubRedirectPath(response.headers.get("location"));
      if (!nextPath) {
        throw new DiscoveryError(
          502,
          "GitHub redirected to an unsupported address.",
        );
      }
      currentPath = nextPath;
    }
    if (!response) {
      throw new DiscoveryError(
        503,
        "GitHub couldn’t be reached. Please try again shortly.",
      );
    }
    if (allowMissing && response.status === 404) return null;
    if (response.status === 429 || response.status === 403) {
      const errorText = await response.text().catch(() => "");
      if (isGitHubRateLimitResponse(response.status, response.headers, errorText)) {
        const retry = Number(response.headers.get("retry-after")),
          reset = Number(response.headers.get("x-ratelimit-reset")) * 1000;
        blockedUntil =
          retry > 0
            ? now() + Math.min(retry, 3600) * 1000
            : reset > now()
              ? Math.min(reset, now() + 3_600_000)
              : now() + 60_000;
        await store?.pause("github", blockedUntil).catch(() => undefined);
        throw new DiscoveryError(
          429,
          "GitHub has paused discovery requests. Your saved work is safe; try again after the reset.",
          new Date(blockedUntil).toISOString(),
        );
      }
      throw new DiscoveryError(
        403,
        "GitHub denied access to that project. Other public projects are still available.",
      );
    }
    if (!response.ok)
      throw new DiscoveryError(
        response.status === 404 ? 404 : 502,
        response.status === 404
          ? "That public project is no longer available."
          : "GitHub couldn’t complete that request. Please try again.",
      );
    // Bound data retained from upstream; never render repository HTML or execute it.
    const text = await response.text();
    if (text.length > 2_000_000)
      throw new DiscoveryError(
        502,
        "This source response is too large to inspect here.",
      );
    try {
      return JSON.parse(text);
    } catch {
      throw new DiscoveryError(502, "GitHub returned an unreadable response.");
    }
  }
  async function readBoundedText(response: Response, maxBytes: number): Promise<string | null> {
    if (response.body && typeof response.body.getReader === "function") {
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let out = "";
      let bytes = 0;
      try {
        while (bytes < maxBytes) {
          const { done, value } = await reader.read();
          if (done || !value) break;
          bytes += value.byteLength;
          out += decoder.decode(value, { stream: true });
        }
        out += decoder.decode();
      } finally {
        await reader.cancel().catch(() => undefined);
      }
      return out;
    }
    const text = await response.text().catch(() => "");
    return text.length > maxBytes * 2 ? text.slice(0, maxBytes) : text;
  }
  async function fetchGitHeadRevision(
    canonicalRepo: string,
    defaultBranch?: string,
  ): Promise<string | null> {
    const encoded = canonicalRepo.split("/").map(encodeURIComponent).join("/");
    let url = `https://github.com/${encoded}.git/info/refs?service=git-upload-pack`;
    for (let hop = 0; hop <= 1; hop++) {
      let res: Response;
      try {
        res = await fetcher(url, {
          headers: { "User-Agent": "OpenSorts-Discovery" },
          signal: AbortSignal.timeout(8_000),
          redirect: "manual",
        });
      } catch {
        return null;
      }
      if (redirectStatuses.has(res.status)) {
        const loc = res.headers.get("location");
        if (!loc || hop === 1) return null;
        try {
          const next = new URL(loc, "https://github.com");
          if (
            next.protocol === "https:" &&
            next.hostname === "github.com" &&
            !next.username &&
            !next.password &&
            !next.port &&
            next.pathname.endsWith("/info/refs")
          ) {
            url = next.href;
            continue;
          }
        } catch {
          return null;
        }
        return null;
      }
      if (!res.ok) return null;
      const chunk = await readBoundedText(res, 32_768);
      return chunk ? parseGitInfoRefsHead(chunk, defaultBranch) : null;
    }
    return null;
  }
  async function fetchRawFile(
    canonicalRepo: string,
    revision: string,
    filePath: string,
    maxBytes = 262_144,
  ): Promise<string | null> {
    const encodedRepo = canonicalRepo.split("/").map(encodeURIComponent).join("/");
    const encodedFile = filePath.split("/").map(encodeURIComponent).join("/");
    try {
      const res = await fetcher(
        `https://raw.githubusercontent.com/${encodedRepo}/${revision}/${encodedFile}`,
        {
          headers: { "User-Agent": "OpenSorts-Discovery" },
          signal: AbortSignal.timeout(8_000),
          redirect: "manual",
        },
      );
      if (!res.ok) return null;
      const len = Number(res.headers.get("content-length") ?? "0");
      if (len > maxBytes) return null;
      return await readBoundedText(res, maxBytes);
    } catch {
      return null;
    }
  }
  async function cached<T>(
    key: string,
    ttl: number,
    operation: () => Promise<T>,
  ): Promise<T> {
    const hit = cache.get(key);
    if (hit && hit.until > now()) return hit.value as T;
    if (pending.has(key)) return pending.get(key) as Promise<T>;
    const job = (async () => {
      const shared = await store?.get<T>("github:" + key, now()).catch(() => undefined);
      if (shared) return shared.value;
      const value = await operation();
      await store?.put("github:" + key, value, now(), ttl).catch(() => undefined);
      return value;
    })()
      .then((value) => {
        if (cache.size >= 60) cache.delete(cache.keys().next().value!);
        cache.set(key, { until: now() + ttl, value });
        return value;
      })
      .finally(() => pending.delete(key));
    pending.set(key, job);
    return job;
  }
  const missingRepos = new Map<string, number>();
  return {
    async search(
      input: string,
      category = "Everything",
      page = 1,
      license = "any",
      sort = "featured",
      subcategory = "",
      requestedPerPage = pageSize,
    ): Promise<SearchPage> {
      const perPage = [12, 24, 36].includes(requestedPerPage)
        ? requestedPerPage
        : pageSize;
      const maxPages = Math.min(10, Math.max(1, Math.floor(1000 / perPage)));
      if (!Number.isInteger(page) || page < 1 || page > maxPages)
        throw new DiscoveryError(
          400,
          `Choose a discovery page between 1 and ${maxPages}.`,
        );
      if (!["featured", "stars", "updated"].includes(sort))
        throw new DiscoveryError(400, "Choose an available sort order.");
      const query = buildQuery(input, category, license, subcategory);
      const hasUserInput = Boolean(input.trim());
      return cached(
        `search:v4:${category}:${subcategory}:${query.query}:${query.fallbackQuery}:${page}:${perPage}:${sort}`,
        300_000,
        async () => {
          const fetchSize =
            page === 1 ? Math.min(48, Math.max(24, perPage * 2)) : perPage;
          const params = new URLSearchParams({
            q: query.query,
            per_page: String(fetchSize),
            page: String(page),
            sort:
              sort === "updated"
                ? "updated"
                : sort === "stars" ||
                    !hasUserInput ||
                    query.terms.includes(" OR ")
                  ? "stars"
                  : "",
            order: "desc",
          });
          let data = (await request(
            `/search/repositories?${params}`,
          )) as Record<string, unknown>;
          if (
            !Array.isArray(data.items) ||
            typeof data.total_count !== "number"
          )
            throw new DiscoveryError(
              502,
              "GitHub returned an incomplete project list.",
            );
          let appliedTerms = query.terms;
          let broadened = false;
          if (page === 1 && data.items.length === 0 && query.fallbackQuery) {
            params.set("q", query.fallbackQuery);
            try {
              const fallback = (await request(`/search/repositories?${params}`)) as Record<string, unknown>;
              if (Array.isArray(fallback.items) && typeof fallback.total_count === "number") {
                data = fallback;
                appliedTerms = query.fallbackTerms;
                broadened = true;
              }
            } catch (error) {
              // A fallback pause should be visible and must carry the retry time.
              if (error instanceof DiscoveryError && error.status === 429) throw error;
            }
          }
          const checkedAt = new Date(now()).toISOString();
          const normalized = (data.items as unknown[])
            .map((x) => normalizeProject(x, checkedAt))
            .filter((x): x is Project => x !== null)
            .map(applyVerifiedVisual);
          const curated = curateDiscoveryPage(normalized, {
            category,
            explicitQuery: input,
            sort,
            limit: perPage,
            now: now(),
          });
          const totalCount = Math.max(0, Number(data.total_count));
          const computedMaxPages = Math.min(
            maxPages,
            Math.max(1, Math.ceil(Math.min(totalCount, 1000) / perPage)),
          );
          return {
            projects: curated.projects,
            total: totalCount,
            totalIsEstimate: true,
            hiddenLowQuality: curated.hiddenLowQuality,
            suppressedReasons: curated.suppressedReasons,
            diversity: curated.diversity,
            dedupedCount: curated.dedupedCount,
            rawCount: curated.rawCount,
            page,
            perPage,
            maxPages: computedMaxPages,
            hasMore:
              !broadened &&
              page < computedMaxPages &&
              page * perPage < Math.min(totalCount, 1000),
            incomplete: data.incomplete_results === true,
            query: appliedTerms,
            checkedAt,
          };
        },
      );
    },
    async inspect(repo: string): Promise<Project> {
      if (!validRepo(repo))
        throw new DiscoveryError(400, "Choose a valid public GitHub project.");
      const key = repo.toLowerCase();
      const missingUntil = missingRepos.get(key);
      if (missingUntil && missingUntil > now())
        throw new DiscoveryError(404, "That public project is no longer available.");
      missingRepos.delete(key);
      return cached(`inspect:${key}`, 3_600_000, async () => {
        const base = `/repos/${repo.split("/").map(encodeURIComponent).join("/")}`;
        const metadata = await request(base, true);
        if (metadata === null) {
          if (missingRepos.size >= 60) missingRepos.delete(missingRepos.keys().next().value!);
          missingRepos.set(key, now() + 60_000);
          throw new DiscoveryError(404, "That public project is no longer available.");
        }
        const checkedAt = new Date(now()).toISOString();
        const project = normalizeProject(metadata, checkedAt, {
          allowArchivedOrFork: true,
        });
        if (!project)
          throw new DiscoveryError(
            404,
            "That project is not an available public source project.",
          );
        const canonicalRepo = project.repo;
        const canonicalBase = `/repos/${canonicalRepo.split("/").map(encodeURIComponent).join("/")}`;
        const renamed = canonicalRepo.toLowerCase() !== repo.toLowerCase();

        let retrievalMode: "ref-and-raw" | "rest-api" = "rest-api";
        let revision: string | null = null;
        if (preferRefAndRaw) {
          revision = await fetchGitHeadRevision(canonicalRepo, project.defaultBranch);
          if (revision) retrievalMode = "ref-and-raw";
        }
        if (!revision) {
          const commits = (await request(`${canonicalBase}/commits?per_page=1`)) as {
            sha?: string;
          }[];
          revision = typeof commits?.[0]?.sha === "string" ? commits[0].sha : null;
        }
        if (typeof revision !== "string" || !gitShaPattern.test(revision))
          throw new DiscoveryError(
            502,
            "A source revision could not be verified.",
          );

        const safePath = (r: Record<string, unknown> | null) =>
          r &&
          typeof r.path === "string" &&
          r.path.length < 500 &&
          !r.path.split("/").some((p) => p === "..")
            ? r.path
            : null;
        const decodeBase64 = (obj: Record<string, unknown> | null): string | null => {
          if (
            obj?.encoding !== "base64" ||
            typeof obj.content !== "string" ||
            obj.content.length >= 500_000
          )
            return null;
          try {
            const bytes = Uint8Array.from(
              atob(obj.content.replace(/\s/g, "")),
              (c) => c.charCodeAt(0),
            );
            return new TextDecoder().decode(bytes);
          } catch {
            return null;
          }
        };

        let licenseSpdx: string | null = null;
        let licensePath: string | null = null;
        let additionalLicensePaths: string[] = [];
        let licenseExcerpt: string | null = null;
        let rawLicenseText: string | null = null;
        let readmePath: string | null = null;
        let readmeFullText: string | null = null;
        let usedRawFiles = false;

        let listedRoot = false;
        if (preferRefAndRaw) {
          const root = await request(`${canonicalBase}/git/trees/${revision}`, true) as
            { truncated?: boolean; tree?: { path?: unknown; type?: unknown; mode?: unknown }[] } | null;
          if (root && !root.truncated && Array.isArray(root.tree)) {
            listedRoot = true;
            const files = root.tree.flatMap(({ path, type, mode }) =>
              type === "blob" && mode !== "120000" && typeof path === "string" &&
              path.length < 150 && /^[\w.-]+$/.test(path) ? [path] : []);
            const licenseFiles = files.filter((file) => rootLicenseName.test(file))
              .sort((a, b) => Number(!/^licen[cs]e(?:[.]|$)/i.test(a)) - Number(!/^licen[cs]e(?:[.]|$)/i.test(b)));
            const listedReadme = files.find((file) => /^readme\.md$/i.test(file)) ??
              files.find((file) => rootReadmeName.test(file));
            licensePath = licenseFiles[0] ?? null;
            additionalLicensePaths = licenseFiles.slice(1);
            readmePath = listedReadme ?? null;
            [rawLicenseText, readmeFullText] = await Promise.all([
              licensePath ? fetchRawFile(canonicalRepo, revision, licensePath, 65_536) : Promise.resolve(null),
              readmePath ? fetchRawFile(canonicalRepo, revision, readmePath) : Promise.resolve(null),
            ]);
            usedRawFiles = rawLicenseText !== null || readmeFullText !== null;
            if (rawLicenseText) {
              licenseExcerpt = licenseExcerptFromText(rawLicenseText);
              // Some files include a contribution agreement before the named grant.
              const namesMit = /distributed under the MIT license\b/i.test(rawLicenseText);
              const includesMitGrant = /permission is hereby granted, free of charge/i.test(rawLicenseText) &&
                /the above copyright notice and this permission notice shall be included/i.test(rawLicenseText) &&
                /the software is provided "as is"/i.test(rawLicenseText);
              licenseSpdx = project.license ?? (namesMit && includesMitGrant ? "MIT" : null);
            }
          }
        }

        if (!listedRoot && !licensePath) {
          const license = (await request(
            `${canonicalBase}/license?ref=${revision}`,
            true,
          )) as Record<string, unknown> | null;
          licensePath = safePath(license);
          licenseSpdx = licenseName(license?.license);
          const decodedLic = decodeBase64(license);
          if (decodedLic) {
            rawLicenseText = decodedLic;
            licenseExcerpt = licenseExcerptFromText(decodedLic);
          }
        }

        if (!listedRoot && !readmePath) {
          const readme = (await request(
            `${canonicalBase}/readme?ref=${revision}`,
            true,
          )) as Record<string, unknown> | null;
          readmePath = safePath(readme);
          readmeFullText = decodeBase64(readme);
        }

        const dualDetected =
          additionalLicensePaths.length > 0 ||
          (rawLicenseText ? looksDualLicenseText(rawLicenseText) : false);
        const licenseStatus: SourceEvidence["licenseStatus"] = !licensePath
          ? "missing"
          : dualDetected
            ? "dual-or-multi-file"
            : !licenseSpdx
              ? "custom-or-unrecognized"
              : "single-spdx";

        const readmeExcerpt = readmeFullText
          ? sourceReadmeExcerpt(readmeFullText)
          : null;
        const evidence: SourceEvidence = {
          revision,
          checkedAt,
          license: licenseStatus === "single-spdx" ? licenseSpdx : null,
          licensePath,
          ...(additionalLicensePaths.length ? { additionalLicensePaths } : {}),
          licenseStatus,
          ...(licenseExcerpt ? { licenseExcerpt } : {}),
          readmePath,
          readmeExcerpt,
          retrievalMode:
            preferRefAndRaw && (retrievalMode === "ref-and-raw" || usedRawFiles)
              ? "ref-and-raw"
              : "rest-api",
        };
        return {
          ...project,
          ...(renamed ? { requestedRepo: repo } : {}),
          evidence,
          ...(readmeExcerpt && evidence.readmePath
            ? {
                thumbnail: findThumbnail(
                  readmeFullText ?? readmeExcerpt,
                  canonicalRepo,
                  revision,
                  evidence.readmePath,
                  {
                    allowedHost: safeOfficialSiteUrl(project.homepage)
                      ? new URL(safeOfficialSiteUrl(project.homepage)!).hostname
                          .toLowerCase()
                          .replace(/^www\./, "")
                      : undefined,
                  },
                ),
              }
            : {}),
        };
      });
    },
    async thumbnail(repo: string, { allowRestFallback = true } = {}) {
      if (!validRepo(repo))
        throw new DiscoveryError(400, "Choose a valid project.");
      // Outbound HTML reads are limited to reviewed project-to-site pairs.
      const safeHomepage = reviewedPreviewSites.get(repo.toLowerCase());
      const allowedHost = safeHomepage
        ? new URL(safeHomepage).hostname.toLowerCase().replace(/^www\./, "")
        : undefined;
      return cached(`thumbnail:v5:${allowRestFallback ? "full" : "raw"}:${repo.toLowerCase()}`, 3_600_000, async () => {
        const base = `/repos/${repo.split("/").map(encodeURIComponent).join("/")}`;
        let revision: string | null = null;
        if (preferRefAndRaw) {
          revision = await fetchGitHeadRevision(repo);
        }
        if (!revision && allowRestFallback) {
          const commits = (await request(`${base}/commits?per_page=1`, false, "thumbnail")) as {
            sha?: string;
          }[];
          revision = typeof commits?.[0]?.sha === "string" ? commits[0].sha : null;
        }
        if (typeof revision !== "string" || !gitShaPattern.test(revision))
          return null;

        let readmeText: string | null = null;
        let readmePath = "README.md";

        if (preferRefAndRaw) {
          for (const candidate of ["README.md", ".github/README.md", "docs/README.md"]) {
            const text = await fetchRawFile(repo, revision, candidate, 262_144);
            if (!text) continue;
            readmePath = candidate;
            readmeText = text;
            break;
          }
        }
        if (!readmeText && allowRestFallback) {
          const readme = (await request(
            `${base}/readme?ref=${revision}`,
            true,
            "thumbnail",
          )) as Record<string, unknown> | null;
          if (
            readme?.encoding === "base64" &&
            typeof readme.content === "string" &&
            readme.content.length <= 500_000 &&
            typeof readme.path === "string"
          ) {
            try {
              readmeText = new TextDecoder().decode(
                Uint8Array.from(atob(readme.content.replace(/\s/g, "")), (c) =>
                  c.charCodeAt(0),
                ),
              );
              readmePath = readme.path;
            } catch {
              readmeText = null;
            }
          }
        }

        let best: ThumbnailResult | undefined = readmeText
          ? findThumbnail(readmeText, repo, revision, readmePath, { allowedHost })
          : undefined;

        if (best?.kind === "screenshot") return best;

        // Bounded 1-hop fallback for linked canonical docs + official project site
        // (only when preferRefAndRaw is enabled, keeping REST core calls untouched).
        if (preferRefAndRaw) {
          if (readmeText) {
            const linkedDocs = findLinkedDocPaths(readmeText, readmePath);
            for (const docPath of linkedDocs.slice(0, 1)) {
              const docText = await fetchRawFile(repo, revision, docPath, 131_072);
              if (!docText) continue;
              const docThumb = /\.(?:metainfo|appdata)\.xml$/i.test(docPath)
                ? findAppStreamThumbnail(docText, repo, revision, docPath, allowedHost)
                : findThumbnail(docText, repo, revision, docPath, {
                allowedHost,
              });
              if (docThumb?.kind === "screenshot") return docThumb;
              if (!best && docThumb) best = docThumb;
            }
          }

          const siteCandidate = safeHomepage;
          if (siteCandidate) {
            try {
              const res = await fetcher(siteCandidate, {
                headers: {
                  Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1",
                  "User-Agent": "OpenSorts-Discovery",
                },
                signal: AbortSignal.timeout(5_000),
                redirect: "manual",
              });
              if (res.status >= 300 && res.status < 400) {
                await res.body?.cancel().catch(() => undefined);
              } else {
                const finalUrl = safeOfficialSiteUrl(res.url || siteCandidate);
                const contentType = res.headers.get("content-type") ?? "";
                if (res.ok && finalUrl && /text\/html|application\/xhtml/i.test(contentType)) {
                  const html = await readBoundedText(res, 98_304);
                  if (html) {
                    const siteThumb = findOfficialSitePreview(html, finalUrl, repo);
                    if (siteThumb?.kind === "screenshot") return siteThumb;
                    if (!best && siteThumb) best = siteThumb;
                  }
                }
              }
            } catch {
              /* Official site timeout or network error falls back cleanly */
            }
          }
        }

        return best ?? null;
      });
    },
  };
}
