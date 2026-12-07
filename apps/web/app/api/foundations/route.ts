import { getChatGPTUser } from "../../chatgpt-auth";
import { synthFoundation } from "@/lib/foundation-builder";

export async function GET() {
  if (!(await getChatGPTUser()))
    return Response.json({ error: "Sign in to explore foundations." }, { status: 401 });
  return Response.json({ foundations: [synthFoundation] }, {
    headers: { "Cache-Control": "private, max-age=3600" },
  });
}

