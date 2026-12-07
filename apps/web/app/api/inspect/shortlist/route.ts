import { getChatGPTUser } from "../../../chatgpt-auth";
import { service } from "@/lib/discovery-route";
import { verifyGitHubShortlist } from "@/lib/shortlist-brief";

export async function POST(request: Request) {
  if (!(await getChatGPTUser())) {
    return Response.json(
      { error: "Sign in to verify repository shortlists." },
      { status: 401 },
    );
  }
  let body: { input?: unknown; goal?: unknown };
  try {
    body = (await request.json()) as { input?: unknown; goal?: unknown };
  } catch {
    return Response.json(
      { error: "Send JSON with a multiline GitHub URL shortlist in `input`." },
      { status: 400 },
    );
  }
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
