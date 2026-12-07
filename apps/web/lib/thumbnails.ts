const rejectContextPattern =
  /\b(badge|badges|shield|shields\.io|badgen|codecov|coveralls|travis-ci|circleci|crowdin|deepwiki|weblate|codetriage|repobeats|netlify|vercel|sentry|depot|docker-logo|logo|wordmark|logotype|icon|icons|linuxicons|favicon|avatar|sponsor|sponsors|patreon|opencollective|buymeacoffee|ko-fi|liberapay|paypal|donate|iban|flattr|star-history|contrib\.rocks|contributors|tracking|pixel|analytics|header-logo|button|download-on|get-it-on|app-store|google-play|f-droid|flathub-badge|snap-store|obtainium|izzyondroid|mac_security_setting|powered-by|made-with|license-badge|ci-status|build-status|discord|reddit|bluesky|twitter|mastodon|twitch|android-chrome)\b|_icon\.png|\/workflows\/|\/actions\/workflows\/|\/badges\/|img\.shields\.io|camo\.githubusercontent\.com|avatars\.githubusercontent\.com|discord(?:app)?\.com\/api\/guilds|awesome\.re\/|(?:^|[/_-])(?:16|24|32|48|64|96|128|256)x(?:16|24|32|48|64|96|128|256)\b/i;

const strongScreenshotPattern =
  /\b(screenshot|screen-shot|screen_shot|screenshots|preview|previews|showcase|demo|dashboard|interface|workspace|editor|canvas|window|desktop|ui|gui|capture|mockup|main-view|main_view|app-view|gameplay|viewport|timeline|studio|design systems|in use)\b|\/features-new\/hero|\/ss_[a-f0-9]{10,}/i;

const brandedHeaderPattern =
  /\b(banner|header|cover|og-image|og_image|social-preview|featuregraphic|feature-graphic|whiteboard|hero)\b/i;

const mediaFolderPattern =
  /(?:^|\/)(?:\.github|screenshots?|docs?|assets?|images?|img|media|previews?|public|gallery|demo|static|design)\//i;

const rasterExtensionPattern = /\.(?:png|jpe?g|webp|gif)(?:$|\?)/i;

const animatedExtensionPattern = /\.gif(?:$|\?)/i;

const svgOrNonRasterPattern = /\.(?:svg|ico|pdf|mp4|webm|mov)(?:$|\?)/i;

const approvedScreenshotCdns = new Set([
  "raw.githubusercontent.com",
  "user-images.githubusercontent.com",
  "shared.akamai.steamstatic.com",
  "cdn.cloudflare.steamstatic.com",
]);

const disallowedOfficialHosts = new Set([
  "github.com",
  "www.github.com",
  "gitlab.com",
  "www.gitlab.com",
  "twitter.com",
  "x.com",
  "discord.gg",
  "discord.com",
  "reddit.com",
  "www.reddit.com",
  "youtube.com",
  "www.youtube.com",
  "youtu.be",
  "opencollective.com",
  "patreon.com",
  "ko-fi.com",
  "buymeacoffee.com",
  "shields.io",
  "img.shields.io",
  "localhost",
]);

function isPublicHostname(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (!host || host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) {
    return false;
  }
  // Reject IPv4 / IPv6 literals
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) || host.includes(":")) {
    return false;
  }
  return host.includes(".");
}

