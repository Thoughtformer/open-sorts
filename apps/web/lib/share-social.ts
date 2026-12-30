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

/** Exact `/share` only — never `/share/image` or `/share/card`. */
export function shouldServeShareCrawlerCard(
  pathname: string,
  userAgent: string | null | undefined,
): boolean {
  const path = pathname.replace(/\/+$/, "") || "/";
  return path === "/share" && isShareCardCrawler(userAgent);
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
  return `${origin}/share/image?${params}`;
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
