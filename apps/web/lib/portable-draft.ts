import { catalog, type Project } from "./catalog.ts";
import { createLocalUuid, createPrefixedId } from "./id.ts";
import type {
  CreativeProject,
  Message,
  PlanItem,
  ResearchPrompt,
  WorkspaceState,
} from "./workspace.ts";
import {
  MAX_CREATIVE_PROJECTS,
  checkWorkspaceLimits,
  prepareStateForCloudSync,
  type WorkspaceLimitError,
} from "./workspace-extensions.ts";

export const PORTABLE_DRAFT_VERSION = 1;

export type PortableDraftInput = {
  title: string;
  notes?: string[];
  guidelines?: string;
  preferences?: string;
  parameters?: string;
  goals?: Array<{ text: string; note?: string; done?: boolean }>;
  milestones?: Array<{ text: string; note?: string; done?: boolean }>;
  requestedResearch?: string[];
  researchAutoStartOptIn?: boolean;
  sourceIds?: string[];
};

export type NormalizedPortableDraft = {
  version: 1;
  kind: "opensorts-project-draft";
  title: string;
  notes: string[];
  guidelines: string;
  preferences: string;
  parameters: string;
  goals: Array<{ text: string; note?: string; done: boolean }>;
  milestones: Array<{ text: string; note?: string; done: boolean }>;
  requestedResearch: string[];
  researchAutoStartOptIn: boolean;
  sourceIds: string[];
};

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\u0000/g, "").trim().slice(0, maxLen);
}

function cleanChecklist(
  raw: unknown,
  maxItems: number,
): Array<{ text: string; note?: string; done: boolean }> {
  if (!Array.isArray(raw)) return [];
  const out: Array<{ text: string; note?: string; done: boolean }> = [];
  for (const item of raw.slice(0, maxItems)) {
    if (typeof item === "string") {
      const text = cleanText(item, 320);
      if (text) out.push({ text, done: false });
      continue;
    }
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const text = cleanText(obj.text ?? obj.title, 320);
    if (!text) continue;
    const note = cleanText(obj.note ?? obj.description, 500);
    out.push({
      text,
      ...(note ? { note } : {}),
      done: obj.done === true,
    });
  }
  return out;
}

/**
 * Validates and normalizes an untrusted brainstorm/portable draft payload.
 * Zero-source drafts (`sourceIds: []`) are explicitly valid and supported.
 * Only known catalog or existing-workspace project IDs are attached so untrusted
 * drafts cannot smuggle arbitrary external links into a user's workspace.
 */
export function normalizePortableDraft(
  raw: unknown,
  allowedProjects: Project[] = catalog,
): { ok: true; draft: NormalizedPortableDraft; ignoredSourceIds: string[] } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "Draft payload must be a JSON object." };
  }
  const obj = raw as Record<string, unknown>;
  const title = cleanText(obj.title, 120);
  if (!title) {
    return { ok: false, error: "A non-empty project title is required." };
  }

  const rawNotes = Array.isArray(obj.notes)
    ? obj.notes
    : typeof obj.note === "string"
      ? [obj.note]
      : [];
  const notes = rawNotes
    .slice(0, 40)
    .map((entry) => cleanText(entry, 4000))
    .filter(Boolean);

  const rawResearch = Array.isArray(obj.requestedResearch)
    ? obj.requestedResearch
    : [];
  const requestedResearch = rawResearch
    .slice(0, 30)
    .map((entry) =>
      typeof entry === "string"
        ? cleanText(entry, 1200)
        : entry && typeof entry === "object"
          ? cleanText((entry as Record<string, unknown>).prompt, 1200)
          : "",
    )
    .filter(Boolean);

  const validIds = new Set(allowedProjects.map((p) => p.id));
  const rawSourceIds = Array.isArray(obj.sourceIds) ? obj.sourceIds : [];
  const sourceIds: string[] = [];
  const ignoredSourceIds: string[] = [];
  for (const id of rawSourceIds.slice(0, 25)) {
    if (typeof id !== "string") continue;
    const cleanId = id.trim().slice(0, 120);
    if (!cleanId) continue;
    if (validIds.has(cleanId)) {
      if (!sourceIds.includes(cleanId)) sourceIds.push(cleanId);
    } else {
      ignoredSourceIds.push(cleanId);
    }
  }

  return {
    ok: true,
    draft: {
      version: PORTABLE_DRAFT_VERSION,
      kind: "opensorts-project-draft",
      title,
      notes,
      guidelines: cleanText(obj.guidelines, 2000),
      preferences: cleanText(obj.preferences, 2000),
      parameters: cleanText(obj.parameters, 2000),
      goals: cleanChecklist(obj.goals, 50),
      milestones: cleanChecklist(obj.milestones, 50),
      requestedResearch,
      researchAutoStartOptIn: obj.researchAutoStartOptIn === true,
      sourceIds,
    },
    ignoredSourceIds,
  };
}

export function parsePortableDraftJson(
  rawJson: string,
  allowedProjects: Project[] = catalog,
): ReturnType<typeof normalizePortableDraft> {
  if (!rawJson || rawJson.length > 128 * 1024) {
    return {
      ok: false,
      error: "Draft JSON is empty or exceeds the 128 KiB safety limit.",
    };
  }
  try {
    const parsed = JSON.parse(rawJson) as unknown;
    return normalizePortableDraft(parsed, allowedProjects);
  } catch {
    return { ok: false, error: "Could not parse draft JSON. Check syntax and try again." };
  }
}

