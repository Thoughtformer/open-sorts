import { authorizeDiscovery } from "@/lib/community-auth";
import { service, gitlab, routeError } from "@/lib/discovery-route";

const ALLOWED_PER_PAGE = new Set([12, 24, 36]);

export async function GET(request: Request) {
  const auth = await authorizeDiscovery(request, "discover");
  if (!auth.ok) return auth.response;
  try {
    const params = new URL(request.url).searchParams;
    const source = params.get("source") ?? "github",
      license = params.get("license") ?? "any",
      sort = params.get("sort") ?? "featured",
      rawPerPage = Number(params.get("perPage") ?? "12"),
      perPage = ALLOWED_PER_PAGE.has(rawPerPage) ? rawPerPage : 12;
    if (
      !["github", "gitlab"].includes(source) ||
      (source === "gitlab" && license !== "any")
    )
      return Response.json(
        { error: "Choose a supported source and license filter." },
        { status: 400 },
      );
    const result =
      source === "gitlab"
        ? await gitlab.search(
            params.get("q") ?? "",
            params.get("category") ?? "Everything",
            Number(params.get("page") ?? "1"),
            sort,
            params.get("subcategory") ?? "",
            perPage,
          )
        : await service.search(
            params.get("q") ?? "",
            params.get("category") ?? "Everything",
            Number(params.get("page") ?? "1"),
            license,
            sort,
            params.get("subcategory") ?? "",
            perPage,
          );
    return Response.json(result, {
      headers: {
        "Cache-Control": "public, max-age=60, s-maxage=120, stale-while-revalidate=300",
      },
    });
  } catch (error) {
    return routeError(error);
  }
}
