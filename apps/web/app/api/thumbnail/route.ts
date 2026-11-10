import { getChatGPTUser } from "../../chatgpt-auth";
import { service, routeError } from "@/lib/discovery-route";
export async function GET(request: Request) {
  if (!(await getChatGPTUser()))
    return Response.json(
      { error: "Sign in to explore previews." },
      { status: 401 },
    );
  try {
    return Response.json(
      {
        thumbnail: await service.thumbnail(
          new URL(request.url).searchParams.get("repo") ?? "",
        ),
      },
      { headers: { "Cache-Control": "private, max-age=300" } },
    );
  } catch (error) {
    return routeError(error);
  }
}
