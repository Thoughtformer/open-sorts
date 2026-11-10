import { getChatGPTUser } from "../../chatgpt-auth";
import { service, gitlab, routeError } from "@/lib/discovery-route";
export async function GET(request: Request) {
  if (!(await getChatGPTUser()))
    return Response.json(
      { error: "Sign in to explore projects." },
      { status: 401 },
    );
  try {
    const params = new URL(request.url).searchParams;
    const source = params.get("source") ?? "github",
      license = params.get("license") ?? "any",
      sort = params.get("sort") ?? "featured";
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
          )
        : await service.search(
            params.get("q") ?? "",
            params.get("category") ?? "Everything",
            Number(params.get("page") ?? "1"),
            license,
            sort,
            params.get("subcategory") ?? "",
          );
    return Response.json(result, {
      headers: { "Cache-Control": "private, max-age=60" },
    });
  } catch (error) {
    return routeError(error);
  }
}
