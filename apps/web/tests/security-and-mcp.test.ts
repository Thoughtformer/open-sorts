import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createMemoryMcpStore,
  handleMcpJsonRpc,
  MCP_PROTOCOL_VERSION,
} from "../lib/mcp-server.ts";
import {
  appendPrivateDraftToWorkspace,
  creativeProjectToPortableDraft,
  parsePortableDraftJson,
} from "../lib/portable-draft.ts";
import {
  checkSlidingRateLimit,
  isScopedLanHost,
  readBoundedJson,
  resetRateLimitsForTest,
} from "../lib/http-guards.ts";
import { sanitizeSharedCardPayload } from "../lib/shared-projects-server.ts";
import {
  MAX_CREATIVE_PROJECTS,
  MAX_SYNC_WORKSPACE_BYTES,
  initialState,
  serializedWorkspaceBytes,
} from "../lib/workspace.ts";
import { catalog } from "../lib/catalog.ts";

const userA = { id: "managed:user-alpha", label: "Alpha" };
const userB = { id: "managed:user-beta", label: "Beta" };

test("MCP initialize & tools/list expose static schemas while every tools/call enforces 401 auth", async () => {
  const store = createMemoryMcpStore();

  const init = await handleMcpJsonRpc({
    payload: { jsonrpc: "2.0", id: 1, method: "initialize", params: {} },
    actor: null,
    store,
  });
  assert.equal(init.status, 200);
  assert.equal((init.body?.result as { protocolVersion: string }).protocolVersion, MCP_PROTOCOL_VERSION);

  const listed = await handleMcpJsonRpc({
    payload: { jsonrpc: "2.0", id: 2, method: "tools/list" },
    actor: null,
    store,
  });
  assert.equal(listed.status, 200);
  const tools = (listed.body?.result as { tools: Array<{ name: string }> }).tools;
  assert.deepEqual(
    tools.map((t) => t.name),
    [
      "list_my_projects",
      "get_my_project",
      "suggest_sources_by_keyword",
      "preview_project_draft",
      "confirm_save_project_draft",
    ],
  );

  // Every tool call without a verified actor must return 401 + requireAuth
  for (const toolName of tools.map((t) => t.name)) {
    const unauth = await handleMcpJsonRpc({
      payload: {
        jsonrpc: "2.0",
        id: `unauth-${toolName}`,
        method: "tools/call",
        params: { name: toolName, arguments: {} },
      },
      actor: null,
      store,
    });
    assert.equal(unauth.status, 401);
    assert.equal(unauth.requireAuth, true);
  }
});

