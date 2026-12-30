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

/**
 * Exact `/share` only — never `/share/image` or `/share/card`.
 * Known bots always get the crawler HTML. Browser navigations send
 * Sec-Fetch-Dest: document and keep the React page. Unfurlers (X composer
 * included) often omit that header, so missing dest is treated as a crawler.
 */
export function shouldServeShareCrawlerCard(
  pathname: string,
  userAgent: string | null | undefined,
  hints: ShareCrawlerRequestHints = {},
): boolean {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path !== "/share") return false;
  if (hints.rsc === "1") return false;
  if (isShareCardCrawler(userAgent)) return true;
  if (hints.dest === "document" || hints.dest === "empty") return false;
  return !hints.dest;
}

const SHARE_IMAGE_CACHE = "public, max-age=604800";
const SHARE_CARD_CACHE = "public, max-age=300";

/** Worker/edge: alias `.png` and send crawlers to `/share/card` before Vinext. */
export function prepareShareWorkerRequest(request: Request): {
  request: Request;
  cacheControl: string | null;
} {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  if (path === "/share/image" || path === "/share/image.png") {
    if (path === "/share/image.png") {
      url.pathname = "/share/image";
      request = new Request(url.toString(), request);
    }
    return { request, cacheControl: SHARE_IMAGE_CACHE };
  }
  if (
    shouldServeShareCrawlerCard(path, request.headers.get("user-agent"), {
      dest: request.headers.get("sec-fetch-dest"),
      rsc: request.headers.get("rsc"),
    })
  ) {
    url.pathname = SHARE_CRAWLER_CARD_PATH;
    return {
      request: new Request(url.toString(), request),
      cacheControl: SHARE_CARD_CACHE,
    };
  }
  return { request, cacheControl: null };
}

export function withShareCacheControl(response: Response, cacheControl: string | null): Response {
  if (!cacheControl || response.status === 101) return response;
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", cacheControl);
  return new Response(response.body, {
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

export function shareCardPageUrl(origin: string, search: string): string {
  return `${origin}/share${search}`;
}

export function shareCardImageUrl(origin: string, searchParams: URLSearchParams): string | undefined {
  const params = new URLSearchParams();
  const source = searchParams.get("source");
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
        `<meta name="twitter:image" content="${imageUrl}" />`,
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
