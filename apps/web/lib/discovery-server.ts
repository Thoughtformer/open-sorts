import { categories, type Project, type SourceEvidence } from "./catalog.ts";
import { findThumbnail } from "./thumbnails.ts";

export type SearchPage = {
  projects: Project[];
  total: number;
  totalIsEstimate?: boolean;
  page: number;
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
const categoryTerms: Record<string, string> = {
  "Creative tools": "design",
  "Music & media": "music",
  "Everyday life": "self-hosted",
  "Games & worlds": "game",
  "Learning & research": "education",
  "Business & community": "community",
  "Data & maps": "data",
};
const repoPattern = /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,99}\/[a-zA-Z0-9_.-]{1,100}$/;
export function validRepo(repo: string) {
  return (
    repoPattern.test(repo) &&
    !repo.split("/").some((p) => p === "." || p === "..")
  );
}
export function searchTerms(input: string) {
  const words =
    input
      .toLowerCase()
      .match(/[a-z0-9][a-z0-9-]*/g)
      ?.filter((w) => !stopWords.has(w)) ?? [];
  if (words.includes("led")) return "led";
  return [...new Set(words)].slice(0, 6).join(" ");
}
export function buildQuery(input: string, category: string, license = "any") {
  if (input.length > 200 || !categories.includes(category))
    throw new DiscoveryError(
      400,
      "Try a shorter search or choose one of the categories.",
    );
  if (!["any", "cc0-1.0", "mit", "apache-2.0", "gpl-3.0"].includes(license))
    throw new DiscoveryError(400, "Choose an available license filter.");
  const terms = [searchTerms(input), categoryTerms[category]]
    .filter(Boolean)
    .join(" ");
  return {
    terms,
    query: `${terms ? terms + " in:name,description " : license === "any" ? "stars:>100 topic:self-hosted " : ""}is:public archived:false fork:false${license !== "any" ? ` license:${license}` : ""}`,
  };
}
export function classify(
  repo: Record<string, unknown>,
): Pick<Project, "category" | "art"> {
  const words =
    `${repo.name} ${repo.description} ${Array.isArray(repo.topics) ? repo.topics.join(" ") : ""}`.toLowerCase();
  if (/\bled\b|lighting/.test(words))
    return { category: "Everyday life", art: "lights" };
  if (/\bgame\b|game-engine|godot|gaming/.test(words))
    return { category: "Games & worlds", art: "game" };
  if (/\b3d\b|blender|modeling/.test(words))
    return { category: "Creative tools", art: "world" };
  if (/photo|image-gallery|album/.test(words))
    return { category: "Everyday life", art: "photos" };
  if (/audio|music|sound|podcast/.test(words))
    return { category: "Music & media", art: "audio" };
  if (/media|video|movie|streaming/.test(words))
    return { category: "Music & media", art: "media" };
  if (/design|drawing|canvas|creative/.test(words))
    return { category: "Creative tools", art: "design" };
  if (/home|automation|sensor|iot/.test(words))
    return { category: "Everyday life", art: "home" };
  if (/education|learning|research|science/.test(words))
    return { category: "Learning & research", art: "notes" };
  if (/\bdata\b|\bmap\b|geographic/.test(words))
    return { category: "Data & maps", art: "world" };
  if (/community|business|crm|nonprofit/.test(words))
    return { category: "Business & community", art: "notes" };
  return { category: "Everyday life", art: "notes" };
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
): Project | null {
  if (!value || typeof value !== "object") return null;
  const r = value as Record<string, unknown>;
  if (
    typeof r.full_name !== "string" ||
    !validRepo(r.full_name) ||
    r.private !== false ||
    r.archived === true ||
    r.fork === true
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
  };
}

