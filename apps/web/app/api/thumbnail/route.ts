import { authorizeDiscovery } from "@/lib/community-auth";
import { service, routeError } from "@/lib/discovery-route";

export async function GET(request: Request) {
  const auth = await authorizeDiscovery(request, "thumbnail");
  if (!auth.ok) return auth.response;
  try {
    const params = new URL(request.url).searchParams;
    return Response.json(
      {
        thumbnail: await service.thumbnail(params.get("repo") ?? "", {
          allowRestFallback: Boolean(auth.actor) && params.get("auto") !== "1",
        }),
      },
      {
        headers: {
          "Cache-Control": "public, max-age=300, s-maxage=900, stale-while-revalidate=1800",
        },
      },
    );
  } catch (error) {
    return routeError(error);
  }
}
