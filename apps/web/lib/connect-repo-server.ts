import { readBoundedResponseText } from "./http-guards.ts";
import {
  findOfficialSitePreview,
  findThumbnail,
  safeOfficialSiteUrl,
  safeThumbnailUrl,
} from "./thumbnails.ts";

/** Errors whose message is safe to show to the person importing. */
export class ImportError extends Error {}

export type ParsedForgeRepo = {
  origin: "github" | "gitlab";
  repo: string;
  source: string;
};

export type CandidateCoverImage = {
  url: string;
  creditUrl: string;
  creditLabel: string;
  kind: "screenshot" | "media" | "header";
};

export type ImportedRepoPreview = {
  origin: "github" | "gitlab";
  repo: string;
  name: string;
  source: string;
  homepage?: string;
  description: string;
  license: string | null;
  defaultBranch: string;
  forgeVisibility: "public" | "private";
  candidateImages: CandidateCoverImage[];
  note?: string;
};

/**
 * Parses and validates a GitHub or GitLab repository URL or owner/repo slug.
 * Rejects credentials, non-HTTPS protocols, path traversal, and unsupported hosts.
 */
export function parseForgeRepoInput(
  input: string,
  defaultOrigin: "github" | "gitlab" = "github",
): ParsedForgeRepo | null {
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > 300) return null;

  let origin: "github" | "gitlab" = defaultOrigin;
  let slug = trimmed;

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed);
      if (url.protocol !== "https:" || url.username || url.password || url.port) {
        return null;
      }
      const host = url.hostname.toLowerCase().replace(/^www\./, "");
      if (host === "github.com") origin = "github";
      else if (host === "gitlab.com") origin = "gitlab";
      else return null;
      slug = url.pathname.replace(/^\/+|\/+$/g, "");
    } catch {
      return null;
    }
  } else {
    slug = slug.replace(/^\/+|\/+$/g, "");
  }

  slug = slug.replace(/\.git$/i, "");
  const segments = slug.split("/").filter(Boolean);
  if (segments.some((s) => s === "." || s === "..")) return null;

  if (origin === "github") {
    if (segments.length < 2) return null;
    const repo = `${segments[0]}/${segments[1]}`;
    if (!/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,99}\/[a-zA-Z0-9_.-]{1,100}$/.test(repo)) {
      return null;
    }
    return { origin, repo, source: `https://github.com/${repo}` };
  }

  // GitLab supports nested groups (e.g. group/subgroup/project)
  if (segments.length < 2 || segments.length > 8) return null;
  const cleanSegments = segments.filter((s, idx) => !(idx >= 2 && s === "-"));
  const dashIdx = segments.indexOf("-");
  const repoSegments = dashIdx >= 2 ? segments.slice(0, dashIdx) : cleanSegments;
  const repo = repoSegments.join("/");
  if (
    !/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,99}(?:\/[a-zA-Z0-9_.-]{1,100}){1,7}$/.test(
      repo,
    )
  ) {
    return null;
  }
  return { origin, repo, source: `https://gitlab.com/${repo}` };
}

/**
 * Fetches a repo owner's homepage for preview discovery. The URL is chosen by
 * the repository owner, so every hop is re-validated (https, public hostname),
 * redirects are capped, and the body is read as a bounded stream.
 */
async function fetchOfficialSiteHtml(
  homepage: string,
  fetcher: typeof fetch,
): Promise<string | null> {
  let current = safeOfficialSiteUrl(homepage);
  for (let hop = 0; current && hop < 4; hop++) {
    const response = await fetcher(current, {
      headers: { "User-Agent": "OpenSorts-Connect/1.0", Accept: "text/html" },
      redirect: "manual",
      signal: AbortSignal.timeout(5000),
    });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      await response.body?.cancel().catch(() => undefined);
      if (!location) return null;
      try {
        current = safeOfficialSiteUrl(new URL(location, current).toString());
      } catch {
        return null;
      }
      continue;
    }
    if (!response.ok) {
      await response.body?.cancel().catch(() => undefined);
      return null;
    }
    const type = response.headers.get("content-type") ?? "";
    if (!/^text\/html|^application\/xhtml/i.test(type)) {
      await response.body?.cancel().catch(() => undefined);
      return null;
    }
    return readBoundedResponseText(response, 40_000);
  }
  return null;
}