export function createDiscoveryService({
  fetcher = fetch,
  now = Date.now,
  token = "",
}: { fetcher?: typeof fetch; now?: () => number; token?: string } = {}) {
  const cache = new Map<string, { until: number; value: unknown }>();
  const pending = new Map<string, Promise<unknown>>();
  let blockedUntil = 0,
    minuteStart = 0,
    minuteCount = 0,
    hourStart = 0,
    hourCount = 0;
  function reserve(search: boolean) {
    const t = now();
    if (t < blockedUntil)
      throw new DiscoveryError(
        429,
        "GitHub discovery is resting briefly. Your saved projects are still available.",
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
    if ((search && minuteCount >= 8) || hourCount >= 48)
      throw new DiscoveryError(
        429,
        "The discovery allowance is resting. You can keep working with saved projects.",
        new Date(
          search && minuteCount >= 8
            ? minuteStart + 60_000
            : hourStart + 3_600_000,
        ).toISOString(),
      );
    if (search) minuteCount++;
    hourCount++;
  }
  async function request(path: string, allowMissing = false): Promise<unknown> {
    reserve(path.startsWith("/search/"));
    let response: Response;
    try {
      response = await fetcher(`https://api.github.com${path}`, {
        headers: {
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
          "User-Agent": "Open-Sauce-Discovery",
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
    if (allowMissing && response.status === 404) return null;
    if (response.status === 429 || response.status === 403) {
      const retry = Number(response.headers.get("retry-after")),
        reset = Number(response.headers.get("x-ratelimit-reset")) * 1000;
      blockedUntil =
        retry > 0
          ? now() + Math.min(retry, 3600) * 1000
          : reset > now()
            ? Math.min(reset, now() + 3_600_000)
            : now() + 60_000;
      throw new DiscoveryError(
        429,
        "GitHub has paused discovery requests. Your saved work is safe; try again after the reset.",
        new Date(blockedUntil).toISOString(),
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
  async function cached<T>(
    key: string,
    ttl: number,
    operation: () => Promise<T>,
  ): Promise<T> {
    const hit = cache.get(key);
    if (hit && hit.until > now()) return hit.value as T;
    if (pending.has(key)) return pending.get(key) as Promise<T>;
    const job = operation()
      .then((value) => {
        if (cache.size >= 60) cache.delete(cache.keys().next().value!);
        cache.set(key, { until: now() + ttl, value });
        return value;
      })
      .finally(() => pending.delete(key));
    pending.set(key, job);
    return job;
  }
  return {
    async search(
      input: string,
      category = "Everything",
      page = 1,
      license = "any",
      sort = "featured",
    ): Promise<SearchPage> {
      if (!Number.isInteger(page) || page < 1 || page > 10)
        throw new DiscoveryError(
          400,
          "Choose a discovery page between 1 and 10.",
        );
      if (!["featured", "stars", "updated"].includes(sort))
        throw new DiscoveryError(400, "Choose an available sort order.");
      const query = buildQuery(input, category, license);
      return cached(
        `search:${query.query}:${page}:${sort}`,
        300_000,
        async () => {
          const params = new URLSearchParams({
            q: query.query,
            per_page: String(pageSize),
            page: String(page),
            sort:
              sort === "updated"
                ? "updated"
                : sort === "stars" || !query.terms
                  ? "stars"
                  : "",
            order: "desc",
          });
          const data = (await request(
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
          const checkedAt = new Date(now()).toISOString();
          return {
            projects: data.items
              .map((x) => normalizeProject(x, checkedAt))
              .filter((x): x is Project => x !== null),
            total: Math.max(0, data.total_count),
            page,
            hasMore:
              page < 10 && page * pageSize < Math.min(data.total_count, 1000),
            incomplete: data.incomplete_results === true,
            query: query.terms,
            checkedAt,
          };
        },
      );
    },
    async inspect(repo: string): Promise<Project> {
      if (!validRepo(repo))
        throw new DiscoveryError(400, "Choose a valid public GitHub project.");
      return cached(`inspect:${repo.toLowerCase()}`, 3_600_000, async () => {
        const base = `/repos/${repo.split("/").map(encodeURIComponent).join("/")}`;
        const metadata = await request(base);
        const checkedAt = new Date(now()).toISOString();
        const project = normalizeProject(metadata, checkedAt);
        if (!project)
          throw new DiscoveryError(
            404,
            "That project is not an available public source project.",
          );
        const commits = (await request(`${base}/commits?per_page=1`)) as {
          sha?: string;
        }[];
        const revision = commits?.[0]?.sha;
        if (typeof revision !== "string" || !/^[a-f0-9]{40}$/i.test(revision))
          throw new DiscoveryError(
            502,
            "A source revision could not be verified.",
          );
        const license = (await request(
          `${base}/license?ref=${revision}`,
          true,
        )) as Record<string, unknown> | null;
        const readme = (await request(
          `${base}/readme?ref=${revision}`,
          true,
        )) as Record<string, unknown> | null;
        const safePath = (r: Record<string, unknown> | null) =>
          r &&
          typeof r.path === "string" &&
          r.path.length < 500 &&
          !r.path.split("/").some((p) => p === "..")
            ? r.path
            : null;
        let readmeExcerpt: string | null = null;
        if (
          readme?.encoding === "base64" &&
          typeof readme.content === "string" &&
          readme.content.length < 500_000
        ) {
          try {
            const bytes = Uint8Array.from(
              atob(readme.content.replace(/\s/g, "")),
              (c) => c.charCodeAt(0),
            );
            readmeExcerpt = new TextDecoder().decode(bytes).slice(0, 1800);
          } catch {
            /* Missing text remains explicit. */
          }
        }
        const evidence: SourceEvidence = {
          revision,
          checkedAt,
          license: licenseName(license?.license),
          licensePath: safePath(license),
          readmePath: safePath(readme),
          readmeExcerpt,
        };
        return {
          ...project,
          evidence,
          ...(readmeExcerpt && evidence.readmePath
            ? {
                thumbnail: findThumbnail(
                  typeof readme?.content === "string"
                    ? new TextDecoder().decode(
                        Uint8Array.from(
                          atob(readme.content.replace(/\s/g, "")),
                          (c) => c.charCodeAt(0),
                        ),
                      )
                    : readmeExcerpt,
                  repo,
                  revision,
                  evidence.readmePath,
                ),
              }
            : {}),
        };
      });
    },
    async thumbnail(repo: string) {
      if (!validRepo(repo))
        throw new DiscoveryError(400, "Choose a valid project.");
      return cached(`thumbnail:${repo.toLowerCase()}`, 3_600_000, async () => {
        const base = `/repos/${repo.split("/").map(encodeURIComponent).join("/")}`;
        const commits = (await request(`${base}/commits?per_page=1`)) as {
          sha?: string;
        }[];
        const revision = commits?.[0]?.sha;
        if (typeof revision !== "string" || !/^[a-f0-9]{40}$/i.test(revision))
          return null;
        const readme = (await request(
          `${base}/readme?ref=${revision}`,
          true,
        )) as Record<string, unknown> | null;
        if (
          readme?.encoding !== "base64" ||
          typeof readme.content !== "string" ||
          readme.content.length > 500_000 ||
          typeof readme.path !== "string"
        )
          return null;
        let text: string;
        try {
          text = new TextDecoder().decode(
            Uint8Array.from(atob(readme.content.replace(/\s/g, "")), (c) =>
              c.charCodeAt(0),
            ),
          );
        } catch {
          return null;
        }
        return findThumbnail(text, repo, revision, readme.path) ?? null;
      });
    },
  };
}
