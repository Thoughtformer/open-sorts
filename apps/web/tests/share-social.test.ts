import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  SHARE_CRAWLER_CARD_PATH,
  SHARE_IMAGE_CRAWLER_LIMIT,
  SHARE_IMAGE_VISITOR_LIMIT,
  buildShareCrawlerHtml,
  isShareCardCrawler,
  parseSharePermalink,
  prepareShareWorkerRequest,
  shareCardImageUrl,
  shareImageRateLimitMax,
  sharePermalinkPaths,
  shareSocialTagsAreInDocumentHead,
  shouldServeShareCrawlerCard,
  withShareCacheControl,
} from "../lib/share-social.ts";

const webRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const crawlerHtml = buildShareCrawlerHtml({
  title: "LibreChat · OpenSorts",
  description: "Discover - Brainstorm - Export - Repeat",
  pageUrl: "https://opensorts.pages.dev/share/github/danny-avila/LibreChat",
  imageUrl: "https://opensorts.pages.dev/share/github/danny-avila/LibreChat.png",
});

test("share crawler HTML places Open Graph and Twitter tags in the first head, not after it", () => {
  assert.equal(shareSocialTagsAreInDocumentHead(crawlerHtml, true), true);
  const headEnd = crawlerHtml.search(/<\/head>/i);
  const head = crawlerHtml.slice(0, headEnd);
  assert.match(head, /property="og:image"/);
  assert.match(head, /name="twitter:image"/);
  assert.match(head, /name="twitter:card" content="summary_large_image"/);
  assert.doesNotMatch(crawlerHtml.slice(headEnd), /property="og:/);
  assert.doesNotMatch(crawlerHtml.slice(headEnd), /name="twitter:/);
});

test("Vinext-style streamed metadata in the body is not treated as a valid crawler head", () => {
  const streamed = `<!DOCTYPE html><html><head></head><body>
<div hidden id="__vinext_streaming_metadata_body">
<meta property="og:title" content="LibreChat · OpenSorts" />
<meta property="og:description" content="pitch" />
<meta property="og:image" content="https://opensorts.pages.dev/share/image" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="LibreChat · OpenSorts" />
<meta name="twitter:image" content="https://opensorts.pages.dev/share/image" />
</div></body></html>`;
  assert.equal(shareSocialTagsAreInDocumentHead(streamed, true), false);
});

test("share crawler HTML escapes untrusted title and description", () => {
  const html = buildShareCrawlerHtml({
    title: `</title><script>alert(1)</script>`,
    description: `" onmouseover="alert(1)`,
    pageUrl: "https://opensorts.pages.dev/share?source=https://github.com/a/b",
  });
  assert.equal(html.includes("<script>"), false);
  assert.match(html, /&lt;\/title&gt;/);
});

test("only social unfurl crawlers are rewritten from /share, never /share/image", () => {
  assert.equal(isShareCardCrawler("Twitterbot/1.0"), true);
  assert.equal(isShareCardCrawler("facebookexternalhit/1.1"), true);
  assert.equal(isShareCardCrawler("Slackbot-LinkExpanding 1.0"), true);
  assert.equal(isShareCardCrawler("Mozilla/5.0"), false);
  assert.equal(isShareCardCrawler("Googlebot/2.1"), false);
  assert.equal(shouldServeShareCrawlerCard("/share", "Twitterbot/1.0"), true);
  assert.equal(shouldServeShareCrawlerCard("/share/", "Twitterbot/1.0"), true);
  assert.equal(shouldServeShareCrawlerCard("/share/image", "Twitterbot/1.0"), false);
  assert.equal(shouldServeShareCrawlerCard("/share/card", "Twitterbot/1.0"), false);
  assert.equal(shouldServeShareCrawlerCard("/share/github/a/b", "Twitterbot/1.0"), true);
  assert.equal(shouldServeShareCrawlerCard("/share/github/a/b.png", "Twitterbot/1.0"), false);
  assert.equal(
    shouldServeShareCrawlerCard("/share/github/a/b", "Mozilla/5.0", { dest: "document" }),
    true,
  );
  assert.equal(
    shouldServeShareCrawlerCard("/share", "Mozilla/5.0", { dest: "document" }),
    false,
  );
  assert.equal(shouldServeShareCrawlerCard("/share", "Mozilla/5.0"), true);
  assert.equal(
    shouldServeShareCrawlerCard("/share", "Mozilla/5.0", { dest: "empty" }),
    false,
  );
});

test("share worker request aliases image.png and caches crawler HTML and PNGs as public", () => {
  const image = prepareShareWorkerRequest(
    new Request("https://opensorts.pages.dev/share/image.png?source=https://github.com/a/b"),
  );
  assert.equal(new URL(image.request.url).pathname, "/share/image");
  assert.match(image.cacheControl ?? "", /public/);
  assert.match(image.cacheControl ?? "", /max-age=604800/);

  const crawler = prepareShareWorkerRequest(
    new Request("https://opensorts.pages.dev/share?source=https://github.com/a/b", {
      headers: { "user-agent": "Twitterbot/1.0" },
    }),
  );
  assert.equal(new URL(crawler.request.url).pathname, "/share/card");
  assert.match(crawler.cacheControl ?? "", /public/);

  const browser = prepareShareWorkerRequest(
    new Request("https://opensorts.pages.dev/share?source=https://github.com/a/b", {
      headers: { "user-agent": "Mozilla/5.0", "sec-fetch-dest": "document" },
    }),
  );
  assert.equal(new URL(browser.request.url).pathname, "/share");
  assert.equal(browser.cacheControl, null);

  const permalink = prepareShareWorkerRequest(
    new Request("https://opensorts.pages.dev/share/github/Orama-Interactive/Pixelorama", {
      headers: { "user-agent": "Twitterbot/1.0" },
    }),
  );
  assert.equal(new URL(permalink.request.url).pathname, "/share/card");
  assert.equal(
    new URL(permalink.request.url).searchParams.get("source"),
    "https://github.com/Orama-Interactive/Pixelorama",
  );

  const permalinkImage = prepareShareWorkerRequest(
    new Request("https://opensorts.pages.dev/share/github/Orama-Interactive/Pixelorama.png"),
  );
  assert.equal(new URL(permalinkImage.request.url).pathname, "/share/image");
  assert.equal(
    new URL(permalinkImage.request.url).searchParams.get("source"),
    "https://github.com/Orama-Interactive/Pixelorama",
  );
  assert.match(permalinkImage.cacheControl ?? "", /max-age=604800/);

  assert.equal(
    shareCardImageUrl(
      "https://opensorts.pages.dev",
      new URLSearchParams({ source: "https://github.com/a/b" }),
    ),
    "https://opensorts.pages.dev/share/github/a/b.png",
  );
  assert.deepEqual(sharePermalinkPaths("https://github.com/Orama-Interactive/Pixelorama"), {
    pagePath: "/share/github/Orama-Interactive/Pixelorama",
    imagePath: "/share/github/Orama-Interactive/Pixelorama.png",
  });
  assert.deepEqual(parseSharePermalink("/share/github/Orama-Interactive/Pixelorama.png"), {
    source: "https://github.com/Orama-Interactive/Pixelorama",
    image: true,
  });
});

test("share PNG responses drop Vinext Vary and CSP so X can mirror the image", async () => {
  const raw = new Response(new Uint8Array([137, 80, 78]), {
    headers: {
      "Content-Type": "image/png",
      Vary: "RSC, Next-Router-State-Tree",
      "Cache-Control": "private, no-store",
      "Content-Security-Policy": "default-src 'self'",
      "X-Frame-Options": "DENY",
    },
  });
  const out = await withShareCacheControl(raw, "public, max-age=604800");
  assert.equal(out.headers.get("Cache-Control"), "public, max-age=604800");
  assert.equal(out.headers.get("Content-Type"), "image/png");
  assert.equal(out.headers.get("Content-Length"), "3");
  assert.equal(out.headers.get("Vary"), null);
  assert.equal(out.headers.get("Content-Security-Policy"), null);
  assert.equal(out.headers.get("X-Frame-Options"), null);
});

test("share-image rate limit is higher for social crawlers than browsers", () => {
  assert.equal(shareImageRateLimitMax("Twitterbot/1.0"), SHARE_IMAGE_CRAWLER_LIMIT);
  assert.equal(shareImageRateLimitMax("Mozilla/5.0"), SHARE_IMAGE_VISITOR_LIMIT);
  assert.ok(SHARE_IMAGE_CRAWLER_LIMIT > SHARE_IMAGE_VISITOR_LIMIT);
});

test("middleware rewrites only exact /share and the card route keeps tags in head", () => {
  const middlewareSource = readFileSync(path.join(webRoot, "middleware.ts"), "utf8");
  assert.match(middlewareSource, /\/share\/github\/:path\*/);
  assert.match(middlewareSource, /\/share\/gitlab\/:path\*/);
  assert.match(middlewareSource, /SHARE_CRAWLER_CARD_PATH/);
  assert.doesNotMatch(middlewareSource, /from ["']@\/lib\/catalog/);
  assert.equal(SHARE_CRAWLER_CARD_PATH, "/share/card");

  const sharePage = readFileSync(path.join(webRoot, "app/share/page.tsx"), "utf8");
  assert.match(sharePage, /\/share\/card/);
  assert.match(sharePage, /generateMetadata/);
});
