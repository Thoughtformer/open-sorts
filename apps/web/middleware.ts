import { NextResponse, type NextRequest } from "next/server";
import {
  SHARE_CRAWLER_CARD_PATH,
  parseSharePermalink,
  shouldServeShareCrawlerCard,
} from "@/lib/share-social";

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const permalink = parseSharePermalink(pathname);
  if (permalink?.image) {
    const url = request.nextUrl.clone();
    url.pathname = "/share/image";
    url.search = "";
    url.searchParams.set("source", permalink.source);
    return NextResponse.rewrite(url);
  }
  if (
    !shouldServeShareCrawlerCard(pathname, request.headers.get("user-agent"), {
      dest: request.headers.get("sec-fetch-dest"),
      rsc: request.headers.get("rsc"),
    })
  ) {
    if (permalink && !permalink.image) {
      const url = request.nextUrl.clone();
      url.pathname = "/share";
      url.searchParams.set("source", permalink.source);
      return NextResponse.rewrite(url);
    }
    return NextResponse.next();
  }
  const url = request.nextUrl.clone();
  url.pathname = SHARE_CRAWLER_CARD_PATH;
  const permalink = parseSharePermalink(pathname);
  if (permalink) url.searchParams.set("source", permalink.source);
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/share", "/share/github/:path*", "/share/gitlab/:path*"],
};
