import { NextResponse, type NextRequest } from "next/server";
import { SHARE_CRAWLER_CARD_PATH, shouldServeShareCrawlerCard } from "@/lib/share-social";

export function middleware(request: NextRequest) {
  if (
    !shouldServeShareCrawlerCard(request.nextUrl.pathname, request.headers.get("user-agent"), {
      dest: request.headers.get("sec-fetch-dest"),
      rsc: request.headers.get("rsc"),
    })
  ) {
    return NextResponse.next();
  }
  const url = request.nextUrl.clone();
  url.pathname = SHARE_CRAWLER_CARD_PATH;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: "/share",
};