export function safeOfficialSiteUrl(value?: string | null): string | null {
  if (!value || value.length > 300) return null;
  try {
    const url = new URL(value.trim());
    const host = url.hostname.toLowerCase();
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port ||
      !isPublicHostname(host) ||
      disallowedOfficialHosts.has(host)
    ) {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

function normalizeGitHubImageUrl(raw: string): string {
  try {
    const url = new URL(raw);
    if (
      url.protocol === "https:" &&
      url.hostname === "github.com" &&
      !url.username &&
      !url.password &&
      !url.port
    ) {
      const segments = url.pathname.split("/").filter(Boolean);
      if (
        segments.length >= 5 &&
        !segments.some((s) => s === "." || s === "..") &&
        (segments[2] === "raw" ||
          (segments[2] === "blob" &&
            (url.searchParams.get("raw") === "true" ||
              url.searchParams.get("raw") === "1" ||
              rasterExtensionPattern.test(url.pathname))))
      ) {
        const [owner, repo, , ref, ...rest] = segments;
        return `https://raw.githubusercontent.com/${owner}/${repo}/${ref}/${rest.join("/")}`;
      }
    }
  } catch {
    /* Fall through to normal validation */
  }
  return raw;
}

export function safeThumbnailUrl(
  value: string,
  options: { allowedHost?: string } = {},
): string | null {
  try {
    const normalized = normalizeGitHubImageUrl(value);
    const url = new URL(normalized);
    const host = url.hostname.toLowerCase();
    const allowedOfficialHost = options.allowedHost?.toLowerCase();
    const matchesOfficialHost =
      Boolean(allowedOfficialHost) &&
      isPublicHostname(host) &&
      (host === allowedOfficialHost ||
        host.endsWith(`.${allowedOfficialHost}`));
    const approved =
      approvedScreenshotCdns.has(host) ||
      (host === "github.com" &&
        url.pathname.startsWith("/user-attachments/assets/")) ||
      matchesOfficialHost;
    return url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.port &&
      approved
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

export type ThumbnailKind = "screenshot" | "media" | "header";

export type ThumbnailResult = {
  url: string;
  creditUrl: string;
  creditLabel: string;
  kind: ThumbnailKind;
  animated?: boolean;
};

function parseDimensionAttr(
  tag: string,
  attr: "width" | "height",
): { px: number | null; isFullPercent: boolean } {
  const match = tag.match(
    new RegExp(`\\b${attr}=["']?(\\d+)(%|px)?["']?`, "i"),
  );
  if (!match) return { px: null, isFullPercent: false };
  const num = Number(match[1]);
  if (!Number.isFinite(num)) return { px: null, isFullPercent: false };
  if (match[2] === "%") {
    return { px: null, isFullPercent: num >= 60 };
  }
  return { px: num, isFullPercent: false };
}

function resolveRepoRelativeSrc(
  src: string,
  repoRootBase: string,
  readmeFolderBase: string,
): string | null {
  const trimmed = src.trim();
  if (!trimmed || trimmed.startsWith("data:") || trimmed.startsWith("javascript:")) {
    return null;
  }
  try {
    if (/^https?:\/\//i.test(trimmed)) {
      return new URL(trimmed).toString();
    }
    if (trimmed.startsWith("//")) {
      return new URL(`https:${trimmed}`).toString();
    }
    // Leading '/' in GitHub READMEs resolves relative to the repository root, not raw.githubusercontent.com root!
    if (trimmed.startsWith("/")) {
      return new URL(trimmed.slice(1), repoRootBase).toString();
    }
    return new URL(trimmed, readmeFolderBase).toString();
  } catch {
    return null;
  }
}

export function findThumbnail(
  markdown: string,
  repo: string,
  revision: string,
  readmePath: string,
  options: { allowedHost?: string } = {},
): ThumbnailResult | undefined {
  const candidates: {
    alt: string;
    src: string;
    width: number | null;
    height: number | null;
    fullWidth: boolean;
    index: number;
  }[] = [];

  let order = 0;

  for (const match of markdown.matchAll(
    /!\[([^\]]*)\]\(([^\s)]+)(?:\s+[^)]*)?\)/g,
  )) {
    candidates.push({
      alt: match[1] ?? "",
      src: match[2],
      width: null,
      height: null,
      fullWidth: false,
      index: order++,
    });
  }

  for (const match of markdown.matchAll(/<img\b[^>]*>/gi)) {
    const tag = match[0];
    const src = tag.match(/\bsrc=["']([^"']+)["']/i)?.[1];
    const alt = tag.match(/\balt=["']([^"']*)["']/i)?.[1] ?? "";
    if (src) {
      const w = parseDimensionAttr(tag, "width");
      const h = parseDimensionAttr(tag, "height");
      candidates.push({
        src,
        alt,
        width: w.px,
        height: h.px,
        fullWidth: w.isFullPercent,
        index: order++,
      });
    }
  }

  for (const match of markdown.matchAll(/<source\b[^>]*>/gi)) {
    const tag = match[0];
    const srcset = tag.match(/\bsrcset=["']([^"']+)["']/i)?.[1];
    const first = srcset?.split(",")[0]?.trim().split(/\s+/)[0];
    if (first) {
      candidates.push({
        src: first,
        alt: "preview",
        width: null,
        height: null,
        fullWidth: false,
        index: order++,
      });
    }
  }

  const encodedRepo = repo.split("/").map(encodeURIComponent).join("/");
  const repoRootBase = `https://raw.githubusercontent.com/${encodedRepo}/${revision}/`;
  const folder = readmePath
    .split("/")
    .slice(0, -1)
    .map(encodeURIComponent)
    .join("/");
  const readmeFolderBase = `${repoRootBase}${folder ? folder + "/" : ""}`;
  const creditUrl = `https://github.com/${repo}/blob/${revision}/${readmePath
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;

  let best: { score: number; result: ThumbnailResult; index: number } | null =
    null;

  for (const candidate of candidates) {
    const context = `${candidate.alt} ${candidate.src}`;

    if (rejectContextPattern.test(context)) continue;
    if (svgOrNonRasterPattern.test(candidate.src)) continue;
    if (
      (candidate.width !== null && candidate.width < 180) ||
      (candidate.height !== null && candidate.height < 110)
    ) {
      continue;
    }

    const resolvedRaw = resolveRepoRelativeSrc(
      candidate.src,
      repoRootBase,
      readmeFolderBase,
    );
    if (!resolvedRaw) continue;
    const resolved = safeThumbnailUrl(resolvedRaw, options);
    if (!resolved) continue;

    const isUserAttachment =
      resolved.includes("user-images.githubusercontent.com/") ||
      resolved.includes("github.com/user-attachments/assets/");
    const isRaster = rasterExtensionPattern.test(resolved) || isUserAttachment;
    if (!isRaster) continue;

    const hasScreenshotSignal = strongScreenshotPattern.test(context);
    const hasHeaderSignal = brandedHeaderPattern.test(context);
    const hasMediaFolder = mediaFolderPattern.test(candidate.src);

    if (!hasScreenshotSignal && !hasHeaderSignal && !hasMediaFolder && !isUserAttachment) {
      continue;
    }

    // Determine honest visual tier: in-use screenshot > project media > branded header
    let kind: ThumbnailKind;
    let score = 0;
    if (hasScreenshotSignal && !/\b(?:banner|og-image|header-title)\b/i.test(candidate.src)) {
      kind = "screenshot";
      score += 120;
    } else if (hasHeaderSignal) {
      kind = "header";
      score += 55;
    } else {
      kind = "media";
      score += 70;
    }

    if (hasMediaFolder) score += 20;
    if (isUserAttachment) score += 25;
    if (/\.(?:webp|png|jpe?g)(?:$|\?)/i.test(resolved)) score += 15;
    if (candidate.fullWidth || (candidate.width !== null && candidate.width >= 400)) {
      score += 20;
    }
    score -= Math.min(candidate.index, 20) * 0.5;

    const animated = animatedExtensionPattern.test(resolved);
    const labelPrefix =
      kind === "screenshot"
        ? animated ? "Animated demo" : "Screenshot"
        : kind === "header"
          ? "Project header"
          : "Project media";

    const result: ThumbnailResult = {
      url: resolved,
      creditUrl,
      creditLabel: `${labelPrefix} · ${repo}`,
      kind,
      ...(animated ? { animated: true } : {}),
    };

    if (!best || score > best.score) {
      best = { score, result, index: candidate.index };
    }
  }

  return best?.result;
}

/**
 * Extracts up to 2 safe repo-relative Markdown doc paths linked from README
 * that are likely to contain screenshots or visual showcases (e.g. docs/screenshots.md).
 */
export function findLinkedDocPaths(
  markdown: string,
  readmePath: string,
): string[] {
  const folderParts = readmePath.split("/").slice(0, -1);
  const found: string[] = [];
  const seen = new Set<string>();

  for (const match of markdown.matchAll(/\[([^\]]{1,80})\]\(([^\s)]+)\)/g)) {
    const label = match[1] ?? "";
    const href = (match[2] ?? "").split("#")[0].split("?")[0].trim();
    if (!href || /^https?:\/\//i.test(href) || !/\.(?:md|(?:metainfo|appdata)\.xml)$/i.test(href)) continue;
    if (!/screenshot|preview|showcase|gallery|demo|feature|visual|doc|metainfo|appdata/i.test(`${label} ${href}`)) {
      continue;
    }
    const baseParts = href.startsWith("/") ? [] : [...folderParts];
    const parts = [...baseParts, ...href.replace(/^\/+/, "").split("/")];
    const normalized: string[] = [];
    let invalid = false;
    for (const part of parts) {
      if (!part || part === ".") continue;
      if (part === "..") {
        if (!normalized.length) {
          invalid = true;
          break;
        }
        normalized.pop();
      } else {
        normalized.push(part);
      }
    }
    if (invalid || !normalized.length) continue;
    const relPath = normalized.join("/");
    if (
      relPath.toLowerCase() === readmePath.toLowerCase() ||
      relPath.length > 180 ||
      seen.has(relPath.toLowerCase())
    ) {
      continue;
    }
    seen.add(relPath.toLowerCase());
    found.push(relPath);
    if (found.length >= 2) break;
  }

  return found;
}

/** Read a screenshot declared in an upstream AppStream metainfo file. */
export function findAppStreamThumbnail(
  xml: string, repo: string, revision: string, path: string, allowedHost?: string,
): ThumbnailResult | undefined {
  const images = [...xml.matchAll(/<screenshot\b([^>]*)>([\s\S]*?)<\/screenshot>/gi)].slice(0, 12);
  images.sort((a, b) => Number(/type=["']default["']/i.test(b[1])) - Number(/type=["']default["']/i.test(a[1])));
  for (const shot of images) {
    for (const match of shot[2].matchAll(/<image\b([^>]*)>\s*([^<\s]+)\s*<\/image>/gi)) {
      if (/type=["']thumbnail["']/i.test(match[1])) continue;
      const url = match[2].replaceAll("&amp;", "&");
      const preview = findThumbnail(`![Application screenshot](${url})`, repo, revision, path, { allowedHost });
      if (preview?.kind === "screenshot") return preview;
    }
  }
  return undefined;
}

/**
 * Extracts a safe, attributed preview from a project's own official website HTML.
 * Prefers an explicit same-host in-use screenshot over og:image branded headers.
 */
export function findOfficialSitePreview(
  html: string,
  siteUrl: string,
  repo: string,
): ThumbnailResult | undefined {
  const safeSite = safeOfficialSiteUrl(siteUrl);
  if (!safeSite) return undefined;
  const siteOrigin = new URL(safeSite);
  const host = siteOrigin.hostname.toLowerCase();
  const shortHost = host.replace(/^www\./, "");

  // 1. Prefer explicit in-use screenshot <img> hosted on the official project domain
  let bestScreenshot: { score: number; result: ThumbnailResult } | null = null;
  for (const match of html.matchAll(/<img\b[^>]*>/gi)) {
    const tag = match[0];
    const src = tag.match(/\bsrc=["']([^"']+)["']/i)?.[1];
    const alt = tag.match(/\balt=["']([^"']*)["']/i)?.[1] ?? "";
    if (!src || svgOrNonRasterPattern.test(src)) continue;
    const context = `${alt} ${src}`;
    if (rejectContextPattern.test(context)) continue;
    if (!strongScreenshotPattern.test(context)) continue;
    const w = parseDimensionAttr(tag, "width");
    const h = parseDimensionAttr(tag, "height");
    if ((w.px !== null && w.px < 240) || (h.px !== null && h.px < 140)) continue;

    let resolved: string | null = null;
    try {
      resolved = safeThumbnailUrl(new URL(src, safeSite).toString(), {
        allowedHost: shortHost,
      });
    } catch {
      continue;
    }
    if (!resolved || !rasterExtensionPattern.test(resolved)) continue;
    const animated = animatedExtensionPattern.test(resolved);
    const score = 110 + (w.isFullPercent || (w.px !== null && w.px >= 500) ? 20 : 0);
    const result: ThumbnailResult = {
      url: resolved,
      creditUrl: safeSite,
      creditLabel: `Screenshot · ${shortHost}`,
      kind: "screenshot",
      ...(animated ? { animated: true } : {}),
    };
    if (!bestScreenshot || score > bestScreenshot.score) {
      bestScreenshot = { score, result };
    }
  }
  if (bestScreenshot) return bestScreenshot.result;

  // 2. Fall back to same-host og:image / twitter:image as a clearly labeled branded header
  const og =
    html.match(
      /<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]+content=["']([^"']+)["']/i,
    )?.[1] ??
    html.match(
      /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image|twitter:image)["']/i,
    )?.[1];
  if (og && !svgOrNonRasterPattern.test(og) && !rejectContextPattern.test(og)) {
    try {
      const resolved = safeThumbnailUrl(new URL(og, safeSite).toString(), {
        allowedHost: shortHost,
      });
      if (resolved && rasterExtensionPattern.test(resolved)) {
        const animated = animatedExtensionPattern.test(resolved);
        return {
          url: resolved,
          creditUrl: safeSite,
          creditLabel: `Project header · ${shortHost} (${repo})`,
          kind: "header",
          ...(animated ? { animated: true } : {}),
        };
      }
    } catch {
      /* ignore invalid og:image */
    }
  }

  return undefined;
}
