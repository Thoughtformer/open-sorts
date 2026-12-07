export function GET() {
  return Response.json(
    { error: "connector_unavailable" },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  );
}
