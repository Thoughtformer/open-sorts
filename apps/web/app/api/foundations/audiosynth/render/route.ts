import { authorizeDiscovery } from "@/lib/community-auth";
import { buildSynthHtml, validateSynthSettings } from "@/lib/foundation-builder";
import { readBoundedJson } from "@/lib/http-guards";
import upstream from "@/vendor/audiosynth/audiosynth.js?raw";
import license from "@/vendor/audiosynth/LICENSE?raw";

const MAX_BODY_BYTES = 1024;

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return Response.json(
      { error: "Cross-origin requests are not allowed." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }
  const auth = await authorizeDiscovery(request, "foundations-render");
  if (!auth.ok) return auth.response;
  const parsed = await readBoundedJson(request, MAX_BODY_BYTES);
  if (!parsed.ok) {
    return Response.json(
      { error: parsed.error },
      { status: parsed.status, headers: { "Cache-Control": "no-store" } },
    );
  }
  const settings = validateSynthSettings(parsed.value);
  if (!settings) {
    return Response.json(
      { error: "Choose a supported instrument, octave, and note length." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }
  return new Response(buildSynthHtml(settings, upstream, license), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": 'attachment; filename="audiosynth-remix.html"',
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
