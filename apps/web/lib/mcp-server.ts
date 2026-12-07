import { curatedCatalog, type Project } from "./catalog.ts";
import {
  MAX_CREATIVE_PROJECTS,
  MAX_SYNC_WORKSPACE_BYTES,
  allProjects,
  initialState,
  readState,
  type CreativeProject,
  type WorkspaceLimitError,
  type WorkspaceState,
} from "./workspace.ts";
import { buildCreativeProjectBrief } from "./workspace-handoff.ts";
import {
  appendPrivateDraftToWorkspace,
  normalizePortableDraft,
  type NormalizedPortableDraft,
} from "./portable-draft.ts";

export const MCP_PROTOCOL_VERSION = "2025-03-26";
export const MCP_SERVER_INFO = {
  name: "opensorts-private-mcp",
  version: "0.1.0",
};

const DRAFT_CONFIRMATION_TTL_MS = 15 * 60 * 1000;
const MAX_PREVIEW_SUGGESTIONS = 5;

export type McpActor = {
  id: string;
  label: string;
};

export type PendingDraftRecord = {
  token: string;
  ownerId: string;
  idempotencyKey: string;
  draft: NormalizedPortableDraft;
  expiresAt: number;
  createdAt: string;
};

export type IdempotentSaveRecord = {
  ownerId: string;
  idempotencyKey: string;
  projectId: string;
  projectTitle: string;
  createdAt: string;
};

export type McpWorkspaceStore = {
  getWorkspace(ownerId: string): Promise<{ revision: number; state: WorkspaceState; unreadable?: true }>;
  saveWorkspace(
    ownerId: string,
    expectedRevision: number,
    nextState: WorkspaceState,
  ): Promise<
    | { ok: true; revision: number }
    | { ok: false; conflict?: true; error?: WorkspaceLimitError; message?: string }
  >;
  putPendingDraft(record: PendingDraftRecord): Promise<void>;
  consumePendingDraft(
    token: string,
    ownerId: string,
    nowMs: number,
  ): Promise<PendingDraftRecord | null>;
  getIdempotentSave(
    ownerId: string,
    idempotencyKey: string,
  ): Promise<IdempotentSaveRecord | null>;
  putIdempotentSave(record: IdempotentSaveRecord): Promise<void>;
};

export type McpToolDefinition = {
  name: string;
  description: string;
  annotations: {
    title: string;
    readOnlyHint: boolean;
    destructiveHint: boolean;
    idempotentHint: boolean;
    openWorldHint: boolean;
  };
  inputSchema: Record<string, unknown>;
};