test("MCP preview -> confirm saves zero-source private draft, enforces confirmation & expiry, prevents duplicates, and isolates accounts", async () => {
  const store = createMemoryMcpStore();
  const t0 = Date.parse("2026-11-28T14:00:00.000Z");

  // Empty initial project list for User A
  const emptyList = await handleMcpJsonRpc({
    payload: {
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "list_my_projects", arguments: {} },
    },
    actor: userA,
    store,
    nowMs: t0,
  });
  const emptyData = (emptyList.body?.result as { structuredContent: { totalProjects: number; projects: unknown[] } }).structuredContent;
  assert.equal(emptyData.totalProjects, 0);
  assert.equal(emptyData.projects.length, 0);

  // Preview zero-source draft with notes, goals, milestones, research, and keyword suggestions
  const previewRes = await handleMcpJsonRpc({
    payload: {
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: {
        name: "preview_project_draft",
        arguments: {
          title: "Field Audio Recorder",
          notes: ["Start with zero attached repos and capture field sound ideas."],
          guidelines: "Offline-first and battery friendly.",
          goals: [{ text: "Record clean WAV files", note: "48kHz stereo" }],
          milestones: [{ text: "Prototype UI mockup" }],
          requestedResearch: ["Compare permissive WebAudio encoder libraries"],
          suggestKeywords: "pixel art",
          sourceIds: [],
        },
      },
    },
    actor: userA,
    store,
    nowMs: t0,
  });
  assert.equal(previewRes.status, 200);
  const preview = (
    previewRes.body?.result as {
      structuredContent: {
        status: string;
        written: boolean;
        visibility: string;
        confirmationToken: string;
        draftSummary: { isZeroSourceDraft: boolean; noteCount: number; goalCount: number; milestoneCount: number; requestedResearchCount: number };
        suggestedSourcesForReview: unknown[];
      };
    }
  ).structuredContent;
  assert.equal(preview.status, "preview_only");
  assert.equal(preview.written, false);
  assert.equal(preview.visibility, "private");
  assert.equal(preview.draftSummary.isZeroSourceDraft, true);
  assert.equal(preview.draftSummary.noteCount, 1);
  assert.equal(preview.draftSummary.goalCount, 1);
  assert.equal(preview.draftSummary.milestoneCount, 1);
  assert.equal(preview.draftSummary.requestedResearchCount, 1);
  assert.ok(preview.suggestedSourcesForReview.length > 0);
  assert.ok(preview.confirmationToken.length >= 32);

  // Preview alone must NOT write anything to workspace_sync
  const afterPreviewWs = await store.getWorkspace(userA.id);
  assert.equal(afterPreviewWs.revision, 0);

  // Confirm with confirm: false must NOT write
  const refused = await handleMcpJsonRpc({
    payload: {
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: {
        name: "confirm_save_project_draft",
        arguments: { confirmationToken: preview.confirmationToken, confirm: false },
      },
    },
    actor: userA,
    store,
    nowMs: t0 + 1000,
  });
  assert.equal((refused.body?.result as { isError?: boolean }).isError, true);
  assert.equal((await store.getWorkspace(userA.id)).revision, 0);

  // Cross-account hijack attempt: User B tries to confirm User A's token
  const crossConfirm = await handleMcpJsonRpc({
    payload: {
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: {
        name: "confirm_save_project_draft",
        arguments: { confirmationToken: preview.confirmationToken, confirm: true },
      },
    },
    actor: userB,
    store,
    nowMs: t0 + 2000,
  });
  assert.equal((crossConfirm.body?.result as { isError?: boolean }).isError, true);
  assert.equal((await store.getWorkspace(userB.id)).revision, 0);
  // User A's token must still remain intact after User B's rejected attempt
  const confirmed = await handleMcpJsonRpc({
    payload: {
      jsonrpc: "2.0",
      id: 5,
      method: "tools/call",
      params: {
        name: "confirm_save_project_draft",
        arguments: { confirmationToken: preview.confirmationToken, confirm: true },
      },
    },
    actor: userA,
    store,
    nowMs: t0 + 3000,
  });
  const savedData = (
    confirmed.body?.result as {
      structuredContent: {
        status: string;
        written: boolean;
        visibility: string;
        project: { id: string; sourceCount: number; pendingResearchCount: number };
      };
    }
  ).structuredContent;
  assert.equal(savedData.status, "saved");
  assert.equal(savedData.written, true);
  assert.equal(savedData.visibility, "private");
  assert.equal(savedData.project.sourceCount, 0);
  assert.equal(savedData.project.pendingResearchCount, 1);

  // Account isolation on reads: User A reads project + Markdown brief; User B gets not_found
  const readA = await handleMcpJsonRpc({
    payload: {
      jsonrpc: "2.0",
      id: 6,
      method: "tools/call",
      params: {
        name: "get_my_project",
        arguments: { projectId: savedData.project.id, includeMarkdownBrief: true },
      },
    },
    actor: userA,
    store,
  });
  const projA = (
    readA.body?.result as {
      structuredContent: {
        project: { title: string; requestedResearch: Array<{ prompt: string }> };
        markdownBrief?: string;
      };
    }
  ).structuredContent;
  assert.equal(projA.project.title, "Field Audio Recorder");
  assert.equal(projA.project.requestedResearch[0].prompt, "Compare permissive WebAudio encoder libraries");
  assert.ok(projA.markdownBrief?.includes("Field Audio Recorder"));

  const readB = await handleMcpJsonRpc({
    payload: {
      jsonrpc: "2.0",
      id: 7,
      method: "tools/call",
      params: {
        name: "get_my_project",
        arguments: { projectId: savedData.project.id },
      },
    },
    actor: userB,
    store,
  });
  assert.equal((readB.body?.result as { isError?: boolean }).isError, true);

  // Duplicate submission protection: preview + confirm same draft again does NOT create a second project
  const previewDup = await handleMcpJsonRpc({
    payload: {
      jsonrpc: "2.0",
      id: 8,
      method: "tools/call",
      params: {
        name: "preview_project_draft",
        arguments: {
          title: "Field Audio Recorder",
          notes: ["Start with zero attached repos and capture field sound ideas."],
          guidelines: "Offline-first and battery friendly.",
          goals: [{ text: "Record clean WAV files", note: "48kHz stereo" }],
          milestones: [{ text: "Prototype UI mockup" }],
          requestedResearch: ["Compare permissive WebAudio encoder libraries"],
          sourceIds: [],
        },
      },
    },
    actor: userA,
    store,
    nowMs: t0 + 4000,
  });
  const dupToken = (previewDup.body?.result as { structuredContent: { confirmationToken: string } }).structuredContent.confirmationToken;
  const confirmDup = await handleMcpJsonRpc({
    payload: {
      jsonrpc: "2.0",
      id: 9,
      method: "tools/call",
      params: {
        name: "confirm_save_project_draft",
        arguments: { confirmationToken: dupToken, confirm: true },
      },
    },
    actor: userA,
    store,
    nowMs: t0 + 5000,
  });
  const dupResult = (confirmDup.body?.result as { structuredContent: { status: string; duplicatePrevented: boolean } }).structuredContent;
  assert.equal(dupResult.status, "already_saved");
  assert.equal(dupResult.duplicatePrevented, true);
  assert.equal((await store.getWorkspace(userA.id)).state.creativeProjects?.length, 1);

  // Expired confirmation token must be rejected
  const previewExp = await handleMcpJsonRpc({
    payload: {
      jsonrpc: "2.0",
      id: 10,
      method: "tools/call",
      params: {
        name: "preview_project_draft",
        arguments: { title: "Expired Draft" },
      },
    },
    actor: userA,
    store,
    nowMs: t0 + 6000,
  });
  const expToken = (previewExp.body?.result as { structuredContent: { confirmationToken: string } }).structuredContent.confirmationToken;
  const confirmExp = await handleMcpJsonRpc({
    payload: {
      jsonrpc: "2.0",
      id: 11,
      method: "tools/call",
      params: {
        name: "confirm_save_project_draft",
        arguments: { confirmationToken: expToken, confirm: true },
      },
    },
    actor: userA,
    store,
    nowMs: t0 + 20 * 60 * 1000, // 20 minutes later (> 15 min TTL)
  });
  assert.equal((confirmExp.body?.result as { isError?: boolean }).isError, true);

  // Empty keyword search returns honest empty suggestions
  const emptySearch = await handleMcpJsonRpc({
    payload: {
      jsonrpc: "2.0",
      id: 12,
      method: "tools/call",
      params: {
        name: "suggest_sources_by_keyword",
        arguments: { query: "zzzz-no-such-tool-99999" },
      },
    },
    actor: userA,
    store,
  });
  const emptySearchData = (emptySearch.body?.result as { structuredContent: { suggestions: unknown[]; attachedAutomatically: boolean } }).structuredContent;
  assert.equal(emptySearchData.suggestions.length, 0);
  assert.equal(emptySearchData.attachedAutomatically, false);
});

