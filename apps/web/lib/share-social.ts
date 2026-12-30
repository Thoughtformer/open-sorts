/**
 * Social crawlers (Twitter/X, Slack, Discord, …) often read only the first
 * `<head>`. Vinext streams `generateMetadata` into a hidden body node
 * (`__vinext_streaming_metadata_body`), so share OG/Twitter tags never reach
 * those crawlers from the React page. Serve a complete HTML document instead.
 *
 * Keep this module free of catalog imports: middleware uses it on every
 * `/share` hit.
 */

export const PUBLIC_SHARE_ORIGIN = "https://opensorts.pages.dev";
export const SHARE_CRAWLER_CARD_PATH = "/share/card";
export const SHARE_IMAGE_VISITOR_LIMIT = 30;
export const SHARE_IMAGE_CRAWLER_LIMIT = 200;

const SHARE_CARD_CRAWLER =
  /Twitterbot|facebookexternalhit|Facebot|LinkedInBot|Slackbot|Discordbot|WhatsApp|TelegramBot|redditbot|Pinterest/i;

export function isShareCardCrawler(userAgent: string | null | undefined): boolean {
  return Boolean(userAgent && SHARE_CARD_CRAWLER.test(userAgent));
}

export type ShareCrawlerRequestHints = {
  dest?: string | null;
  rsc?: string | null;
};

const SHARE_SEGMENT = /^[\w.-]+$/;

function normalizeSharePath(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}

/** GitHub/GitLab permalinks: `/share/github/owner/repo` and `/share/github/owner/repo.png`. */
export function sharePermalinkPaths(source: string): { pagePath: string; imagePath: string } | null {
  let parsed: URL;
  try {
    parsed = new URL(source);
  } catch {
    return null;
  }
  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  const provider = host === "github.com" ? "github" : host === "gitlab.com" ? "gitlab" : null;
  if (!provider) return null;
  let parts = parsed.pathname.replace(/\/+$/, "").split("/").filter(Boolean);
  if (provider === "gitlab") {
    const cut = parts.indexOf("-");
    if (cut !== -1) parts = parts.slice(0, cut);
  } else {
    if (parts.length < 2) return null;
    parts = [parts[0], parts[1].replace(/\.git$/i, "")];
  }
  if (parts.length < 2) return null;
  if (!parts.every((part) => SHARE_SEGMENT.test(part) && part !== "." && part !== "..")) return null;
  const pagePath = `/share/${provider}/${parts.join("/")}`;
  return { pagePath, imagePath: `${pagePath}.png` };
}

export function parseSharePermalink(pathname: string): { source: string; image: boolean } | null {
  const path = normalizeSharePath(pathname);
  const image = path.endsWith(".png");
  const base = image ? path.slice(0, -4) : path;
  const match = /^\/share\/(github|gitlab)\/(.+)$/.exec(base);
  if (!match) return null;
  const rest = match[2].split("/").filter(Boolean);
  if (rest.length < 2) return null;
  if (match[1] === "github" && rest.length !== 2) return null;
  if (!rest.every((part) => SHARE_SEGMENT.test(part) && part !== "." && part !== "..")) return null;
  const host = match[1] === "github" ? "github.com" : "gitlab.com";
  return { source: `https://${host}/${rest.join("/")}`, image };
}

function isSharePagePath(pathname: string): boolean {
  const path = normalizeSharePath(pathname);
  if (path === "/share") return true;
  const permalink = parseSharePermalink(path);
  return Boolean(permalink && !permalink.image);
}

/**
 * Share pages only — never `/share/image`, `/share/card`, or `.png` permalinks.
 * Path permalinks always return the crawler HTML (X often fetches like a
 * browser). Query `/share` keeps the React page for real navigations.
 */
export function shouldServeShareCrawlerCard(
  pathname: string,
  userAgent: string | null | undefined,
  hints: ShareCrawlerRequestHints = {},
): boolean {
  if (!isSharePagePath(pathname)) return false;
  if (hints.rsc === "1") return false;
  if (parseSharePermalink(pathname)) return true;
  if (isShareCardCrawler(userAgent)) return true;
  if (hints.dest === "document" || hints.dest === "empty") return false;
  return !hints.dest;
}

const SHARE_IMAGE_CACHE = "public, max-age=604800";
const SHARE_CARD_CACHE = "public, max-age=300";

function rewriteShareRequest(
  request: Request,
  url: URL,
  pathname: string,
  source?: string,
): Request {
  url.pathname = pathname;
  if (source) {
    url.search = "";
    url.searchParams.set("source", source);
  }
  return new Request(url.toString(), request);
}

/** Worker/edge: alias `.png` and send crawlers to `/share/card` before Vinext. */
export function prepareShareWorkerRequest(request: Request): {
  request: Request;
  cacheControl: string | null;
} {
  const url = new URL(request.url);
  const path = normalizeSharePath(url.pathname);
  const permalink = parseSharePermalink(path);
  if (permalink?.image) {
    return {
      request: rewriteShareRequest(request, url, "/share/image", permalink.source),
      cacheControl: SHARE_IMAGE_CACHE,
    };
  }
  if (path === "/share/image" || path === "/share/image.png") {
    if (path === "/share/image.png") {
      url.pathname = "/share/image";
      request = new Request(url.toString(), request);
    }
    return { request, cacheControl: SHARE_IMAGE_CACHE };
  }
  const hints = {
    dest: request.headers.get("sec-fetch-dest"),
    rsc: request.headers.get("rsc"),
  };
  const ua = request.headers.get("user-agent");
  if (permalink && shouldServeShareCrawlerCard(path, ua, hints)) {
    return {
      request: rewriteShareRequest(request, url, SHARE_CRAWLER_CARD_PATH, permalink.source),
      cacheControl: SHARE_CARD_CACHE,
    };
  }
  if (permalink) {
    return {
      request: rewriteShareRequest(request, url, "/share", permalink.source),
      cacheControl: null,
    };
  }
  if (shouldServeShareCrawlerCard(path, ua, hints)) {
    url.pathname = SHARE_CRAWLER_CARD_PATH;
    return {
      request: new Request(url.toString(), request),
      cacheControl: SHARE_CARD_CACHE,
    };
  }
  return { request, cacheControl: null };
}