function extractAdditionalReadmeImages(
  markdown: string,
  repo: string,
  branch: string,
  readmePath: string,
  homepage?: string,
): CandidateCoverImage[] {
  const results: CandidateCoverImage[] = [];
  const seen = new Set<string>();
  const primary = findThumbnail(markdown, repo, branch, readmePath, {
    allowedHost: homepage
      ? (() => {
          try {
            return new URL(homepage).hostname.toLowerCase().replace(/^www\./, "");
          } catch {
            return undefined;
          }
        })()
      : undefined,
  });
  if (primary) {
    seen.add(primary.url);
    results.push({
      url: primary.url,
      creditUrl: primary.creditUrl,
      creditLabel: primary.creditLabel,
      kind: primary.kind,
    });
  }

  // Extract up to 5 additional safe raster images from README (skipping badges/icons)
  const reject =
    /\b(badge|shield|shields\.io|codecov|coveralls|logo|icon|favicon|avatar|sponsor|donate|star-history|contrib\.rocks|workflows)\b/i;
  const repoRoot = `https://raw.githubusercontent.com/${repo}/${encodeURIComponent(branch)}/`;
  const rawMatches = [
    ...markdown.matchAll(/!\[([^\]]*)\]\(([^\s)]+)\)/g),
    ...markdown.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi),
  ];
  for (const m of rawMatches) {
    if (results.length >= 6) break;
    const alt = m[2] ? m[1] : "";
    const rawSrc = m[2] ?? m[1];
    if (!rawSrc || reject.test(`${alt} ${rawSrc}`)) continue;
    let resolved: string | null = null;
    try {
      if (/^https?:\/\//i.test(rawSrc)) resolved = new URL(rawSrc).toString();
      else if (rawSrc.startsWith("/")) resolved = new URL(rawSrc.slice(1), repoRoot).toString();
      else resolved = new URL(rawSrc, repoRoot).toString();
    } catch {
      resolved = null;
    }
    if (!resolved) continue;
    const safe = safeThumbnailUrl(resolved, {
      allowedHost: homepage
        ? (() => {
            try {
              return new URL(homepage).hostname.toLowerCase().replace(/^www\./, "");
            } catch {
              return undefined;
            }
          })()
        : undefined,
    });
    if (!safe || seen.has(safe)) continue;
    if (!/\.(?:png|jpe?g|webp|gif)(?:$|\?)/i.test(safe) && !safe.includes("/user-attachments/assets/")) {
      continue;
    }
    seen.add(safe);
    results.push({
      url: safe,
      creditUrl: `https://github.com/${repo}/blob/${encodeURIComponent(branch)}/${readmePath}`,
      creditLabel: `Project media · ${repo}`,
      kind: /\b(screenshot|preview|demo|ui|workspace|editor|capture)\b/i.test(`${alt} ${safe}`)
        ? "screenshot"
        : "media",
    });
  }
  return results;
}

/**
 * Fetches read-only repository metadata and candidate cover images.
 * If a user supplies a read-only privateToken for a private repo, it is sent
 * ONLY to the matching upstream forge API for this single request and never stored.
 */