test("Portable draft JSON import/export strips unknown source IDs, enforces size cap, and supports zero-source drafts", () => {
  const validZero = parsePortableDraftJson(
    JSON.stringify({
      title: "Portable Free-Tier Idea",
      notes: ["Works without a paid connector"],
      goals: [{ text: "Draft outline" }],
      requestedResearch: ["Check CC0 audio samples"],
      sourceIds: ["nonexistent-untrusted-source", catalog[0].id],
    }),
    catalog,
  );
  assert.equal(validZero.ok, true);
  if (!validZero.ok) return;
  assert.deepEqual(validZero.draft.sourceIds, [catalog[0].id]);
  assert.deepEqual(validZero.ignoredSourceIds, ["nonexistent-untrusted-source"]);

  const applied = appendPrivateDraftToWorkspace(initialState, validZero.draft, {
    openOnBoard: true,
  });
  assert.equal(applied.project.publishedCardId, undefined);
  assert.equal(applied.state.board?.title, "Portable Free-Tier Idea");

  const exported = creativeProjectToPortableDraft(applied.project);
  assert.equal(exported.title, "Portable Free-Tier Idea");
  assert.deepEqual(exported.requestedResearch, ["Check CC0 audio samples"]);
  const importedCopy = parsePortableDraftJson(JSON.stringify(exported), catalog);
  assert.ok(importedCopy.ok);
  assert.deepEqual(importedCopy.draft, exported);
  const restored = appendPrivateDraftToWorkspace(applied.state, importedCopy.draft);
  assert.notEqual(restored.project.id, applied.project.id);
  assert.equal(restored.state.creativeProjects?.length, 2);
  assert.deepEqual(restored.project.selected, applied.project.selected);
  assert.equal(restored.project.publishedCardId, undefined);

  // Oversized payload rejected cleanly
  const tooBig = parsePortableDraftJson("x".repeat(130 * 1024));
  assert.equal(tooBig.ok, false);
});