/**
 * Materializes a normalized private draft into a private CreativeProject record
 * (never sets `publishedCardId` or exposes private notes/research publicly).
 */
export function buildCreativeProjectFromDraft(
  draft: NormalizedPortableDraft,
  now = new Date().toISOString(),
): CreativeProject {
  const messages: Message[] = draft.notes.map((text) => ({
    id: createLocalUuid(),
    role: "user",
    text,
    createdAt: now,
  }));
  const goals: PlanItem[] = draft.goals.map((g) => ({
    id: createPrefixedId("goal", 10),
    text: g.text,
    done: g.done,
    ...(g.note ? { note: g.note } : {}),
    createdAt: now,
  }));
  const milestones: PlanItem[] = draft.milestones.map((m) => ({
    id: createPrefixedId("milestone", 10),
    text: m.text,
    done: m.done,
    ...(m.note ? { note: m.note } : {}),
    createdAt: now,
  }));
  const requestedResearch: ResearchPrompt[] = draft.requestedResearch.map(
    (prompt) => ({
      id: createPrefixedId("res", 10),
      prompt,
      createdAt: now,
    }),
  );

  return {
    id: createPrefixedId("cp", 12),
    title: draft.title,
    selected: [...draft.sourceIds],
    messages,
    guidelines: draft.guidelines,
    preferences: draft.preferences,
    parameters: draft.parameters,
    goals,
    milestones,
    requestedResearch,
    instructAgentToBegin: draft.researchAutoStartOptIn,
    createdAt: now,
    updatedAt: now,
    revision: 1,
  };
}

/**
 * Adds a newly confirmed private draft into a WorkspaceState without overwriting
 * unrelated boards, evicting existing saved projects, exceeding the shared
 * 256 KiB UTF-8 sync cap, or leaking local-only blobs.
 */
export function appendPrivateDraftToWorkspace(
  state: WorkspaceState,
  draft: NormalizedPortableDraft,
  options: { openOnBoard?: boolean; now?: string; projectId?: string } = {},
): {
  state: WorkspaceState;
  project: CreativeProject;
  limitExceeded?: WorkspaceLimitError;
  message?: string;
} {
  const now = options.now ?? new Date().toISOString();
  const project = buildCreativeProjectFromDraft(draft, now);
  if (options.projectId) project.id = options.projectId;
  const existing = state.creativeProjects ?? [];
  const isUpdate = existing.some((item) => item.id === project.id);

  if (!isUpdate && existing.length >= MAX_CREATIVE_PROJECTS) {
    return {
      state,
      project,
      limitExceeded: "project_limit_reached",
      message: `This workspace already has ${MAX_CREATIVE_PROJECTS} saved Creative Projects (the maximum). Export or delete one before saving another.`,
    };
  }

  const nextCreativeProjects = isUpdate
    ? existing.map((item) => (item.id === project.id ? project : item))
    : [project, ...existing];

  let nextDeleted = state.deletedCreativeProjects;
  if (nextDeleted && project.id in nextDeleted) {
    const copy = { ...nextDeleted };
    delete copy[project.id];
    nextDeleted = Object.keys(copy).length ? copy : undefined;
  }

  const nextState: WorkspaceState = {
    ...state,
    creativeProjects: nextCreativeProjects,
    deletedCreativeProjects: nextDeleted,
    ...(options.openOnBoard
      ? {
          selected: [...project.selected],
          messages: [...project.messages],
          board: {
            title: project.title,
            guidelines: project.guidelines,
            preferences: project.preferences,
            parameters: project.parameters,
            goals: [...project.goals],
            milestones: [...project.milestones],
            requestedResearch: [...project.requestedResearch],
            instructAgentToBegin: project.instructAgentToBegin,
            linkedProjectId: project.id,
            updatedAt: now,
          },
        }
      : {}),
  };

  const prepared = prepareStateForCloudSync(nextState);
  const limit = checkWorkspaceLimits(prepared);
  if (!limit.ok) {
    return {
      state,
      project,
      limitExceeded: limit.error,
      message: limit.message,
    };
  }

  return {
    state: prepared,
    project,
  };
}

/**
 * Exports an existing CreativeProject as a portable draft JSON object
 * (strips internal IDs/credentials; keeps user's title, notes, guidelines, goals,
 * milestones, research, and source IDs).
 */
export function creativeProjectToPortableDraft(
  project: CreativeProject,
): NormalizedPortableDraft {
  return {
    version: PORTABLE_DRAFT_VERSION,
    kind: "opensorts-project-draft",
    title: project.title,
    notes: project.messages
      .filter((m) => m.role === "user")
      .map((m) => m.text),
    guidelines: project.guidelines ?? "",
    preferences: project.preferences ?? "",
    parameters: project.parameters ?? "",
    goals: project.goals.map((g) => ({
      text: g.text,
      ...(g.note ? { note: g.note } : {}),
      done: g.done,
    })),
    milestones: project.milestones.map((m) => ({
      text: m.text,
      ...(m.note ? { note: m.note } : {}),
      done: m.done,
    })),
    requestedResearch: project.requestedResearch.map((r) => r.prompt),
    researchAutoStartOptIn: Boolean(project.instructAgentToBegin),
    sourceIds: [...project.selected],
  };
}
