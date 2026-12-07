import type {
  DiscoveryProvenance,
  Project,
  SuppressionReasonCode,
} from "./catalog.ts";
import { inferTaxonomy } from "./taxonomy.ts";
import { normalizeRepoSlug } from "./discovery-quality.ts";

export type ExternalDirectoryCategory =
  | "reddit-megathreads"
  | "awesome-lists"
  | "community-feeds"
  | "trending-directories";

export type ExternalDiscoveryDirectory = {
  id: string;
  name: string;
  url: string;
  category: ExternalDirectoryCategory;
  accessMode: "link-out-only" | "link-out-plus-user-url" | "official-api-candidate";
  summary: string;
  policyNote: string;
};

/**
 * Primary-source-audited external discovery link-out references (verified 2026-11-29).
 * OpenSorts does NOT scrape these sites or copy third-party editorial prose.
 */
export const externalDiscoveryDirectories: readonly ExternalDiscoveryDirectory[] = [
  {
    id: "reddit-r-opensource-megathreads",
    name: "Reddit r/opensource (Self-Promotion & Megathreads)",
    url: "https://www.reddit.com/r/opensource/search/?q=megathread+OR+showcase&restrict_sr=1&sort=new",
    category: "reddit-megathreads",
    accessMode: "link-out-only",
    summary: "Browse community-shared open-source releases directly on Reddit, then paste any GitHub/GitLab repo links below.",
    policyNote: "Link-out only: Reddit robots.txt disallows crawling (Disallow: /), unauthenticated .json returns 403, and Data API requires Responsible Builder approval & non-commercial/deletion compliance.",
  },
  {
    id: "reddit-r-selfhosted-megathreads",
    name: "Reddit r/selfhosted (Self-Hosted Megathreads)",
    url: "https://www.reddit.com/r/selfhosted/search/?q=megathread+OR+selfhosted+saturday&restrict_sr=1&sort=new",
    category: "reddit-megathreads",
    accessMode: "link-out-only",
    summary: "Explore self-hosted app threads directly on Reddit and paste repository links into OpenSorts to inspect upstream licenses.",
    policyNote: "Link-out only: zero Reddit posts or comments are scraped or stored.",
  },
  {
    id: "github-sindresorhus-awesome",
    name: "GitHub Awesome (sindresorhus/awesome)",
    url: "https://github.com/sindresorhus/awesome",
    category: "awesome-lists",
    accessMode: "link-out-plus-user-url",
    summary: "Root index of community-curated Awesome lists across software, creative tools, and self-hosting.",
    policyNote: "Root index is CC0-1.0, but linked child lists vary (CC0, MIT, CC-BY, CC-BY-SA, or unlicensed). OpenSorts extracts canonical repo links only—never list prose.",
  },
  {
    id: "github-awesome-selfhosted",
    name: "awesome-selfhosted (GitHub)",
    url: "https://github.com/awesome-selfhosted/awesome-selfhosted",
    category: "awesome-lists",
    accessMode: "link-out-plus-user-url",
    summary: "Community index of self-hostable network services and web applications.",
    policyNote: "Collection licensed CC-BY-SA-3.0; OpenSorts never copies ShareAlike descriptions—only canonical repository links with attribution.",
  },
  {
    id: "show-hn",
    name: "Show HN (Hacker News)",
    url: "https://news.ycombinator.com/show",
    category: "community-feeds",
    accessMode: "official-api-candidate",
    summary: "Builders sharing working projects directly with the Hacker News community.",
    policyNote: "Official Firebase HN API & Algolia HN search exist at $0, but YC/HN submissions are not CC0; open directly or paste GitHub/GitLab links.",
  },
  {
    id: "github-trending-explore",
    name: "GitHub Trending & Explore",
    url: "https://github.com/trending",
    category: "trending-directories",
    accessMode: "link-out-only",
    summary: "GitHub’s official web showcase for daily/weekly trending repositories and topics.",
    policyNote: "Link-out only: no official REST/GraphQL Trending endpoint; OpenSorts uses the official GitHub Search API instead of HTML scraping.",
  },
  {
    id: "repopicks-radar",
    name: "RepoPicks Radar",
    url: "https://repopicks.com/",
    category: "trending-directories",
    accessMode: "link-out-only",
    summary: "Daily GitHub radar with plain-language A–E install ease grades and paid-app swap guides.",
    policyNote: "Link-out only: proprietary AI-reviewed card text and no public reuse API.",
  },
  {
    id: "opensourcesoftware-ai",
    name: "OpenSourceSoftware.ai",
    url: "https://opensourcesoftware.ai/",
    category: "trending-directories",
    accessMode: "link-out-only",
    summary: "Hand-approved directory ranked by 7-day vs 30-day GitHub star growth pace.",
    policyNote: "Link-out only: robots.txt disallows /api/ and directory has no open reuse license.",
  },
  {
    id: "findarepo",
    name: "findarepo",
    url: "https://findarepo.com/",
    category: "trending-directories",
    accessMode: "link-out-only",
    summary: "Daily measured GitHub star-velocity rankings with a published scoring formula.",
    policyNote: "Link-out only: robots.txt disallows /api/ and no open reuse license.",
  },
  {
    id: "osstoday",
    name: "OSS Today",
    url: "https://osstoday.dev/",
    category: "trending-directories",
    accessMode: "link-out-only",
    summary: "Rising GitHub repositories by language/framework with a public RSS feed.",
    policyNote: "Link-out only: robots.txt disallows /api/ and no open database license.",
  },
  {
    id: "opensourceprojects-dev",
    name: "opensourceprojects.dev",
    url: "https://www.opensourceprojects.dev/",
    category: "trending-directories",
    accessMode: "link-out-only",
    summary: "Curated GitHub project broadsheet with RSS/Atom feeds.",
    policyNote: "Link-out only: copyrighted feed (© 2026) and robots.txt disallows /api/.",
  },
  {
    id: "fossy-dev",
    name: "FOSSY Directory",
    url: "https://fossy.dev/",
    category: "trending-directories",
    accessMode: "link-out-only",
    summary: "Curated FOSS directory and editor’s picks ranked by GitHub signals.",
    policyNote: "Link-out only: Terms of Service explicitly prohibit copying, scraping, or redistributing the curated database.",
  },
  {
    id: "libhunt",
    name: "LibHunt",
    url: "https://www.libhunt.com/",
    category: "trending-directories",
    accessMode: "link-out-only",
    summary: "Tracks open-source alternatives by Reddit, Hacker News, and Dev.to mentions.",
    policyNote: "Link-out only: lists are CC BY-SA 4.0 (ShareAlike) and site HTML/design is copyrighted with no free bulk API.",
  },
  {
    id: "gitdiscover",
    name: "GitDiscover",
    url: "https://gitdiscover.org/",
    category: "trending-directories",
    accessMode: "link-out-only",
    summary: "Daily GitHub repository rankings, health metrics, and developer discovery.",
    policyNote: "Link-out only: public API exists, but Terms prohibit bulk scraping and AI summaries/site content are proprietary.",
  },
];