test("Defensive security guards: public sharing allowlist strips private fields, bounded JSON rejects >limit, and rate limiter enforces ceiling", async () => {
  // Public sharing allowlist must NEVER pass through private notes, research, goals, or tokens
  const cleanResult = sanitizeSharedCardPayload({
    id: "cp-public-synth-1",
    name: "My Public Synth",
    description: "Clean public summary",
    category: "Make Music",
    repo: "owner/public-synth",
    sourceUrl: "https://github.com/owner/public-synth",
    origin: "github",
    forgeVisibility: "public",
    coverUrl: "javascript:alert(1)",
    notes: ["SECRET PRIVATE NOTE"],
    requestedResearch: ["PRIVATE RESEARCH"],
    privateToken: "ghp_secret_should_never_leak",
    goals: [{ text: "PRIVATE GOAL" }],
  });
  assert.ok("card" in cleanResult);
  if (!("card" in cleanResult)) return;
  const serialized = JSON.stringify(cleanResult.card);
  assert.equal(serialized.includes("SECRET PRIVATE NOTE"), false);
  assert.equal(serialized.includes("PRIVATE RESEARCH"), false);
  assert.equal(serialized.includes("ghp_secret"), false);
  assert.equal(serialized.includes("javascript:"), false);
  assert.equal(cleanResult.card.coverUrl, null);

  // Bounded JSON reader rejects oversized stream even without Content-Length header
  const bigBody = JSON.stringify({ data: "a".repeat(2048) });
  const bigReq = new Request("https://opensorts.example/api/test", {
    method: "POST",
    body: bigBody,
  });
  const bounded = await readBoundedJson(bigReq, 1024);
  assert.equal(bounded.ok, false);
  if (!bounded.ok) assert.equal(bounded.status, 413);

  // Sliding rate limiter allows up to limit then rejects cleanly
  resetRateLimitsForTest();
  const baseTime = 1_700_000_000_000;
  assert.equal(checkSlidingRateLimit("test:actor:1", 2, 60_000, baseTime).allowed, true);
  assert.equal(checkSlidingRateLimit("test:actor:1", 2, 60_000, baseTime + 100).allowed, true);
  const third = checkSlidingRateLimit("test:actor:1", 2, 60_000, baseTime + 200);
  assert.equal(third.allowed, false);
  // Different actor is isolated
  assert.equal(checkSlidingRateLimit("test:actor:2", 2, 60_000, baseTime + 200).allowed, true);
});

