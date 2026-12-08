import { authorizeDiscovery } from "@/lib/community-auth";
import { synthFoundation } from "@/lib/foundation-builder";

export async function GET(request: Request) {
  const auth = await authorizeDiscovery(request, "foundations");
  if (!auth.ok) return auth.response;
  return Response.json({ foundations: [synthFoundation] }, {
    headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" },
  });
}

