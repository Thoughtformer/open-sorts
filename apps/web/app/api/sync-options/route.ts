import { env } from "cloudflare:workers";
import { getChatGPTUser } from "../../chatgpt-auth";

export async function GET() {
  const user = await getChatGPTUser();
  const siteSignedIn = !!user;
  return Response.json({
    enabled: env.OPENSORTS_SYNC_ENABLED === "1" && !!env.DB,
    siteSignedIn,
    siteIdentity: user?.userId ?? null,
    chatGPT: env.OPENSORTS_SITES_LOGIN === "1" || siteSignedIn,
    managed: env.OPENSORTS_AUTH_URL && env.OPENSORTS_AUTH_PUBLISHABLE_KEY?.startsWith("sb_publishable_")
      ? { url: env.OPENSORTS_AUTH_URL, key: env.OPENSORTS_AUTH_PUBLISHABLE_KEY, providers: (env.OPENSORTS_AUTH_PROVIDERS ?? "").split(",").map((item) => item.trim()) }
      : null,
  }, { headers: { "Cache-Control": "private, no-store" } });
}
