import { sharePermalinkPaths } from "./share-social.ts";

export type ShareRepoInput = {
  name: string;
  repo: string;
  source: string;
  description?: string;
  appOrigin?: string;
  coverUrl?: string;
};

export type ShareTargets = {
  canonicalUrl: string;
  shareUrl: string;
  shareImageUrl: string;
  shareImageFilename: string;
  isLanOrigin: boolean;
  xShareUrl: string;
  xDraftText: string;
  xLiteralCharCount: number;
  xUrl: string;
  mailtoUrl: string;
  discordCopyText: string;
  instagramCopyText: string;
  nativeSharePayload: {
    title: string;
    text: string;
    url: string;
  };
};

export const X_MAX_CHARS = 280;
export const X_SAFE_MAX_LITERAL_CHARS = 260;

/** Home Explore URL that opens this project's card. */
export function exploreProjectHref(source: string): string {
  const url = safeShareRepoUrl(source);
  if (!url) return "/";
  return `/?project=${encodeURIComponent(url)}`;
}

export function safeShareRepoUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw.trim());
    if (
      parsed.protocol !== "https:" ||
      parsed.username ||
      parsed.password ||
      parsed.port ||
      !parsed.hostname.includes(".") ||
      parsed.hostname === "localhost"
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function verifiedShareCover(source: string, raw?: string): string | null {
  if (!raw || raw.length > 2048) return null;
  const safe = safeShareRepoUrl(raw);
  if (!safe) return null;
  const project = new URL(source);
  const cover = new URL(safe);
  const repoPath = project.pathname.replace(/\/$/, "");
  const imagePath = cover.pathname.toLowerCase();
  const sameRepo =
    (project.hostname === "github.com" &&
      cover.hostname === "raw.githubusercontent.com" &&
      imagePath.startsWith(repoPath.toLowerCase() + "/")) ||
    (project.hostname === "gitlab.com" &&
      cover.hostname === "gitlab.com" &&
      imagePath.startsWith(repoPath.toLowerCase() + "/-/raw/"));
  return sameRepo &&
    !cover.search &&
    !cover.hash &&
    /\.(?:png|jpe?g|webp|gif|avif)$/i.test(imagePath)
    ? safe
    : null;
}

/**
 * Returns true when the app origin points to loopback, RFC1918/CGNAT/link-local
 * private IPs, single-label/mDNS LAN hostnames, or plain HTTP — origins that X
 * cannot fetch for preview cards and often counts literally toward the 280-char limit.
 */
export function isPrivateOrLanOrigin(origin?: string): boolean {
  if (!origin) return false;
  try {
    const parsed = new URL(origin);
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    if (!host) return true;
    if (
      host === "localhost" ||
      host.endsWith(".localhost") ||
      host.endsWith(".local") ||
      host.endsWith(".lan") ||
      host.endsWith(".internal") ||
      host.endsWith(".home.arpa") ||
      (!host.includes(".") && !host.includes(":"))
    ) {
      return true;
    }
    if (
      host === "::1" ||
      host.startsWith("fc") ||
      host.startsWith("fd") ||
      host.startsWith("fe80:")
    ) {
      return true;
    }
    const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
    if (ipv4) {
      const a = Number(ipv4[1]);
      const b = Number(ipv4[2]);
      if (
        a === 10 ||
        a === 127 ||
        a === 0 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        (a === 100 && b >= 64 && b <= 127)
      ) {
        return true;
      }
    }
    if (parsed.protocol !== "https:") return true;
    return false;
  } catch {
    return false;
  }
}

function trimTextCleanly(text: string, maxLen: number): string {
  const clean = text.trim().replace(/\s+/g, " ");
  if (maxLen <= 0) return "";
  if (clean.length <= maxLen) return clean;
  if (maxLen === 1) return "…";
  const slice = clean.slice(0, maxLen - 1);
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace >= Math.floor(maxLen * 0.55) ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[\s,.;:–—-]+$/, "")}…`;
}

function toShareImageFilename(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return slug ? `opensorts-${slug}.png` : "opensorts-project.png";
}

function buildCompactXDraft(params: {
  cleanName: string;
  shortDesc: string;
  isLanOrigin: boolean;
  xShareUrl: string;
}): { text: string; literalCharCount: number } {
  const { cleanName, shortDesc, isLanOrigin, xShareUrl } = params;
  const fullTag = "Shared from OpenSorts · Discover - Brainstorm - Export - Repeat";
  const shortTag = "Shared from OpenSorts";
  const miniTag = "OpenSorts";

  // X joins `text` + " " + `url` when both are present, and may count private/LAN URLs literally.
  const budget = Math.max(0, X_SAFE_MAX_LITERAL_CHARS - xShareUrl.length - 1);

  let text = "";
  if (budget > 0) {
    // On public HTTPS origins, include a brief description only if it fits comfortably under budget.
    if (!isLanOrigin && shortDesc) {
      const prefix = `${cleanName} — `;
      const suffix = `\n${fullTag}`;
      const descBudget = budget - prefix.length - suffix.length;
      if (descBudget >= 36) {
        const snippet = trimTextCleanly(shortDesc, Math.min(72, descBudget));
        const candidate = `${prefix}${snippet}${suffix}`;
        if (candidate.length <= budget) {
          text = candidate;
        }
      }
    }

    if (!text) {
      const fullNameAndTag = `${cleanName}\n${fullTag}`;
      if (fullNameAndTag.length <= budget) {
        text = fullNameAndTag;
      }
    }

    if (!text) {
      const nameAndShortTag = `${cleanName} · ${shortTag}`;
      if (nameAndShortTag.length <= budget) {
        text = nameAndShortTag;
      }
    }

    if (!text) {
      const nameAndMiniTag = `${cleanName} · ${miniTag}`;
      if (nameAndMiniTag.length <= budget) {
        text = nameAndMiniTag;
      }
    }

    if (!text) {
      const miniSuffix = ` · ${miniTag}`;
      if (budget >= miniSuffix.length + 10) {
        text = `${trimTextCleanly(cleanName, budget - miniSuffix.length)}${miniSuffix}`;
      } else if (budget >= 4) {
        text = trimTextCleanly(cleanName, budget);
      }
    }
  }

  const literalCharCount = text ? text.length + 1 + xShareUrl.length : xShareUrl.length;
  return { text, literalCharCount };
}

export function buildRepoShareTargets(input: ShareRepoInput): ShareTargets | null {
  const canonicalUrl = safeShareRepoUrl(input.source);
  if (!canonicalUrl) return null;
  const cleanName = input.name.trim() || input.repo.trim() || "Open-source project";
  const shortDesc = (input.description ?? "").trim().replace(/\s+/g, " ").slice(0, 140);
  const summary = shortDesc
    ? `${cleanName} — ${shortDesc}`
    : `${cleanName} (${input.repo})`;

  const isLanOrigin = isPrivateOrLanOrigin(input.appOrigin);
  const cover = verifiedShareCover(canonicalUrl, input.coverUrl);

  const permalink = sharePermalinkPaths(canonicalUrl);
  const fullParams = new URLSearchParams({ source: canonicalUrl });
  if (cover) fullParams.set("cover", cover);
  const fullPath = permalink?.pagePath ?? "/share?" + fullParams;
  const hostedShareUrl = input.appOrigin
    ? new URL(fullPath, input.appOrigin).href
    : fullPath;
  const imagePath =
    permalink && !isLanOrigin ? permalink.imagePath : "/share/image?" + fullParams;
  const shareImageUrl = input.appOrigin ? new URL(imagePath, input.appOrigin).href : imagePath;
  const shareImageFilename = toShareImageFilename(cleanName);

  const compactParams = new URLSearchParams({ source: canonicalUrl });
  const compactPath = permalink?.pagePath ?? "/share?" + compactParams;
  const compactHostedShareUrl = input.appOrigin
    ? new URL(compactPath, input.appOrigin).href
    : compactPath;

  // On LAN/local previews, share the canonical public repo URL (usable outside the LAN)
  // while keeping the local branded PNG route available separately via shareImageUrl.
  // Once publicly hosted over HTTPS, share the OpenSorts /share project link.
  const shareUrl = isLanOrigin ? canonicalUrl : hostedShareUrl;

  // For X: use canonicalUrl on LAN; on public HTTPS use hostedShareUrl (omitting optional
  // `cover` query only if needed to stay safely under 280 literal chars). Never truncate links.
  let xShareUrl = isLanOrigin
    ? canonicalUrl
    : hostedShareUrl.length <= X_SAFE_MAX_LITERAL_CHARS - 64
      ? hostedShareUrl
      : compactHostedShareUrl;

  if (
    xShareUrl.length > X_SAFE_MAX_LITERAL_CHARS - 24 &&
    canonicalUrl.length < xShareUrl.length
  ) {
    xShareUrl = canonicalUrl;
  }

  const { text: xDraftText } = buildCompactXDraft({
    cleanName,
    shortDesc,
    isLanOrigin,
    xShareUrl,
  });
  // Put the URL first on its own line. X’s composer often ignores a `url=`
  // param and fails to unfurl a link buried after a paragraph.
  const xTweetText = xDraftText ? `${xShareUrl}\n\n${xDraftText}` : xShareUrl;
  const xLiteralCharCount = xTweetText.length;
  const xQuery = new URLSearchParams();
  xQuery.set("text", xTweetText);
  const xUrl = `https://x.com/intent/tweet?${xQuery.toString()}`;

  const pitch = "Repo shared from OpenSorts\nDiscover - Brainstorm - Export - Repeat";
  const post = `${pitch}\n\n${summary}`;
  const mailSubject = `${cleanName} · OpenSorts`;
  const mailBody = `${pitch}\n\n${shareUrl}\n\n${summary}`;
  const mailtoUrl = `mailto:?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(mailBody)}`;
  const copyText = `${pitch}\n\n${shareUrl}\n\n${summary}`;

  return {
    canonicalUrl,
    shareUrl,
    shareImageUrl,
    shareImageFilename,
    isLanOrigin,
    xShareUrl,
    xDraftText,
    xLiteralCharCount,
    xUrl,
    mailtoUrl,
    discordCopyText: copyText,
    instagramCopyText: copyText,
    nativeSharePayload: {
      title: cleanName,
      text: post,
      url: shareUrl,
    },
  };
}
