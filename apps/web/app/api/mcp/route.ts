import { MCP_PROTOCOL_VERSION, MCP_SERVER_INFO } from "@/lib/mcp-server";

export function GET() {
  return Response.json(
    {
      server: MCP_SERVER_INFO,
      protocolVersion: MCP_PROTOCOL_VERSION,
      ready: false,
      reason: "The OpenSorts connector is paused pending OAuth and approval verification.",
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function POST(request: Request) {
  await request.body?.cancel().catch(() => undefined);
  return Response.json(
    {
      jsonrpc: "2.0",
      id: null,
      error: { code: -32000, message: "The OpenSorts connector is unavailable during security review." },
    },
    { status: 503, headers: { "Cache-Control": "private, no-store" } },
  );
}