/**
 * Vinext adds a long Vary list and the worker adds CSP/frame headers. X’s
 * image proxy often refuses to mirror those responses. Rebuild a tiny header
 * set and buffer the body so Content-Length is real.
 */
export async function withShareCacheControl(
  response: Response,
  cacheControl: string | null,
): Promise<Response> {
  if (!cacheControl || response.status === 101) return response;
  const type = response.headers.get("content-type") ?? "";
  const body = await response.arrayBuffer();
  const headers = new Headers();
  headers.set("Content-Type", type || "application/octet-stream");
  headers.set("Content-Length", String(body.byteLength));
  headers.set("Cache-Control", cacheControl);
  if (type.startsWith("image/")) {
    headers.set("X-Content-Type-Options", "nosniff");
  }
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export function shareImageRateLimitMax(userAgent: string | null | undefined): number {
  return isShareCardCrawler(userAgent) ? SHARE_IMAGE_CRAWLER_LIMIT : SHARE_IMAGE_VISITOR_LIMIT;
}

export function shareRequestOrigin(request: Request): string {
  const url = new URL(request.url);
  const host = request.headers.get("host") ?? url.host;
  const forwarded = request.headers.get("x-forwarded-proto");
  const proto =
    forwarded === "http" || forwarded === "https"
      ? forwarded
      : url.protocol === "http:"
        ? "http"
        : "https";
  if (host && /^[\w.\-]+(?::\d{1,5})?$/.test(host)) {
    return `${proto}://${host}`;
  }
  return PUBLIC_SHARE_ORIGIN;
}

export function shareCardPageUrl(origin: string, search: string, source?: string | null): string {
  if (source) {
    const permalink = sharePermalinkPaths(source);
    if (permalink) return `${origin}${permalink.pagePath}`;
  }
  return `${origin}/share${search}`;
}

export function shareCardImageUrl(origin: string, searchParams: URLSearchParams): string | undefined {
  const source = searchParams.get("source");
  if (typeof source === "string" && source) {
    const permalink = sharePermalinkPaths(source);
    if (permalink) return `${origin}${permalink.imagePath}`;
  }
  const params = new URLSearchParams();
  const cover = searchParams.get("cover");
  if (typeof source === "string" && source) params.set("source", source);
  if (typeof cover === "string" && cover) params.set("cover", cover);
  if (!params.has("source")) return undefined;
  return `${origin}/share/image.png?${params}`;
}

export function escapeShareHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export type ShareCrawlerHtmlInput = {
  title: string;
  description: string;
  pageUrl: string;
  imageUrl?: string;
};

export function buildShareCrawlerHtml(input: ShareCrawlerHtmlInput): string {
  const title = escapeShareHtml(input.title);
  const description = escapeShareHtml(input.description);
  const pageUrl = escapeShareHtml(input.pageUrl);
  const imageUrl = input.imageUrl ? escapeShareHtml(input.imageUrl) : "";
  const card = imageUrl ? "summary_large_image" : "summary";
  const imageTags = imageUrl
    ? [
        `<meta property="og:image" content="${imageUrl}" />`,
        `<meta property="og:image:width" content="1200" />`,
        `<meta property="og:image:height" content="630" />`,
        `<meta property="og:image:alt" content="${title}" />`,
        `<meta property="og:image:type" content="image/png" />`,
        `<meta property="og:image:secure_url" content="${imageUrl}" />`,
        `<meta name="twitter:image" content="${imageUrl}" />`,
        `<meta name="twitter:image:alt" content="${title}" />`,
      ].join("\n")
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title}</title>
<meta name="description" content="${description}" />
<link rel="canonical" href="${pageUrl}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="OpenSorts" />
<meta property="og:title" content="${title}" />
<meta property="og:description" content="${description}" />
<meta property="og:url" content="${pageUrl}" />
${imageTags}
<meta name="twitter:card" content="${card}" />
<meta name="twitter:title" content="${title}" />
<meta name="twitter:description" content="${description}" />
</head>
<body>
<p>OpenSorts share card</p>
<p><a href="${pageUrl}">Open this share page</a></p>
</body>
</html>
`;
}

/** True when required social tags sit in the first `<head>`, not after it. */
export function shareSocialTagsAreInDocumentHead(html: string, expectImage: boolean): boolean {
  const headMatch = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i);
  if (!headMatch) return false;
  const head = headMatch[1];
  const afterHead = html.slice(html.search(/<\/head>/i) + 7);
  const required = [
    'property="og:title"',
    'property="og:description"',
    'name="twitter:card"',
    'name="twitter:title"',
  ];
  if (expectImage) {
    required.push('property="og:image"', 'name="twitter:image"');
  }
  return required.every((token) => head.includes(token) && !afterHead.includes(token));
}