export type CollectionLicenseKind =
  | "CC0-1.0"
  | "MIT"
  | "Apache-2.0"
  | "CC-BY-4.0"
  | "CC-BY-3.0"
  | "CC-BY-SA-4.0"
  | "CC-BY-SA-3.0"
  | "Unknown / Custom"
  | "Unlicensed / All Rights Reserved";

export type CollectionLicenseInfo = {
  spdx: CollectionLicenseKind;
  allowsProseReuse: boolean;
  shareAlike: boolean;
  note: string;
};

/**
 * Classifies a collection/list repository's root LICENSE text honestly.
 * Reminder: a collection license NEVER covers upstream repository code or media rights.
 */
export function classifyCollectionLicense(
  licenseText: string | null | undefined,
): CollectionLicenseInfo {
  const raw = (licenseText ?? "").trim();
  if (!raw) {
    return {
      spdx: "Unlicensed / All Rights Reserved",
      allowsProseReuse: false,
      shareAlike: false,
      note: "No root LICENSE file found. Default copyright applies—extract canonical repository links only and never copy list descriptions.",
    };
  }
  const lower = raw.toLowerCase();
  if (lower.includes("cc0 1.0") || lower.includes("creative commons zero")) {
    return {
      spdx: "CC0-1.0",
      allowsProseReuse: true,
      shareAlike: false,
      note: "Collection list is dedicated under CC0-1.0. Upstream repository code licenses and media rights remain separate and must be inspected per repo.",
    };
  }
  if (
    lower.includes("attribution-sharealike 4.0") ||
    lower.includes("cc-by-sa-4.0") ||
    lower.includes("cc by-sa 4.0")
  ) {
    return {
      spdx: "CC-BY-SA-4.0",
      allowsProseReuse: false,
      shareAlike: true,
      note: "Collection list is CC-BY-SA-4.0 (ShareAlike). OpenSorts extracts canonical repository links with attribution only and discards list prose to respect ShareAlike boundaries.",
    };
  }
  if (
    lower.includes("attribution-sharealike 3.0") ||
    lower.includes("cc-by-sa-3.0") ||
    lower.includes("cc by-sa 3.0")
  ) {
    return {
      spdx: "CC-BY-SA-3.0",
      allowsProseReuse: false,
      shareAlike: true,
      note: "Collection list is CC-BY-SA-3.0 (ShareAlike). OpenSorts extracts canonical repository links with attribution only and discards list prose to respect ShareAlike boundaries.",
    };
  }
  if (
    lower.includes("attribution 4.0") ||
    lower.includes("cc-by-4.0") ||
    lower.includes("cc by 4.0")
  ) {
    return {
      spdx: "CC-BY-4.0",
      allowsProseReuse: true,
      shareAlike: false,
      note: "Collection list is CC-BY-4.0 (attribution required). OpenSorts retains list attribution and inspects upstream repository licenses separately.",
    };
  }
  if (
    lower.includes("attribution 3.0") ||
    lower.includes("cc-by-3.0") ||
    lower.includes("cc by 3.0")
  ) {
    return {
      spdx: "CC-BY-3.0",
      allowsProseReuse: true,
      shareAlike: false,
      note: "Collection list is CC-BY-3.0 (attribution required). OpenSorts retains list attribution and inspects upstream repository licenses separately.",
    };
  }
  if (
    lower.includes("mit license") ||
    lower.includes("permission is hereby granted, free of charge")
  ) {
    return {
      spdx: "MIT",
      allowsProseReuse: true,
      shareAlike: false,
      note: "Collection repository is MIT-licensed (attribution required). Upstream repository code licenses remain separate.",
    };
  }
  if (lower.includes("apache license") && lower.includes("version 2.0")) {
    return {
      spdx: "Apache-2.0",
      allowsProseReuse: true,
      shareAlike: false,
      note: "Collection repository is Apache-2.0 licensed. Upstream repository code licenses remain separate.",
    };
  }
  return {
    spdx: "Unknown / Custom",
    allowsProseReuse: false,
    shareAlike: false,
    note: "Collection license could not be matched to a standard SPDX list grant. OpenSorts extracts canonical repository links only and discards list prose.",
  };
}

