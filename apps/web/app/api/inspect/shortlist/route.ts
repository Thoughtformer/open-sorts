import { authorizeDiscovery } from "@/lib/community-auth";
import { service } from "@/lib/discovery-route";
import { readBoundedJson } from "@/lib/http-guards";
import { verifyGitHubShortlist } from "@/lib/shortlist-brief";

const MAX_SHORTLIST_BODY_BYTES = 16_384;

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return Response.json(
      { error: "Cross-origin requests are not allowed." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }
  const auth = await authorizeDiscovery(request, "inspect-shortlist");
  if (!auth.ok) return auth.response;
  const parsed = await readBoundedJson<{ input?: unknown; goal?: unknown }>(
    request,
    MAX_SHORTLIST_BODY_BYTES,
  );
  if (!parsed.ok) {
    return Response.json(
      { error: parsed.error },
      { status: parsed.status, headers: { "Cache-Control": "no-store" } },
    );
  }
  const body = parsed.value;
  if (typeof body.input !== "string" || !body.input.trim()) {
    return Response.json(
      { error: "Paste at least one public GitHub URL or owner/repo line." },
      { status: 400 },
    );
  }
  if (body.input.length > 8000) {
    return Response.json(
      { error: "Shortlist input is too long (max 8,000 characters)." },
      { status: 400 },
    );
  }
  const goal = typeof body.goal === "string" ? body.goal.slice(0, 600) : "";
  const result = await verifyGitHubShortlist({
    input: body.input,
    goal,
    inspectRepo: (repo) => service.inspect(repo),
  });
  return Response.json(result, {
    headers: { "Cache-Control": "no-store" },
  });
}