test("parallel confirmations sharing one idempotency key create just one draft", async () => {
  const store = createMemoryMcpStore();
  const call = (name: string, args: Record<string, unknown>) =>
    handleMcpJsonRpc({
      actor: userA,
      store,
      payload: { jsonrpc: "2.0", id: name, method: "tools/call", params: { name, arguments: args } },
    });
  const previewArgs = { title: "One private draft", idempotencyKey: "same-submission" };
  const previews = await Promise.all([
    call("preview_project_draft", previewArgs),
    call("preview_project_draft", previewArgs),
  ]);
  const tokens = previews.map(({ body }) =>
    (body?.result as { structuredContent: { confirmationToken: string } }).structuredContent.confirmationToken,
  );
  assert.notEqual(tokens[0], tokens[1]);
  const confirmations = await Promise.all(tokens.map((confirmationToken) =>
    call("confirm_save_project_draft", { confirmationToken, confirm: true }),
  ));
  const statuses = confirmations.map(({ body }) =>
    (body?.result as { structuredContent: { status: string } }).structuredContent.status,
  );
  assert.deepEqual(statuses.sort(), ["already_saved", "saved"]);
  const workspace = await store.getWorkspace(userA.id);
  assert.equal(workspace.revision, 1);
  assert.equal(workspace.state.creativeProjects?.length, 1);
});

test("an unreadable cloud board cannot be replaced by confirming an MCP draft", async () => {
  const base = createMemoryMcpStore();
  let unreadable = false;
  const store = {
    ...base,
    getWorkspace: async () => unreadable ? { revision: 2, state: initialState, unreadable: true as const } : base.getWorkspace(userA.id),
    saveWorkspace: async () => { throw new Error("must not overwrite the stored board"); },
  };
  const call = (name: string, args: Record<string, unknown>) =>
    handleMcpJsonRpc({
      actor: userA,
      store,
      payload: { jsonrpc: "2.0", id: name, method: "tools/call", params: { name, arguments: args } },
    });
  const preview = await call("preview_project_draft", { title: "Test draft" });
  unreadable = true;
  const confirmationToken = (preview.body?.result as { structuredContent: { confirmationToken: string } }).structuredContent.confirmationToken;
  const result = await call("confirm_save_project_draft", { confirmationToken, confirm: true });
  const content = (result.body?.result as { structuredContent: { error: string; written: boolean } }).structuredContent;
  assert.deepEqual(content, { error: "workspace_unreadable", written: false });
});