export async function importForgeRepository(
  input: string,
  options: {
    defaultOrigin?: "github" | "gitlab";
    privateToken?: string;
    fetcher?: typeof fetch;
  } = {},
): Promise<ImportedRepoPreview> {
  const parsed = parseForgeRepoInput(input, options.defaultOrigin);
  if (!parsed) {
    throw new ImportError(
      "Enter a valid GitHub or GitLab repository URL (for example https://github.com/owner/repo).",
    );
  }
  const fetcher = options.fetcher ?? fetch;
  const token = options.privateToken?.trim() || "";

  if (parsed.origin === "github") {
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "User-Agent": "OpenSorts-Connect/1.0",
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const metaResp = await fetcher(
      `https://api.github.com/repos/${parsed.repo}`,
      { headers, redirect: "manual", signal: AbortSignal.timeout(8000) },
    );
    if (metaResp.status >= 300 && metaResp.status < 400) {
      throw new ImportError(
        "GitHub redirected this repository lookup. Enter the repository's current canonical owner/repo URL directly.",
      );
    }
    if (metaResp.status === 401 || metaResp.status === 403) {
      throw new ImportError(
        token
          ? "GitHub declined the read-only token for this repository. Confirm Metadata: Read-only access for this repo."
          : "GitHub requires authorization or rate-limited this lookup. For a private repo, authorize read-only access first.",
      );
    }
    if (metaResp.status === 404) {
      throw new ImportError(
        token
          ? "Repository not found or not granted to this read-only token."
          : "Repository not found publicly. If this is a private repository, use authorized read-only private import.",
      );
    }
    if (!metaResp.ok) {
      throw new ImportError(`GitHub returned HTTP ${metaResp.status}.`);
    }
    const data = (await metaResp.json()) as {
      name?: string;
      full_name?: string;
      private?: boolean;
      description?: string | null;
      homepage?: string | null;
      default_branch?: string;
      license?: { spdx_id?: string | null } | null;
    };
    const canonicalRepo = data.full_name || parsed.repo;
    const isPrivate = data.private === true;
    const defaultBranch = data.default_branch || "main";
    const homepage = safeOfficialSiteUrl(data.homepage) ?? undefined;
    const spdx =
      data.license?.spdx_id && data.license.spdx_id !== "NOASSERTION"
        ? data.license.spdx_id
        : null;

    const candidateImages: CandidateCoverImage[] = [];

    // For PUBLIC repos only, scan README and official homepage for candidate covers.
    // For PRIVATE repos, NEVER fetch or leak private raw image URLs into public/shared metadata;
    // owners can explicitly upload a browser-local image or supply a chosen public cover URL.
    if (!isPrivate) {
      try {
        const readmeResp = await fetcher(
          `https://raw.githubusercontent.com/${canonicalRepo}/${encodeURIComponent(defaultBranch)}/README.md`,
          { signal: AbortSignal.timeout(5000) },
        );
        if (readmeResp.ok) {
          const md = (await readBoundedResponseText(readmeResp, 60_000)) ?? "";
          candidateImages.push(
            ...extractAdditionalReadmeImages(
              md.slice(0, 60_000),
              canonicalRepo,
              defaultBranch,
              "README.md",
              homepage,
            ),
          );
        }
      } catch {
        /* README preview optional */
      }
      if (!candidateImages.length && homepage) {
        try {
          const html = await fetchOfficialSiteHtml(homepage, fetcher);
          if (html) {
            const sitePreview = findOfficialSitePreview(html, homepage, canonicalRepo);
            if (sitePreview) {
              candidateImages.push({
                url: sitePreview.url,
                creditUrl: sitePreview.creditUrl,
                creditLabel: sitePreview.creditLabel,
                kind: sitePreview.kind,
              });
            }
          }
        } catch {
          /* Official site preview optional */
        }
      }
    }

    return {
      origin: "github",
      repo: canonicalRepo,
      name: data.name || canonicalRepo.split("/").at(-1)!,
      source: `https://github.com/${canonicalRepo}`,
      ...(homepage ? { homepage } : {}),
      description:
        (data.description ?? "").trim() ||
        "Connected GitHub repository — add your own description below.",
      license: spdx,
      defaultBranch,
      forgeVisibility: isPrivate ? "private" : "public",
      candidateImages,
      ...(isPrivate
        ? {
            note: "Imported using read-only metadata access. Token was discarded immediately; private repo files and images were not exposed. Upload a local cover or enter an explicit cover URL if desired.",
          }
        : {}),
    };
  }

  // GitLab API v4 read-only metadata lookup
  const headers: Record<string, string> = {
    "User-Agent": "OpenSorts-Connect/1.0",
  };
  if (token) {
    headers["PRIVATE-TOKEN"] = token;
  }
  const encodedPath = encodeURIComponent(parsed.repo);
  const glResp = await fetcher(
    `https://gitlab.com/api/v4/projects/${encodedPath}`,
    { headers, redirect: "manual", signal: AbortSignal.timeout(8000) },
  );
  if (glResp.status >= 300 && glResp.status < 400) {
    throw new ImportError(
      "GitLab redirected this project lookup. Enter the project's current canonical URL directly.",
    );
  }
  if (glResp.status === 401 || glResp.status === 403) {
    throw new ImportError(
      token
        ? "GitLab declined the read-only token for this project."
        : "GitLab requires read-only authorization for this project.",
    );
  }
  if (glResp.status === 404) {
    throw new ImportError(
      token
        ? "GitLab project not found or inaccessible to this read-only token."
        : "GitLab project not found publicly. If it is private, authorize read-only private import.",
    );
  }
  if (!glResp.ok) {
    throw new ImportError(`GitLab returned HTTP ${glResp.status}.`);
  }
  const glData = (await glResp.json()) as {
    name?: string;
    path_with_namespace?: string;
    description?: string | null;
    visibility?: string;
    default_branch?: string;
    web_url?: string;
    avatar_url?: string | null;
  };
  const canonicalRepo = glData.path_with_namespace || parsed.repo;
  const isPrivate = glData.visibility !== "public";

  return {
    origin: "gitlab",
    repo: canonicalRepo,
    name: glData.name || canonicalRepo.split("/").at(-1)!,
    source: `https://gitlab.com/${canonicalRepo}`,
    description:
      (glData.description ?? "").trim() ||
      "Connected GitLab project — add your own description below.",
    license: null,
    defaultBranch: glData.default_branch || "main",
    forgeVisibility: isPrivate ? "private" : "public",
    candidateImages: [],
    ...(isPrivate
      ? {
          note: "Imported using read-only metadata access. Token was discarded immediately; private project files were not exposed.",
        }
      : {}),
  };
}