export type ExtractedRepoLead = {
  id: string;
  origin: "github" | "gitlab";
  repo: string;
  name: string;
  source: string;
};

export type RepoLeadExtractionResult = {
  leads: ExtractedRepoLead[];
  dedupedCount: number;
  suppressedCount: number;
  suppressedReasons: Partial<Record<SuppressionReasonCode, number>>;
};

const nonRepoGitHubOwners = new Set([
  "topics",
  "trending",
  "explore",
  "marketplace",
  "features",
  "pricing",
  "enterprise",
  "sponsors",
  "orgs",
  "organizations",
  "settings",
  "notifications",
  "login",
  "signup",
  "about",
  "site",
  "search",
  "collections",
  "events",
  "security",
  "apps",
  "user-attachments",
]);

const nonRepoGitLabOwners = new Set([
  "explore",
  "help",
  "users",
  "groups",
  "projects",
  "dashboard",
  "search",
  "about",
  "pricing",
  "topics",
]);

const repoUrlPattern =
  /https?:\/\/(?:www\.)?(github\.com|gitlab\.com)\/([a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+(?:\/[a-zA-Z0-9_.-]+)?)(?:[/?#][^\s)\]"'<>]*)?/gi;

/**
 * Extracts ONLY canonical public GitHub/GitLab repository links from user-supplied
 * text (e.g., pasted from a Reddit megathread or GitHub Awesome list).
 * Discards all surrounding prose, deduplicates canonically, and suppresses low-signal
 * profile/awesome meta-list links with explicit reason codes.
 */
export function extractCanonicalRepoLeads(
  rawText: string,
  options: {
    excludeRepo?: string;
    includeAwesomeLists?: boolean;
    maxLeads?: number;
  } = {},
): RepoLeadExtractionResult {
  const maxLeads = Math.max(1, Math.min(200, options.maxLeads ?? 60));
  const excludeSlug = options.excludeRepo
    ? normalizeRepoSlug(options.excludeRepo)
    : "";
  const seen = new Set<string>();
  const leads: ExtractedRepoLead[] = [];
  let dedupedCount = 0;
  let suppressedCount = 0;
  const suppressedReasons: Partial<Record<SuppressionReasonCode, number>> = {};

  const record = (reason: SuppressionReasonCode) => {
    suppressedCount++;
    suppressedReasons[reason] = (suppressedReasons[reason] ?? 0) + 1;
  };

  for (const match of rawText.slice(0, 262_144).matchAll(repoUrlPattern)) {
    const host = match[1].toLowerCase();
    const rawPath = match[2].replace(/[.,;:!?]+$/, "");
    const origin: "github" | "gitlab" = host === "gitlab.com" ? "gitlab" : "github";
    const segments = rawPath.split("/").filter(Boolean);
    if (segments.length < 2) continue;

    // For GitHub, always take owner/repo (2 segments). For GitLab, allow group/project or group/sub/project.
    const repoParts =
      origin === "github"
        ? segments.slice(0, 2)
        : segments.filter(
            (seg) =>
              seg !== "-" &&
              seg !== "issues" &&
              seg !== "merge_requests" &&
              seg !== "blob" &&
              seg !== "tree",
          );
    if (repoParts.length < 2) continue;
    const owner = repoParts[0].toLowerCase();
    const repoName = repoParts.at(-1)!.replace(/\.git$/i, "");
    if (
      !repoName ||
      repoName === "." ||
      repoName === ".." ||
      (origin === "github" && nonRepoGitHubOwners.has(owner)) ||
      (origin === "gitlab" && nonRepoGitLabOwners.has(owner))
    ) {
      continue;
    }

    const repo =
      origin === "github"
        ? `${repoParts[0]}/${repoName}`
        : `${repoParts.slice(0, -1).join("/")}/${repoName}`;
    const slug = normalizeRepoSlug(repo);
    if (!slug || slug === excludeSlug) continue;

    const key = `${origin}:${slug}`;
    if (seen.has(key)) {
      dedupedCount++;
      continue;
    }
    seen.add(key);

    if (repoName.toLowerCase() === ".github") {
      record("org_profile_repo");
      continue;
    }
    if (!options.includeAwesomeLists && /^awesome[-_.]/i.test(repoName)) {
      record("awesome_or_link_list");
      continue;
    }
    if (/-mirror$/i.test(repoName)) {
      record("mirror_or_fork_noise");
      continue;
    }

    leads.push({
      id: key,
      origin,
      repo,
      name: repoName,
      source:
        origin === "gitlab"
          ? `https://gitlab.com/${repo}`
          : `https://github.com/${repo}`,
    });
    if (leads.length >= maxLeads) break;
  }

  return { leads, dedupedCount, suppressedCount, suppressedReasons };
}

/**
 * Parses a user-supplied GitHub Awesome list URL or `owner/repo` slug.
 */
export function parseGitHubAwesomeListRepo(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > 300) return null;
  const fromUrl = trimmed.match(
    /^https?:\/\/(?:www\.)?github\.com\/([a-zA-Z0-9][a-zA-Z0-9_.-]{0,99}\/[a-zA-Z0-9_.-]{1,100})(?:\/.*)?$/i,
  );
  const candidate = (fromUrl ? fromUrl[1] : trimmed).replace(/\.git$/i, "");
  if (
    !/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,99}\/[a-zA-Z0-9_.-]{1,100}$/.test(candidate)
  ) {
    return null;
  }
  const parts = candidate.split("/");
  if (
    parts.some((p) => p === "." || p === "..") ||
    nonRepoGitHubOwners.has(parts[0].toLowerCase())
  ) {
    return null;
  }
  return candidate;
}

export type AwesomeListFetchResult =
  | {
      ok: true;
      listRepo: string;
      listUrl: string;
      branch: string;
      collectionLicense: CollectionLicenseInfo;
      extraction: RepoLeadExtractionResult;
    }
  | {
      ok: false;
      error: string;
    };

async function fetchBoundedRaw(
  url: string,
  fetcher: typeof fetch,
  maxBytes = 262_144,
): Promise<string | null> {
  try {
    const res = await fetcher(url, {
      headers: { Accept: "text/plain" },
      signal: AbortSignal.timeout(8_000),
      redirect: "manual",
    });
    if (!res.ok) return null;
    const contentLen = Number(res.headers.get("content-length") ?? "0");
    if (contentLen > maxBytes) return null;
    const text = await res.text();
    return text.length > maxBytes * 2 ? text.slice(0, maxBytes) : text;
  } catch {
    return null;
  }
}

/**
 * Fetches a user-supplied public GitHub Awesome list via raw.githubusercontent.com
 * (0 GitHub REST core quota), inspects its root LICENSE file, and extracts ONLY
 * canonical public repository links (never returning or storing list prose).
 */
export async function fetchUserSuppliedAwesomeList(
  repoOrUrl: string,
  fetcher: typeof fetch = fetch,
): Promise<AwesomeListFetchResult> {
  const listRepo = parseGitHubAwesomeListRepo(repoOrUrl);
  if (!listRepo) {
    return {
      ok: false,
      error:
        "Enter a public GitHub Awesome list URL (e.g. https://github.com/sindresorhus/awesome) or owner/repo.",
    };
  }

  const encodedRepo = listRepo.split("/").map(encodeURIComponent).join("/");
  let branch = "main";
  let readmeText: string | null = null;

  for (const candidateBranch of ["main", "master"]) {
    for (const readmeName of ["README.md", "readme.md"]) {
      const text = await fetchBoundedRaw(
        `https://raw.githubusercontent.com/${encodedRepo}/${candidateBranch}/${readmeName}`,
        fetcher,
      );
      if (text) {
        branch = candidateBranch;
        readmeText = text;
        break;
      }
    }
    if (readmeText) break;
  }

  if (!readmeText) {
    return {
      ok: false,
      error: `Could not read README.md for ${listRepo} on main or master. Verify the repository is public.`,
    };
  }

  let licenseText: string | null = null;
  for (const licName of ["LICENSE", "license", "LICENSE.md", "LICENSE.txt"]) {
    const text = await fetchBoundedRaw(
      `https://raw.githubusercontent.com/${encodedRepo}/${branch}/${licName}`,
      fetcher,
      65_536,
    );
    if (text) {
      licenseText = text;
      break;
    }
  }

  const collectionLicense = classifyCollectionLicense(licenseText);
  const extraction = extractCanonicalRepoLeads(readmeText, {
    excludeRepo: listRepo,
    includeAwesomeLists: false,
    maxLeads: 60,
  });

  return {
    ok: true,
    listRepo,
    listUrl: `https://github.com/${listRepo}`,
    branch,
    collectionLicense,
    extraction,
  };
}

/**
 * Converts an extracted canonical repo lead into an honestly labeled,
 * uninspected Project stub ready for OpenSorts inspection or board addition.
 */
export function leadToInspectableProject(
  lead: ExtractedRepoLead,
  sourceMeta: { label: string; url: string; licenseNote: string },
): Project {
  const inferred = inferTaxonomy(lead.name, "", []);
  const provenance: DiscoveryProvenance = {
    source: "user-supplied-list",
    label: sourceMeta.label,
    url: sourceMeta.url,
    method: "User-supplied link extraction (canonical repo links only; zero copied prose)",
    licenseNote: sourceMeta.licenseNote,
  };
  return {
    id: lead.id,
    name: lead.name,
    title: lead.name.replace(/[-_]+/g, " "),
    repo: lead.repo,
    source: lead.source,
    origin: lead.origin,
    description:
      "User-supplied repository lead. Inspect source or open upstream repository to review documentation and license.",
    ...inferred,
    keywords: [],
    possibilities: [
      "Inspect the repository’s pinned LICENSE and README in OpenSorts.",
      "Add to your Source Board to compare with other projects.",
    ],
    requirements:
      "Not inspected yet. Public visibility does not grant reuse rights.",
    license: null,
    discoveryProvenance: [provenance],
  };
}
