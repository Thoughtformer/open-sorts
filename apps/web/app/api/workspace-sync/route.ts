import { env } from "cloudflare:workers";
import { resolveCommunityActor } from "@/lib/community-auth";
import { checkSlidingRateLimit, clientRateKey } from "@/lib/http-guards";
import {
  MAX_CREATIVE_PROJECTS,
  MAX_SYNC_WORKSPACE_BYTES,
  readState,
} from "@/lib/workspace";

const limit = MAX_SYNC_WORKSPACE_BYTES;

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

type Row = { revision: number; payload: string | null };

async function handle(request: Request) {
  const { DB: db, OPENSORTS_SYNC_ENABLED: enabled } = env;
  if (enabled !== "1" || !db) return json({ error: "Cloud sync is unavailable." }, 503);
  if (request.method !== "GET" && request.headers.get("origin") !== new URL(request.url).origin) {
    return json({ error: "Start this request from OpenSorts." }, 403);
  }
  try {
    const actor = await resolveCommunityActor(request);
    const owner = actor?.id ?? null;
    if (!owner) return json({ error: "Sign in to sync your board." }, 401);
    const rate = checkSlidingRateLimit(
      clientRateKey("workspace-sync", request, owner),
      request.method === "GET" ? 60 : 30,
    );
    if (!rate.allowed) {
      return Response.json(
        { error: "Too many sync requests. Please wait a moment." },
        { status: 429, headers: { "Cache-Control": "private, no-store", "Retry-After": String(rate.retryAfterSec) } },
      );
    }
    const select = () => db.prepare("SELECT revision, payload FROM workspace_sync WHERE owner_id = ?").bind(owner).first<Row>();
    const snapshot = (row: Row | null) => ({
      revision: row?.revision ?? 0,
      board: row?.payload ? JSON.parse(row.payload) : null,
    });
    if (request.method === "GET") return json(snapshot(await select()));

    const revisionHeader = request.headers.get("if-match")?.match(/^"(\d{1,12})"$/);
    if (!revisionHeader) {
      return json({ error: "A board revision is required." }, 428);
    }
    const revision = Number(revisionHeader[1]);
    let payload: string | null = null;
    if (request.method === "PUT") {
      if (Number(request.headers.get("content-length")) > limit) {
        return json({ error: "This board is too large to sync. Export a backup to keep it." }, 413);
      }
      const reader = request.body?.getReader();
      if (!reader) return json({ error: "A board is required." }, 400);
      const decoder = new TextDecoder();
      let size = 0;
      let raw = "";
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          size += value.byteLength;
          if (size > limit) {
            await reader.cancel().catch(() => undefined);
            return json({ error: "This board is too large to sync. Export a backup to keep it." }, 413);
          }
          raw += decoder.decode(value, { stream: true });
        }
        raw += decoder.decode();
      } finally {
        reader.releaseLock();
      }
      if (!raw.trim()) return json({ error: "A board is required." }, 400);
      try {
        const rawObj = JSON.parse(raw) as { creativeProjects?: unknown };
        if (
          Array.isArray(rawObj?.creativeProjects) &&
          rawObj.creativeProjects.length > MAX_CREATIVE_PROJECTS
        ) {
          return json(
            {
              error: `This workspace exceeds the maximum of ${MAX_CREATIVE_PROJECTS} saved Creative Projects. Export or delete one before syncing.`,
            },
            422,
          );
        }
      } catch {
        return json({ error: "This board format could not be read." }, 400);
      }
      const parsed = readState(raw);
      if (parsed.recovered) return json({ error: "This board format could not be read." }, 400);
      if ((parsed.state.creativeProjects?.length ?? 0) > MAX_CREATIVE_PROJECTS) {
        return json(
          {
            error: `This workspace exceeds the maximum of ${MAX_CREATIVE_PROJECTS} saved Creative Projects. Export or delete one before syncing.`,
          },
          422,
        );
      }
      payload = JSON.stringify(parsed.state);
      if (new TextEncoder().encode(payload).byteLength > limit) {
        return json({ error: "This board is too large to sync. Export a backup to keep it." }, 413);
      }
    }
    // Keep a revision after deletion so an old browser can't recreate a deleted copy.
    const changed = revision === 0
      ? await db.prepare("INSERT INTO workspace_sync (owner_id, revision, payload) VALUES (?, 1, ?) ON CONFLICT(owner_id) DO NOTHING RETURNING revision")
        .bind(owner, payload).first<{ revision: number }>()
      : await db.prepare("UPDATE workspace_sync SET revision = revision + 1, payload = ? WHERE owner_id = ? AND revision = ? RETURNING revision")
        .bind(payload, owner, revision).first<{ revision: number }>();
    if (!changed) return json(snapshot(await select()), 409);
    return json({ revision: changed.revision });
  } catch {
    return json({ error: "Cloud sync is unavailable. Your browser copy remains available." }, 503);
  }
}

export const GET = handle;
export const PUT = handle;
export const DELETE = handle;