export const mcpToolDefinitions: McpToolDefinition[] = [
  {
    name: "list_my_projects",
    description:
      "List only the signed-in user's private saved Creative Projects in OpenSorts, including source counts, goal/milestone progress, and pending research counts.",
    annotations: {
      title: "List my OpenSorts projects",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 60,
          description: "Maximum number of saved projects to return (default 20).",
        },
      },
    },
  },
  {
    name: "get_my_project",
    description:
      "Read one authorized OpenSorts Creative Project owned by the signed-in user, including original notes, guidelines, goals, milestones, attached sources, and pending requested research.",
    annotations: {
      title: "Read my OpenSorts project",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["projectId"],
      properties: {
        projectId: {
          type: "string",
          minLength: 1,
          maxLength: 120,
          description: "The Creative Project ID from list_my_projects.",
        },
        includeMarkdownBrief: {
          type: "boolean",
          description: "Include a portable Markdown export preview of this project.",
        },
      },
    },
  },
  {
    name: "suggest_sources_by_keyword",
    description:
      "Search the vetted public OpenSorts catalog by keyword and return source suggestions for user review. Does not attach anything automatically.",
    annotations: {
      title: "Suggest open-source projects by keyword",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["query"],
      properties: {
        query: {
          type: "string",
          minLength: 1,
          maxLength: 120,
          description: "Keywords describing what the user wants to make or solve.",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 10,
          description: "Maximum suggestions to return (default 5).",
        },
      },
    },
  },
  {
    name: "preview_project_draft",
    description:
      "Create a temporary private draft preview and issue a short-lived confirmation token. The preview does not change the workspace.",
    annotations: {
      title: "Preview private project draft",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["title"],
      properties: {
        title: { type: "string", minLength: 1, maxLength: 120 },
        notes: {
          type: "array",
          maxItems: 40,
          items: { type: "string", maxLength: 4000 },
          description: "Original brainstorm notes preserved verbatim.",
        },
        guidelines: { type: "string", maxLength: 2000 },
        preferences: { type: "string", maxLength: 2000 },
        parameters: { type: "string", maxLength: 2000 },
        goals: {
          type: "array",
          maxItems: 50,
          items: {
            type: "object",
            required: ["text"],
            properties: {
              text: { type: "string", maxLength: 320 },
              note: { type: "string", maxLength: 500 },
            },
          },
        },
        milestones: {
          type: "array",
          maxItems: 50,
          items: {
            type: "object",
            required: ["text"],
            properties: {
              text: { type: "string", maxLength: 320 },
              note: { type: "string", maxLength: 500 },
            },
          },
        },
        requestedResearch: {
          type: "array",
          maxItems: 30,
          items: { type: "string", maxLength: 1200 },
        },
        researchAutoStartOptIn: { type: "boolean" },
        sourceIds: {
          type: "array",
          maxItems: 25,
          items: { type: "string", maxLength: 120 },
          description: "Optional vetted catalog project IDs to attach; omit or pass [] for a zero-source draft.",
        },
        suggestKeywords: {
          type: "string",
          maxLength: 120,
          description: "Optional keywords to return candidate sources for user review without attaching them.",
        },
        idempotencyKey: {
          type: "string",
          maxLength: 120,
          description: "Optional client deduplication key to prevent duplicate saves.",
        },
      },
    },
  },
  {
    name: "confirm_save_project_draft",
    description:
      "Save a previously previewed private project draft into the signed-in user's OpenSorts account. Requires explicit user confirmation (confirm: true) and a valid confirmationToken from preview_project_draft.",
    annotations: {
      title: "Confirm & save private project draft",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["confirmationToken", "confirm"],
      properties: {
        confirmationToken: { type: "string", minLength: 16, maxLength: 128 },
        confirm: {
          type: "boolean",
          description: "Must be true after the user has reviewed and approved the draft preview.",
        },
      },
    },
  },
];

