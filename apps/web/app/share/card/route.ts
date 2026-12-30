import { pitch, resolveShareFromQuery } from "../share-data";
import {
  buildShareCrawlerHtml,
  shareCardImageUrl,
  shareCardPageUrl,
  shareRequestOrigin,
} from "@/lib/share-social";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const share = await resolveShareFromQuery({
    source: url.searchParams.get("source") ?? undefined,
    cover: url.searchParams.get("cover") ?? undefined,
  });
  const origin = shareRequestOrigin(request);
  const pageUrl = shareCardPageUrl(origin, url.search, share?.url);
  const title = share ? `${share.name} · OpenSorts` : "OpenSorts";
  const description = share?.description || pitch;
  const imageUrl = share ? shareCardImageUrl(origin, url.searchParams) : undefined;
  const html = buildShareCrawlerHtml({ title, description, pageUrl, imageUrl });
  return new Response(html, {
    status: share ? 200 : 404,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
