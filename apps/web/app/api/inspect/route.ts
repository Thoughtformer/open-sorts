import { authorizeDiscovery } from "@/lib/community-auth";
import { service, routeError } from "@/lib/discovery-route";

export async function GET(request: Request) {
  const auth = await authorizeDiscovery(request, "inspect");
  if (!auth.ok) return auth.response;
  try {
    return Response.json(
      await service.inspect(
        new URL(request.url).searchParams.get("repo") ?? "",
      ),
      {
        headers: {
          "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
        },
      },
    );
  } catch (error) {
    return routeError(error);
  }
}