function generateSecureToken(): string {
  const bytes = new Uint8Array(24);
  // Confirmation tokens authorize writes, so never fall back to Math.random.
  if (typeof globalThis.crypto?.getRandomValues !== "function") {
    throw new Error("A secure random source is required to issue confirmation tokens.");
  }
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function stableHashHex(input: string): string {
  // Deterministic 64-bit FNV-1a pair for non-cryptographic idempotency keys
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x01000193);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0).toString(16).padStart(8, "0")}`;
}

function searchVettedCatalogStrictly(query: string, limit: number): Project[] {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9+.#-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
  if (!tokens.length) return [];

  const scored: Array<{ project: Project; score: number }> = [];
  for (const project of curatedCatalog) {
    const haystack = [
      project.name,
      project.title,
      project.description,
      project.category,
      ...(project.keywords ?? []),
      ...(project.replaces ?? []),
    ]
      .join(" ")
      .toLowerCase();
    let score = 0;
    for (const token of tokens) {
      if (project.name.toLowerCase().includes(token)) score += 4;
      else if (haystack.includes(token)) score += 2;
    }
    if (score > 0) {
      scored.push({ project, score });
    }
  }
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.project);
}

function summarizeSource(p: Project) {
  return {
    id: p.id,
    name: p.name,
    title: p.title,
    description: p.description,
    category: p.category,
    license: p.license ?? "Unknown — check at source",
    sourceUrl: p.source,
    origin: p.origin,
  };
}

function summarizeCreativeProject(cp: CreativeProject) {
  return {
    id: cp.id,
    title: cp.title,
    updatedAt: cp.updatedAt,
    createdAt: cp.createdAt,
    visibility: cp.publishedCardId ? "published-card-linked" : "private",
    sourceCount: cp.selected.length,
    noteCount: cp.messages.filter((m) => m.role === "user").length,
    goalsDone: cp.goals.filter((g) => g.done).length,
    goalsTotal: cp.goals.length,
    milestonesDone: cp.milestones.filter((m) => m.done).length,
    milestonesTotal: cp.milestones.length,
    pendingResearchCount: cp.requestedResearch.length,
    linkedOutcomeRepoUrl: cp.linkedOutcomeRepo?.source ?? null,
  };
}

function toolResult(structured: Record<string, unknown>, isError = false) {
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(structured, null, 2),
      },
    ],
    structuredContent: structured,
    ...(isError ? { isError: true } : {}),
  };
}

export async function executeMcpToolCall(options: {
  store: McpWorkspaceStore;
  actor: McpActor;
  name: string;
  args: Record<string, unknown>;
  nowMs?: number;
}) {
  const { store, actor, name, args } = options;
  const nowMs = options.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();

  if (name === "list_my_projects") {
    const rawLimit = typeof args.limit === "number" ? Math.floor(args.limit) : 20;
    const limit = Math.max(1, Math.min(60, Number.isFinite(rawLimit) ? rawLimit : 20));
    const { state, unreadable } = await store.getWorkspace(actor.id);
    if (unreadable) return toolResult({ error: "workspace_unreadable", written: false }, true);
    const items = (state.creativeProjects ?? []).slice(0, limit).map(summarizeCreativeProject);
    return toolResult({
      accountScoped: true,
      totalProjects: (state.creativeProjects ?? []).length,
      projects: items,
      message:
        items.length === 0
          ? "You have no saved Creative Projects synced to this account yet."
          : `Found ${items.length} saved project${items.length === 1 ? "" : "s"} for your account.`,
    });
  }

  if (name === "get_my_project") {
    const projectId = typeof args.projectId === "string" ? args.projectId.trim().slice(0, 120) : "";
    if (!projectId) {
      return toolResult({ error: "projectId is required." }, true);
    }
    const { state, unreadable } = await store.getWorkspace(actor.id);
    if (unreadable) return toolResult({ error: "workspace_unreadable", written: false }, true);
    const project = (state.creativeProjects ?? []).find((cp) => cp.id === projectId);
    if (!project) {
      return toolResult(
        {
          error: "not_found",
          message: "No matching project was found in your OpenSorts account.",
        },
        true,
      );
    }
    const knownProjects = allProjects(state);
    const attachedSources = project.selected
      .map((id) => knownProjects.find((p) => p.id === id))
      .filter((p): p is Project => Boolean(p))
      .map(summarizeSource);

    const includeMarkdownBrief = args.includeMarkdownBrief === true;
    const markdownBrief = includeMarkdownBrief
      ? buildCreativeProjectBrief(project, knownProjects)
      : undefined;

    return toolResult({
      accountScoped: true,
      project: {
        id: project.id,
        title: project.title,
        visibility: project.publishedCardId ? "published-card-linked" : "private",
        createdAt: project.createdAt,
        updatedAt: project.updatedAt,
        notes: project.messages
          .filter((m) => m.role === "user")
          .map((m) => ({ text: m.text, createdAt: m.createdAt ?? null })),
        guidelines: project.guidelines,
        preferences: project.preferences,
        parameters: project.parameters,
        goals: project.goals,
        milestones: project.milestones,
        requestedResearch: project.requestedResearch,
        researchAutoStartOptIn: Boolean(project.instructAgentToBegin),
        sources: attachedSources,
        linkedOutcomeRepo: project.linkedOutcomeRepo ?? null,
      },
      ...(markdownBrief ? { markdownBrief } : {}),
    });
  }

  if (name === "suggest_sources_by_keyword") {
    const query = typeof args.query === "string" ? args.query.trim().slice(0, 120) : "";
    if (!query) {
      return toolResult({ error: "query is required." }, true);
    }
    const rawLimit = typeof args.limit === "number" ? Math.floor(args.limit) : MAX_PREVIEW_SUGGESTIONS;
    const limit = Math.max(1, Math.min(10, Number.isFinite(rawLimit) ? rawLimit : MAX_PREVIEW_SUGGESTIONS));
    const matches = searchVettedCatalogStrictly(query, limit).map(summarizeSource);
    return toolResult({
      query,
      reviewOnly: true,
      attachedAutomatically: false,
      suggestions: matches,
      message:
        matches.length === 0
          ? `No vetted catalog matches found for “${query}”. You can still save a zero-source project draft and add sources later in OpenSorts.`
          : `Found ${matches.length} vetted catalog suggestion${matches.length === 1 ? "" : "s"} for user review.`,
    });
  }

  if (name === "preview_project_draft") {
    const { state, unreadable } = await store.getWorkspace(actor.id);
    if (unreadable) return toolResult({ error: "workspace_unreadable", written: false }, true);
    const allowedProjects = allProjects(state);
    const normalized = normalizePortableDraft(args, allowedProjects);
    if (!normalized.ok) {
      return toolResult({ error: "invalid_draft", message: normalized.error }, true);
    }

    const { draft, ignoredSourceIds } = normalized;
    const precheck = appendPrivateDraftToWorkspace(state, draft, {
      openOnBoard: false,
      now: nowIso,
    });
    if (precheck.limitExceeded) {
      return toolResult(
        {
          error: precheck.limitExceeded,
          written: false,
          message: precheck.message,
        },
        true,
      );
    }

    const clientIdempotency =
      typeof args.idempotencyKey === "string" && args.idempotencyKey.trim()
        ? args.idempotencyKey.trim().slice(0, 120)
        : `auto-${stableHashHex(`${actor.id}:${JSON.stringify(draft)}`)}`;

    const suggestKeywords =
      typeof args.suggestKeywords === "string" ? args.suggestKeywords.trim().slice(0, 120) : "";
    const suggestedSourcesForReview = suggestKeywords
      ? searchVettedCatalogStrictly(suggestKeywords, MAX_PREVIEW_SUGGESTIONS + draft.sourceIds.length)
          .filter((p) => !draft.sourceIds.includes(p.id))
          .slice(0, MAX_PREVIEW_SUGGESTIONS)
          .map(summarizeSource)
      : [];

    const attachedSources = draft.sourceIds
      .map((id) => allowedProjects.find((p) => p.id === id))
      .filter((p): p is Project => Boolean(p))
      .map(summarizeSource);

    const token = generateSecureToken();
    const expiresAt = nowMs + DRAFT_CONFIRMATION_TTL_MS;

    await store.putPendingDraft({
      token,
      ownerId: actor.id,
      idempotencyKey: clientIdempotency,
      draft,
      expiresAt,
      createdAt: nowIso,
    });

    return toolResult({
      status: "preview_only",
      written: false,
      requiresUserConfirmation: true,
      visibility: "private",
      confirmationToken: token,
      expiresAt: new Date(expiresAt).toISOString(),
      idempotencyKey: clientIdempotency,
      draftSummary: {
        title: draft.title,
        isZeroSourceDraft: attachedSources.length === 0,
        noteCount: draft.notes.length,
        goalCount: draft.goals.length,
        milestoneCount: draft.milestones.length,
        requestedResearchCount: draft.requestedResearch.length,
        attachedSources,
        ...(ignoredSourceIds.length ? { ignoredUnknownSourceIds: ignoredSourceIds } : {}),
      },
      suggestedSourcesForReview,
      portableDraftJson: draft,
      nextStep:
        "Show this preview to the user. Only after they explicitly confirm, call confirm_save_project_draft with confirmationToken and confirm: true.",
    });
  }

  if (name === "confirm_save_project_draft") {
    if (args.confirm !== true) {
      return toolResult(
        {
          error: "confirmation_required",
          written: false,
          message:
            "Draft was not saved because confirm: true was not provided. Ask the user to confirm the preview first.",
        },
        true,
      );
    }
    const token =
      typeof args.confirmationToken === "string"
        ? args.confirmationToken.trim().slice(0, 128)
        : "";
    if (!token) {
      return toolResult(
        {
          error: "missing_confirmation_token",
          written: false,
          message: "A confirmationToken from preview_project_draft is required.",
        },
        true,
      );
    }

    const pending = await store.consumePendingDraft(token, actor.id, nowMs);
    if (!pending) {
      return toolResult(
        {
          error: "invalid_or_expired_confirmation",
          written: false,
          message:
            "This confirmation token is invalid, expired, already used, or belongs to another account. Call preview_project_draft again.",
        },
        true,
      );
    }

    // Duplicate-submission protection scoped strictly to actor.id
    const existing = await store.getIdempotentSave(actor.id, pending.idempotencyKey);
    if (existing) {
      return toolResult({
        status: "already_saved",
        duplicatePrevented: true,
        visibility: "private",
        project: {
          id: existing.projectId,
          title: existing.projectTitle,
          createdAt: existing.createdAt,
        },
        message: `Draft “${existing.projectTitle}” was already saved; duplicate creation was prevented.`,
      });
    }

    // Persist the idempotency identity in the same compare-and-swap as the draft.
    // Concurrent confirmations can then find the winning save before its receipt is written.
    const digest = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(JSON.stringify([actor.id, pending.idempotencyKey])),
    );
    const projectId = "cp-" + Array.from(new Uint8Array(digest).subarray(0, 16), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");

    // Optimistic concurrency retry loop against workspace_sync
    for (let attempt = 0; attempt < 3; attempt++) {
      const current = await store.getWorkspace(actor.id);
      if (current.unreadable) return toolResult({ error: "workspace_unreadable", written: false }, true);
      const alreadySaved = current.state.creativeProjects?.find((project) => project.id === projectId);
      if (alreadySaved) {
        return toolResult({
          status: "already_saved",
          duplicatePrevented: true,
          visibility: "private",
          project: summarizeCreativeProject(alreadySaved),
        });
      }
      const applied = appendPrivateDraftToWorkspace(
        current.state,
        pending.draft,
        { openOnBoard: false, now: nowIso, projectId },
      );
      if (applied.limitExceeded) {
        return toolResult(
          {
            error: applied.limitExceeded,
            written: false,
            message: applied.message,
          },
          true,
        );
      }
      const { state: nextState, project } = applied;
      const saved = await store.saveWorkspace(actor.id, current.revision, nextState);
      if (saved.ok) {
        await store.putIdempotentSave({
          ownerId: actor.id,
          idempotencyKey: pending.idempotencyKey,
          projectId: project.id,
          projectTitle: project.title,
          createdAt: nowIso,
        });
        return toolResult({
          status: "saved",
          written: true,
          duplicatePrevented: false,
          visibility: "private",
          revision: saved.revision,
          project: summarizeCreativeProject(project),
          message: `Saved private project draft “${project.title}” (${project.selected.length} source${project.selected.length === 1 ? "" : "s"}) to your OpenSorts account.`,
        });
      }
      if (saved.error) {
        return toolResult(
          {
            error: saved.error,
            written: false,
            message: saved.message ?? "Workspace limit reached; existing projects were preserved.",
          },
          true,
        );
      }
    }

    return toolResult(
      {
        error: "sync_conflict",
        written: false,
        message: "Workspace changed concurrently; please retry preview and confirmation.",
      },
      true,
    );
  }

  return toolResult({ error: "unknown_tool", message: `Unknown tool: ${name}` }, true);
}

export type JsonRpcRequest = {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
};

export type McpHttpResult = {
  status: number;
  body: Record<string, unknown> | null;
  requireAuth?: boolean;
};

/**
 * Pure JSON-RPC 2.0 Streamable HTTP dispatcher for OpenSorts MCP.
 * - `initialize`, `notifications/initialized`, `ping`, and `tools/list` return static
 *   capabilities (zero user data).
 * - Every `tools/call` strictly requires a verified `actor` (`status: 401` otherwise).
 */
export async function handleMcpJsonRpc(options: {
  payload: unknown;
  actor: McpActor | null;
  store: McpWorkspaceStore;
  nowMs?: number;
}): Promise<McpHttpResult> {
  const { payload, actor, store, nowMs } = options;
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return {
      status: 400,
      body: {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32600, message: "Invalid JSON-RPC request object." },
      },
    };
  }

  const req = payload as JsonRpcRequest;
  const id = req.id !== undefined ? req.id : null;
  const method = typeof req.method === "string" ? req.method : "";

  if (req.jsonrpc !== "2.0" || !method) {
    return {
      status: 400,
      body: {
        jsonrpc: "2.0",
        id,
        error: { code: -32600, message: "Expected jsonrpc '2.0' and a method." },
      },
    };
  }

  if (method === "notifications/initialized") {
    return { status: 202, body: null };
  }

  if (method === "ping") {
    return { status: 200, body: { jsonrpc: "2.0", id, result: {} } };
  }

  if (method === "initialize") {
    return {
      status: 200,
      body: {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: MCP_PROTOCOL_VERSION,
          capabilities: {
            tools: { listChanged: false },
          },
          serverInfo: MCP_SERVER_INFO,
        },
      },
    };
  }

  if (method === "tools/list") {
    return {
      status: 200,
      body: {
        jsonrpc: "2.0",
        id,
        result: { tools: mcpToolDefinitions },
      },
    };
  }

  if (method === "tools/call") {
    if (!actor) {
      return {
        status: 401,
        requireAuth: true,
        body: {
          jsonrpc: "2.0",
          id,
          error: {
            code: -32001,
            message: "Authorization required. Sign in with your OpenSorts account.",
          },
        },
      };
    }
    const params =
      req.params && typeof req.params === "object" && !Array.isArray(req.params)
        ? req.params
        : {};
    const toolName = typeof params.name === "string" ? params.name : "";
    const toolArgs =
      params.arguments &&
      typeof params.arguments === "object" &&
      !Array.isArray(params.arguments)
        ? (params.arguments as Record<string, unknown>)
        : {};

    if (!toolName) {
      return {
        status: 400,
        body: {
          jsonrpc: "2.0",
          id,
          error: { code: -32602, message: "Tool name is required." },
        },
      };
    }

    const result = await executeMcpToolCall({
      store,
      actor,
      name: toolName,
      args: toolArgs,
      nowMs,
    });
    return {
      status: 200,
      body: { jsonrpc: "2.0", id, result },
    };
  }

  return {
    status: 404,
    body: {
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    },
  };
}

function validatePersistedWorkspace(
  nextState: WorkspaceState,
):
  | { ok: true; payload: string }
  | { ok: false; error: WorkspaceLimitError; message: string } {
  const projectCount = nextState.creativeProjects?.length ?? 0;
  if (projectCount > MAX_CREATIVE_PROJECTS) {
    return {
      ok: false,
      error: "project_limit_reached",
      message: `This workspace already has ${MAX_CREATIVE_PROJECTS} saved Creative Projects (the maximum). Export or delete one before saving another.`,
    };
  }
  const payload = JSON.stringify(nextState);
  const bytes = new TextEncoder().encode(payload).byteLength;
  if (bytes > MAX_SYNC_WORKSPACE_BYTES) {
    return {
      ok: false,
      error: "workspace_too_large",
      message: `This workspace (${Math.ceil(bytes / 1024)} KiB) exceeds the ${MAX_SYNC_WORKSPACE_BYTES / 1024} KiB cloud sync limit. Trim notes or export and remove an older board first.`,
    };
  }
  return { ok: true, payload };
}

/**
 * Isolated in-memory store for unit & defensive security regression testing.
 */
export function createMemoryMcpStore(
  initialWorkspaces: Record<string, { revision: number; state: WorkspaceState }> = {},
): McpWorkspaceStore {
  const workspaces = new Map<string, { revision: number; state: WorkspaceState }>(
    Object.entries(initialWorkspaces),
  );
  const pending = new Map<string, PendingDraftRecord>();
  const idempotency = new Map<string, IdempotentSaveRecord>();

  return {
    async getWorkspace(ownerId) {
      const existing = workspaces.get(ownerId);
      if (!existing) return { revision: 0, state: initialState };
      return { revision: existing.revision, state: existing.state };
    },
    async saveWorkspace(ownerId, expectedRevision, nextState) {
      const validated = validatePersistedWorkspace(nextState);
      if (!validated.ok) return validated;
      const current = workspaces.get(ownerId)?.revision ?? 0;
      if (current !== expectedRevision) return { ok: false, conflict: true };
      const nextRevision = current + 1;
      workspaces.set(ownerId, { revision: nextRevision, state: nextState });
      return { ok: true, revision: nextRevision };
    },
    async putPendingDraft(record) {
      pending.set(record.token, record);
    },
    async consumePendingDraft(token, ownerId, nowMs) {
      const record = pending.get(token);
      if (!record) return null;
      if (record.ownerId !== ownerId) return null;
      pending.delete(token);
      if (record.expiresAt < nowMs) return null;
      return record;
    },
    async getIdempotentSave(ownerId, idempotencyKey) {
      return idempotency.get(`${ownerId}::${idempotencyKey}`) ?? null;
    },
    async putIdempotentSave(record) {
      idempotency.set(`${record.ownerId}::${record.idempotencyKey}`, record);
    },
  };
}

type D1Prepared = {
  bind(...values: unknown[]): D1Prepared;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<unknown>;
};

export type D1Like = {
  prepare(query: string): D1Prepared;
};

/**
 * Cloudflare D1 production store reusing `workspace_sync` plus migration
 * `0006_mcp_draft_confirmations.sql`.
 */
export function createD1McpStore(db: D1Like): McpWorkspaceStore {
  return {
    async getWorkspace(ownerId) {
      const row = await db
        .prepare("SELECT revision, payload FROM workspace_sync WHERE owner_id = ?")
        .bind(ownerId)
        .first<{ revision: number; payload: string | null }>();
      if (!row || !row.payload) {
        return { revision: row?.revision ?? 0, state: initialState };
      }
      const parsed = readState(row.payload);
      return {
        revision: row.revision,
        state: parsed.state,
        ...(parsed.recovered ? { unreadable: true as const } : {}),
      };
    },

    async saveWorkspace(ownerId, expectedRevision, nextState) {
      const validated = validatePersistedWorkspace(nextState);
      if (!validated.ok) return validated;
      const payload = validated.payload;
      const changed =
        expectedRevision === 0
          ? await db
              .prepare(
                "INSERT INTO workspace_sync (owner_id, revision, payload) VALUES (?, 1, ?) ON CONFLICT(owner_id) DO NOTHING RETURNING revision",
              )
              .bind(ownerId, payload)
              .first<{ revision: number }>()
          : await db
              .prepare(
                "UPDATE workspace_sync SET revision = revision + 1, payload = ? WHERE owner_id = ? AND revision = ? RETURNING revision",
              )
              .bind(payload, ownerId, expectedRevision)
              .first<{ revision: number }>();
      if (!changed) return { ok: false, conflict: true };
      return { ok: true, revision: changed.revision };
    },

    async putPendingDraft(record) {
      // Drop this owner's expired drafts and keep only the newest few so the
      // table cannot grow without bound.
      await db
        .prepare("DELETE FROM mcp_pending_drafts WHERE owner_id = ? AND expires_at < ?")
        .bind(record.ownerId, Date.now())
        .run();
      await db
        .prepare(
          "DELETE FROM mcp_pending_drafts WHERE owner_id = ? AND token NOT IN (SELECT token FROM mcp_pending_drafts WHERE owner_id = ? ORDER BY created_at DESC LIMIT 19)",
        )
        .bind(record.ownerId, record.ownerId)
        .run();
      await db
        .prepare(
          "INSERT OR REPLACE INTO mcp_pending_drafts (token, owner_id, idempotency_key, draft_json, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        )
        .bind(
          record.token,
          record.ownerId,
          record.idempotencyKey,
          JSON.stringify(record.draft),
          record.expiresAt,
          record.createdAt,
        )
        .run();
    },

    async consumePendingDraft(token, ownerId, nowMs) {
      const row = await db
        .prepare(
          "DELETE FROM mcp_pending_drafts WHERE token = ? AND owner_id = ? RETURNING token, owner_id, idempotency_key, draft_json, expires_at, created_at",
        )
        .bind(token, ownerId)
        .first<{
          token: string;
          owner_id: string;
          idempotency_key: string;
          draft_json: string;
          expires_at: number;
          created_at: string;
        }>();
      if (!row || row.expires_at < nowMs) return null;
      try {
        const draft = JSON.parse(row.draft_json) as NormalizedPortableDraft;
        return {
          token: row.token,
          ownerId: row.owner_id,
          idempotencyKey: row.idempotency_key,
          draft,
          expiresAt: row.expires_at,
          createdAt: row.created_at,
        };
      } catch {
        return null;
      }
    },

    async getIdempotentSave(ownerId, idempotencyKey) {
      const row = await db
        .prepare(
          "SELECT owner_id, idempotency_key, project_id, project_title, created_at FROM mcp_idempotency WHERE owner_id = ? AND idempotency_key = ?",
        )
        .bind(ownerId, idempotencyKey)
        .first<{
          owner_id: string;
          idempotency_key: string;
          project_id: string;
          project_title: string;
          created_at: string;
        }>();
      if (!row) return null;
      return {
        ownerId: row.owner_id,
        idempotencyKey: row.idempotency_key,
        projectId: row.project_id,
        projectTitle: row.project_title,
        createdAt: row.created_at,
      };
    },

    async putIdempotentSave(record) {
      await db
        .prepare(
          "INSERT OR IGNORE INTO mcp_idempotency (owner_id, idempotency_key, project_id, project_title, created_at) VALUES (?, ?, ?, ?, ?)",
        )
        .bind(
          record.ownerId,
          record.idempotencyKey,
          record.projectId,
          record.projectTitle,
          record.createdAt,
        )
        .run();
    },
  };
}