test("MCP and portable draft enforce 60-project cap and 256 KiB UTF-8 workspace limit without evicting existing projects", async () => {
  const store = createMemoryMcpStore();
  const call = (name: string, args: Record<string, unknown>) =>
    handleMcpJsonRpc({
      actor: userA,
      store,
      payload: { jsonrpc: "2.0", id: name, method: "tools/call", params: { name, arguments: args } },
    });

  // Fill 60 projects via MCP preview + confirm
  for (let i = 0; i < MAX_CREATIVE_PROJECTS; i++) {
    const p = await call("preview_project_draft", { title: `Draft ${i}` });
    const token = (p.body?.result as { structuredContent: { confirmationToken: string } }).structuredContent.confirmationToken;
    const c = await call("confirm_save_project_draft", { confirmationToken: token, confirm: true });
    assert.equal((c.body?.result as { structuredContent: { status: string } }).structuredContent.status, "saved");
  }
  const beforeIds = (await store.getWorkspace(userA.id)).state.creativeProjects!.map((p) => p.id);
  assert.equal(beforeIds.length, MAX_CREATIVE_PROJECTS);

  // 61st MCP preview is rejected cleanly before writing
  const p61 = await call("preview_project_draft", { title: "Draft 61 overflow" });
  const p61Body = p61.body?.result as { isError?: boolean; structuredContent: { error?: string; written?: boolean } };
  assert.equal(p61Body.isError, true);
  assert.equal(p61Body.structuredContent.error, "project_limit_reached");
  assert.deepEqual(
    (await store.getWorkspace(userA.id)).state.creativeProjects!.map((p) => p.id),
    beforeIds,
  );

  // Portable draft import at 60 projects also refuses without evicting
  const parsedDraft = parsePortableDraftJson(JSON.stringify({ title: "Portable 61" }), catalog);
  assert.equal(parsedDraft.ok, true);
  if (!parsedDraft.ok) return;
  const fullState = (await store.getWorkspace(userA.id)).state;
  const portableOverflow = appendPrivateDraftToWorkspace(fullState, parsedDraft.draft);
  assert.equal(portableOverflow.limitExceeded, "project_limit_reached");
  assert.deepEqual(portableOverflow.state.creativeProjects?.map((p) => p.id), beforeIds);

  // Separate account: verify 256 KiB UTF-8 cap on multi-byte notes
  const callB = (name: string, args: Record<string, unknown>) =>
    handleMcpJsonRpc({
      actor: userB,
      store,
      payload: { jsonrpc: "2.0", id: name, method: "tools/call", params: { name, arguments: args } },
    });
  for (let i = 0; i < 3; i++) {
    const p = await callB("preview_project_draft", {
      title: `Unicode ${i}`,
      notes: Array(8).fill("測".repeat(4000)),
    });
    const content = (p.body?.result as { structuredContent: { confirmationToken?: string; error?: string } }).structuredContent;
    if (content.confirmationToken) {
      await callB("confirm_save_project_draft", { confirmationToken: content.confirmationToken, confirm: true });
    } else {
      assert.equal(content.error, "workspace_too_large");
    }
  }
  const wsB = (await store.getWorkspace(userB.id)).state;
  assert.ok(serializedWorkspaceBytes(wsB) <= MAX_SYNC_WORKSPACE_BYTES);
  assert.equal(wsB.creativeProjects?.length, 2);
});

test("isScopedLanHost allows only loopback and private RFC1918/.local hosts and rejects all public domains", () => {
  assert.equal(isScopedLanHost("http://127.0.0.1:4291/api/discover?q=math"), true);
  assert.equal(isScopedLanHost("http://localhost:3000/api/discover"), true);
  assert.equal(isScopedLanHost("http://192.168.1.127:4281/api/discover"), true);
  assert.equal(isScopedLanHost("http://10.0.0.5:4281/api/discover"), true);
  assert.equal(isScopedLanHost("http://172.16.4.8:4281/api/discover"), true);
  assert.equal(isScopedLanHost("http://opensorts.local:4281/api/discover"), true);

  assert.equal(isScopedLanHost("https://opensorts.example.com/api/discover"), false);
  assert.equal(isScopedLanHost("https://172.32.0.1/api/discover"), false);
  assert.equal(isScopedLanHost("https://8.8.8.8/api/discover"), false);
  assert.equal(isScopedLanHost("https://localhost.attacker.com/api/discover"), false);
  assert.equal(isScopedLanHost("https://192.168.1.127.nip.io/api/discover"), false);
});

test("public project attribution omits private account data", async () => {
  const { parseAccountProfile, projectAuthor } = await import("../lib/account-profile.ts");
  const profile = parseAccountProfile({
    visibility: "public",
    displayName: "  Creator  ",
    avatarUrl: "https://example.com/avatar.png",
    email: "private@example.com",
    ownerId: "private-owner-id",
  });
  assert.ok(profile);
  assert.deepEqual(projectAuthor(JSON.stringify(profile), "published-card"), {
    displayName: "Creator",
    avatarUrl: "https://example.com/avatar.png",
    profileUrl: "/api/profile?projectId=published-card",
  });
  assert.equal(projectAuthor(JSON.stringify({ ...profile, visibility: "private" }), "published-card"), undefined);
  for (const avatarUrl of ["javascript:alert(1)", "https://127.0.0.1/avatar", "https://host.local/avatar"]) {
    assert.equal(parseAccountProfile({ visibility: "public", avatarUrl }), null);
  }
});
