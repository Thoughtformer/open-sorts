import { getChatGPTUser } from "../../../../chatgpt-auth";
import { buildSynthHtml, validateSynthSettings } from "@/lib/foundation-builder";
import upstream from "@/vendor/audiosynth/audiosynth.js?raw";
import license from "@/vendor/audiosynth/LICENSE?raw";

const maxBodyBytes = 1024;

async function readSettings(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let size = 0;
  let body = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return validateSynthSettings(JSON.parse(body + decoder.decode()));
      size += value.byteLength;
      if (size > maxBodyBytes) {
        await reader.cancel();
        return null;
      }
      body += decoder.decode(value, { stream: true });
    }
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  if (!(await getChatGPTUser()))
    return Response.json({ error: "Sign in to build a remix." }, { status: 401 });
  const settings = await readSettings(request);
  if (!settings)
    return Response.json({ error: "Choose a supported instrument, octave, and note length." }, { status: 400 });
  return new Response(buildSynthHtml(settings, upstream, license), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": 'attachment; filename="audiosynth-remix.html"',
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

