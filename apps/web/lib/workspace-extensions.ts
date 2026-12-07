import type { Project } from "./catalog.ts";
import { createPrefixedId } from "./id.ts";
import { annotateProject } from "./taxonomy.ts";
import { safeOfficialSiteUrl, safeThumbnailUrl } from "./thumbnails.ts";
import type { Message, WorkspaceState } from "./workspace.ts";
import {
  buildLicenseReportEntry,
  sanitizeLicensingReport,
  type BoardLicensingReport,
  type LicenseReportEntry,
} from "./licensing-report.ts";
import {
  sanitizeLinkedOutcomeRepo,
  type LinkedOutcomeRepo,
} from "./project-journey.ts";

export type { BoardLicensingReport, LicenseReportEntry, LinkedOutcomeRepo };

export const MAX_CREATIVE_PROJECTS = 60;
export const MAX_CONNECTED_PROJECTS = 60;
export const MAX_SYNC_WORKSPACE_BYTES = 256 * 1024;
export const MAX_DELETED_PROJECT_TOMBSTONES = 200;

export type WorkspaceLimitError = "project_limit_reached" | "workspace_too_large";

export type WorkspaceLimitCheck =
  | { ok: true; bytes: number; projectCount: number }
  | {
      ok: false;
      error: WorkspaceLimitError;
      message: string;
      bytes: number;
      projectCount: number;
    };

export function serializedWorkspaceBytes(state: WorkspaceState): number {
  const payload = JSON.stringify(prepareStateForCloudSync(state));
  return new TextEncoder().encode(payload).byteLength;
}

export function checkWorkspaceLimits(state: WorkspaceState): WorkspaceLimitCheck {
  const projectCount = state.creativeProjects?.length ?? 0;
  const bytes = serializedWorkspaceBytes(state);
  if (projectCount > MAX_CREATIVE_PROJECTS) {
    return {
      ok: false,
      error: "project_limit_reached",
      message: `This workspace already has ${MAX_CREATIVE_PROJECTS} saved Creative Projects (the maximum). Export or delete one before saving another.`,
      bytes,
      projectCount,
    };
  }
  if (bytes > MAX_SYNC_WORKSPACE_BYTES) {
    return {
      ok: false,
      error: "workspace_too_large",
      message: `This workspace (${Math.ceil(bytes / 1024)} KiB) exceeds the ${MAX_SYNC_WORKSPACE_BYTES / 1024} KiB cloud sync limit. Trim notes or export and remove an older board first.`,
      bytes,
      projectCount,
    };
  }
  return { ok: true, bytes, projectCount };
}

export function sanitizeDeletedCreativeProjects(
  raw: unknown,
): Record<string, string> | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const entries: Array<[string, string, number]> = [];
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const id = safeId(key, 120);
    if (!id || typeof value !== "string") continue;
    const ms = Date.parse(value);
    if (!Number.isFinite(ms)) continue;
    entries.push([id, new Date(ms).toISOString(), ms]);
  }
  if (!entries.length) return undefined;
  entries.sort((a, b) => b[2] - a[2]);
  const out: Record<string, string> = {};
  for (const [id, iso] of entries.slice(0, MAX_DELETED_PROJECT_TOMBSTONES)) {
    out[id] = iso;
  }
  return out;
}

function pruneDeletedTombstones(
  map: Record<string, string> | undefined,
): Record<string, string> | undefined {
  return sanitizeDeletedCreativeProjects(map);
}

function clearTombstone(
  map: Record<string, string> | undefined,
  projectId: string,
): Record<string, string> | undefined {
  if (!map || !(projectId in map)) return map;
  const copy = { ...map };
  delete copy[projectId];
  return Object.keys(copy).length ? copy : undefined;
}

export type SourceRole =
  | "inspiration"
  | "starting-point"
  | "design-reference"
  | "investigate";

export const SOURCE_ROLE_LABELS: Record<SourceRole, string> = {
  inspiration: "Inspiration",
  "starting-point": "Starting point",
  "design-reference": "Design reference",
  investigate: "Investigate",
};

export type SavedProjectNote = {
  why?: string;
  role?: SourceRole;
  updatedAt?: string;
};

export type PlanItem = {
  id: string;
  text: string;
  done: boolean;
  note?: string;
  createdAt: string;
  completedAt?: string;
};

export type ResearchPrompt = {
  id: string;
  prompt: string;
  createdAt: string;
};

export type BoardDetails = {
  linkedProjectId?: string | null;
  title?: string;
  guidelines?: string;
  preferences?: string;
  parameters?: string;
  goals?: PlanItem[];
  milestones?: PlanItem[];
  requestedResearch?: ResearchPrompt[];
  relatedProjectIds?: string[];
  instructAgentToBegin?: boolean;
  licensingReport?: BoardLicensingReport;
  linkedOutcomeRepo?: LinkedOutcomeRepo;
  publishedCardId?: string;
  publishedAt?: string;
  updatedAt?: string;
};

export type CreativeProject = {
  id: string;
  title: string;
  selected: string[];
  messages: Message[];
  connectedProjectId?: string;
  guidelines?: string;
  preferences?: string;
  parameters?: string;
  goals: PlanItem[];
  milestones: PlanItem[];
  requestedResearch: ResearchPrompt[];
  relatedProjectIds?: string[];
  instructAgentToBegin?: boolean;
  licensingReport?: BoardLicensingReport;
  linkedOutcomeRepo?: LinkedOutcomeRepo;
  publishedCardId?: string;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
  revision: number;
};

export type ConnectedProjectMedia = {
  id: string;
  url?: string;
  localBlobId?: string;
  caption?: string;
  kind?: "header" | "screenshot" | "media";
};

export type ConnectedProject = Project & {
  connected: true;
  forgeVisibility: "public" | "private";
  opensortsSharing: "private" | "shared";
  sharedCardId?: string;
  customDescription?: string;
  headerLocalBlobId?: string;
  additionalImages?: ConnectedProjectMedia[];
  upstreamSnapshot: {
    repo: string;
    source: string;
    description: string;
    importedAt: string;
  };
};

export type LibraryFolder = {
  id: string;
  name: string;
  itemIds: string[];
  updatedAt: string;
};

export type LibraryLayout = {
  viewMode: "grid" | "list";
  folderOrder: string[];
  folders: LibraryFolder[];
  rootOrder: string[];
};

const safeString = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const safeId = (value: unknown, max = 100) =>
  typeof value === "string" && /^[a-zA-Z0-9:._/-]{1,100}$/.test(value)
    ? value.slice(0, max)
    : null;

const safeIso = (value: unknown) =>
  typeof value === "string" && Number.isFinite(Date.parse(value))
    ? value.slice(0, 40)
    : new Date().toISOString();

const safeLocalBlobId = (value: unknown) =>
  typeof value === "string" && /^local-img-[a-zA-Z0-9-]{8,64}$/.test(value)
    ? value
    : undefined;

function safeRemoteImageUrl(value: unknown, homepage?: string): string | undefined {
  if (typeof value !== "string" || !value.trim()) return undefined;
  const trimmed = value.trim();
  const allowedHost = homepage
    ? (() => {
        try {
          return new URL(homepage).hostname.toLowerCase().replace(/^www\./, "");
        } catch {
          return undefined;
        }
      })()
    : undefined;
  const approved = safeThumbnailUrl(trimmed, { allowedHost });
  if (approved) return approved;
  // Also allow verified HTTPS images hosted on public domains (no localhost/private/credentials)
  const siteUrl = safeOfficialSiteUrl(trimmed);
  if (siteUrl && /\.(?:png|jpe?g|webp|gif|avif)(?:$|\?)/i.test(siteUrl)) {
    return siteUrl;
  }
  return undefined;
}

export function sanitizeSavedProjectNotes(
  raw: unknown,
  validProjectIds?: Set<string>,
): Record<string, SavedProjectNote> | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const out: Record<string, SavedProjectNote> = {};
  let count = 0;
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (count >= 200) break;
    const id = safeId(key, 120);
    if (!id || (validProjectIds && !validProjectIds.has(id))) continue;
    if (!value || typeof value !== "object" || Array.isArray(value)) continue;
    const obj = value as Record<string, unknown>;
    const why = safeString(obj.why, 280);
    const role =
      obj.role === "inspiration" ||
      obj.role === "starting-point" ||
      obj.role === "design-reference" ||
      obj.role === "investigate"
        ? obj.role
        : undefined;
    if (!why && !role) continue;
    const updatedAt =
      typeof obj.updatedAt === "string" && Number.isFinite(Date.parse(obj.updatedAt))
        ? obj.updatedAt.slice(0, 40)
        : undefined;
    out[id] = {
      ...(why ? { why } : {}),
      ...(role ? { role } : {}),
      ...(updatedAt ? { updatedAt } : {}),
    };
    count += 1;
  }
  return count > 0 ? out : undefined;
}

export function setSavedProjectNote(
  state: WorkspaceState,
  projectId: string,
  patch: { why?: string; role?: SourceRole | null },
  updatedAt = new Date().toISOString(),
): WorkspaceState {
  const prev = state.savedNotes?.[projectId];
  const nextWhy =
    patch.why !== undefined ? patch.why.trim().slice(0, 280) : (prev?.why ?? "");
  const nextRole =
    patch.role === null
      ? undefined
      : patch.role !== undefined
        ? patch.role
        : prev?.role;

  const nextMap: Record<string, SavedProjectNote> = { ...(state.savedNotes ?? {}) };
  if (!nextWhy && !nextRole) {
    delete nextMap[projectId];
  } else {
    nextMap[projectId] = {
      ...(nextWhy ? { why: nextWhy } : {}),
      ...(nextRole ? { role: nextRole } : {}),
      updatedAt,
    };
  }
  if (!Object.keys(nextMap).length) {
    const rest = { ...state };
    delete rest.savedNotes;
    return rest;
  }
  return { ...state, savedNotes: nextMap };
}

/**
 * Partial-memory private search: matches every whitespace-separated word in the
 * query anywhere across the user's own notes, role tags, titles, or source text.
 */
export function matchesPrivateSearch(
  query: string,
  fields: readonly (string | undefined | null)[],
): boolean {
  const tokens = query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!tokens.length) return true;
  const haystack = fields
    .filter((f): f is string => typeof f === "string" && f.length > 0)
    .join(" ")
    .toLowerCase();
  if (!haystack) return false;
  return tokens.every((token) => haystack.includes(token));
}

export function sanitizePlanItems(raw: unknown, max = 100): PlanItem[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: PlanItem[] = [];
  for (const entry of raw.slice(0, max)) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    const id = safeId(obj.id, 80);
    const text = safeString(obj.text, 320);
    if (!id || !text || seen.has(id)) continue;
    seen.add(id);
    const note = safeString(obj.note, 500);
    const completedAt =
      obj.done === true &&
      typeof obj.completedAt === "string" &&
      Number.isFinite(Date.parse(obj.completedAt))
        ? obj.completedAt.slice(0, 40)
        : undefined;
    out.push({
      id,
      text,
      done: obj.done === true,
      ...(note ? { note } : {}),
      createdAt: safeIso(obj.createdAt),
      ...(completedAt ? { completedAt } : {}),
    });
  }
  return out;
}

export function sanitizeResearchPrompts(raw: unknown, max = 30): ResearchPrompt[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: ResearchPrompt[] = [];
  for (const entry of raw.slice(0, max)) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    const id = safeId(obj.id, 80);
    const prompt = safeString(obj.prompt, 1200);
    if (!id || !prompt || seen.has(id)) continue;
    seen.add(id);
    out.push({
      id,
      prompt,
      createdAt: safeIso(obj.createdAt),
    });
  }
  return out;
}

export function sanitizeBoardDetails(
  raw: unknown,
  validCreativeIds?: Set<string>,
): BoardDetails | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const obj = raw as Record<string, unknown>;
  const linkedRaw = safeId(obj.linkedProjectId, 100);
  const linkedProjectId =
    linkedRaw && (!validCreativeIds || validCreativeIds.has(linkedRaw))
      ? linkedRaw
      : null;
  const title = safeString(obj.title, 120);
  const guidelines = safeString(obj.guidelines, 3000);
  const preferences = safeString(obj.preferences, 3000);
  const parameters = safeString(obj.parameters, 3000);
  const goals = sanitizePlanItems(obj.goals);
  const milestones = sanitizePlanItems(obj.milestones);
  const requestedResearch = sanitizeResearchPrompts(obj.requestedResearch);
  const relatedProjectIds = Array.isArray(obj.relatedProjectIds)
    ? [
        ...new Set(
          obj.relatedProjectIds
            .map((x) => safeId(x, 80))
            .filter(
              (x): x is string =>
                x !== null &&
                x !== linkedProjectId &&
                (!validCreativeIds || validCreativeIds.has(x)),
            ),
        ),
      ].slice(0, 12)
    : [];
  const instructAgentToBegin = obj.instructAgentToBegin === true;
  const licensingReport = sanitizeLicensingReport(obj.licensingReport);
  const linkedOutcomeRepo = sanitizeLinkedOutcomeRepo(obj.linkedOutcomeRepo);
  const publishedCardId = safeId(obj.publishedCardId, 100) ?? undefined;
  const publishedAt =
    publishedCardId &&
    typeof obj.publishedAt === "string" &&
    Number.isFinite(Date.parse(obj.publishedAt))
      ? obj.publishedAt.slice(0, 40)
      : undefined;
  const updatedAt =
    typeof obj.updatedAt === "string" && Number.isFinite(Date.parse(obj.updatedAt))
      ? obj.updatedAt.slice(0, 40)
      : undefined;

  if (
    !linkedProjectId &&
    !title &&
    !guidelines &&
    !preferences &&
    !parameters &&
    !goals.length &&
    !milestones.length &&
    !requestedResearch.length &&
    !relatedProjectIds.length &&
    !instructAgentToBegin &&
    !licensingReport &&
    !linkedOutcomeRepo
  ) {
    return undefined;
  }

  return {
    ...(linkedProjectId ? { linkedProjectId } : {}),
    ...(title ? { title } : {}),
    ...(guidelines ? { guidelines } : {}),
    ...(preferences ? { preferences } : {}),
    ...(parameters ? { parameters } : {}),
    ...(goals.length ? { goals } : {}),
    ...(milestones.length ? { milestones } : {}),
    ...(requestedResearch.length ? { requestedResearch } : {}),
    ...(relatedProjectIds.length ? { relatedProjectIds } : {}),
    ...(instructAgentToBegin ? { instructAgentToBegin: true } : {}),
    ...(licensingReport ? { licensingReport } : {}),
    ...(linkedOutcomeRepo ? { linkedOutcomeRepo } : {}),
    ...(publishedCardId ? { publishedCardId } : {}),
    ...(publishedAt ? { publishedAt } : {}),
    ...(updatedAt ? { updatedAt } : {}),
  };
}

export function sanitizeConnectedProjects(raw: unknown): ConnectedProject[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: ConnectedProject[] = [];
  for (const entry of raw.slice(0, 60)) {
    if (!entry || typeof entry !== "object") continue;
    const p = entry as Record<string, unknown>;
    const id = typeof p.id === "string" && /^connected:[a-z0-9:._/-]{2,120}$/i.test(p.id)
      ? p.id.toLowerCase()
      : null;
    if (!id || seen.has(id)) continue;
    if (
      typeof p.repo !== "string" ||
      !/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,99}(?:\/[a-zA-Z0-9_.-]{1,100}){1,8}$/.test(
        p.repo,
      ) ||
      p.repo.split("/").some((s) => s === "." || s === "..")
    ) {
      continue;
    }
    const origin = p.origin === "gitlab" ? "gitlab" : "github";
    const source = `https://${origin === "gitlab" ? "gitlab.com" : "github.com"}/${p.repo}`;
    const homepage =
      typeof p.homepage === "string" ? safeOfficialSiteUrl(p.homepage) ?? undefined : undefined;
    const forgeVisibility = p.forgeVisibility === "private" ? "private" : "public";
    const opensortsSharing = p.opensortsSharing === "shared" ? "shared" : "private";
    const sharedCardId = safeId(p.sharedCardId, 100) ?? undefined;
    const customDescription = safeString(p.customDescription, 1400) || undefined;
    const headerLocalBlobId = safeLocalBlobId(p.headerLocalBlobId);

    const t = p.thumbnail as Record<string, unknown> | undefined;
    const thumbUrl = safeRemoteImageUrl(t?.url, homepage);
    const thumbCredit =
      typeof t?.creditUrl === "string" &&
      (t.creditUrl.startsWith(source) || Boolean(safeOfficialSiteUrl(t.creditUrl)))
        ? t.creditUrl
        : source;
    const thumbnail = thumbUrl
      ? {
          url: thumbUrl,
          creditUrl: thumbCredit,
          creditLabel: safeString(t?.creditLabel, 120) || `Project cover · ${p.repo}`,
          kind:
            t?.kind === "screenshot"
              ? ("screenshot" as const)
              : t?.kind === "media"
                ? ("media" as const)
                : ("header" as const),
        }
      : undefined;

    const additionalImages: ConnectedProjectMedia[] = Array.isArray(p.additionalImages)
      ? p.additionalImages
          .slice(0, 12)
          .map((img): ConnectedProjectMedia | null => {
            if (!img || typeof img !== "object") return null;
            const m = img as Record<string, unknown>;
            const mid = safeId(m.id, 80);
            const url = safeRemoteImageUrl(m.url, homepage);
            const localBlobId = safeLocalBlobId(m.localBlobId);
            if (!mid || (!url && !localBlobId)) return null;
            return {
              id: mid,
              ...(url ? { url } : {}),
              ...(localBlobId ? { localBlobId } : {}),
              ...(safeString(m.caption, 140) ? { caption: safeString(m.caption, 140) } : {}),
              kind:
                m.kind === "screenshot" || m.kind === "header" || m.kind === "media"
                  ? m.kind
                  : "media",
            };
          })
          .filter((x): x is ConnectedProjectMedia => x !== null)
      : [];

    const snap = p.upstreamSnapshot as Record<string, unknown> | undefined;
    const upstreamDescription = safeString(snap?.description ?? p.description, 1200);
    const displayDesc = customDescription || upstreamDescription || "Connected repository.";
    const name = safeString(p.name, 100) || p.repo.split("/").at(-1)!;
    const title = safeString(p.title, 150) || name;

    const baseAnnotated = annotateProject({
      id,
      name,
      title,
      description: displayDesc,
      category: typeof p.category === "string" ? p.category : "Everyday life",
      art: typeof p.art === "string" ? p.art : "notes",
      repo: p.repo,
      source,
      origin,
      ...(homepage ? { homepage } : {}),
      keywords: Array.isArray(p.keywords)
        ? p.keywords.filter((x): x is string => typeof x === "string").slice(0, 20)
        : [],
      possibilities: Array.isArray(p.possibilities)
        ? p.possibilities.filter((x): x is string => typeof x === "string").slice(0, 5)
        : [],
      requirements:
        safeString(p.requirements, 500) ||
        (forgeVisibility === "private"
          ? "Connected private repository. OpenSorts stores only the metadata you choose here and never exposes private repository files or tokens."
          : "Connected repository. Review upstream license and setup files at source."),
      license: typeof p.license === "string" ? p.license.slice(0, 80) : null,
      ...(thumbnail ? { thumbnail } : {}),
    });

    seen.add(id);
    out.push({
      ...baseAnnotated,
      id,
      connected: true,
      forgeVisibility,
      opensortsSharing,
      ...(sharedCardId ? { sharedCardId } : {}),
      ...(customDescription ? { customDescription } : {}),
      ...(headerLocalBlobId ? { headerLocalBlobId } : {}),
      ...(additionalImages.length ? { additionalImages } : {}),
      upstreamSnapshot: {
        repo: p.repo,
        source,
        description: upstreamDescription,
        importedAt: safeIso(snap?.importedAt),
      },
    });
  }
  return out;
}

export function sanitizeCreativeProjects(
  raw: unknown,
  validProjectIds: Set<string>,
): CreativeProject[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: CreativeProject[] = [];
  for (const entry of raw.slice(0, 60)) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    const id = safeId(obj.id, 80);
    const title = safeString(obj.title, 120);
    if (!id || !title || seen.has(id)) continue;
    const selected = Array.isArray(obj.selected)
      ? [
          ...new Set(
            obj.selected.filter(
              (x): x is string => typeof x === "string" && validProjectIds.has(x),
            ),
          ),
        ].slice(0, 100)
      : [];
    const messages: Message[] = Array.isArray(obj.messages)
      ? obj.messages
          .filter(
            (m: unknown): m is Message =>
              !!m &&
              typeof m === "object" &&
              typeof (m as Message).id === "string" &&
              typeof (m as Message).text === "string" &&
              ((m as Message).role === "user" || (m as Message).role === "assistant"),
          )
          .slice(-80)
          .map((m) => ({
            id: m.id.slice(0, 100),
            role: m.role,
            text: m.text.slice(0, 6000),
            ...(typeof m.createdAt === "string" &&
            Number.isFinite(Date.parse(m.createdAt))
              ? { createdAt: m.createdAt.slice(0, 40) }
              : {}),
            ...(Array.isArray(m.projectIds)
              ? {
                  projectIds: [
                    ...new Set(
                      m.projectIds.filter(
                        (x): x is string => typeof x === "string" && validProjectIds.has(x),
                      ),
                    ),
                  ],
                }
              : {}),
          }))
      : [];
    const guidelines = safeString(obj.guidelines, 3000);
    const preferences = safeString(obj.preferences, 3000);
    const parameters = safeString(obj.parameters, 3000);
    const goals = sanitizePlanItems(obj.goals);
    const milestones = sanitizePlanItems(obj.milestones);
    const requestedResearch = sanitizeResearchPrompts(obj.requestedResearch);
    const rawRelated = Array.isArray(obj.relatedProjectIds)
      ? [
          ...new Set(
            obj.relatedProjectIds
              .map((x) => safeId(x, 80))
              .filter((x): x is string => x !== null && x !== id),
          ),
        ].slice(0, 12)
      : [];
    const instructAgentToBegin = obj.instructAgentToBegin === true;
    const licensingReport = sanitizeLicensingReport(obj.licensingReport);
    const linkedOutcomeRepo = sanitizeLinkedOutcomeRepo(obj.linkedOutcomeRepo);
    const publishedCardId = safeId(obj.publishedCardId, 100) ?? undefined;
    const publishedAt =
      publishedCardId &&
      typeof obj.publishedAt === "string" &&
      Number.isFinite(Date.parse(obj.publishedAt))
        ? obj.publishedAt.slice(0, 40)
        : undefined;
    const revision =
      typeof obj.revision === "number" && Number.isFinite(obj.revision) && obj.revision >= 1
        ? Math.floor(obj.revision)
        : 1;
    const connectedProjectId =
      typeof obj.connectedProjectId === "string" &&
      validProjectIds.has(obj.connectedProjectId)
        ? obj.connectedProjectId
        : undefined;
    seen.add(id);
    out.push({
      id,
      title,
      selected,
      messages,
      ...(connectedProjectId ? { connectedProjectId } : {}),
      ...(guidelines ? { guidelines } : {}),
      ...(preferences ? { preferences } : {}),
      ...(parameters ? { parameters } : {}),
      goals,
      milestones,
      requestedResearch,
      ...(rawRelated.length ? { relatedProjectIds: rawRelated } : {}),
      ...(instructAgentToBegin ? { instructAgentToBegin: true } : {}),
      ...(licensingReport ? { licensingReport } : {}),
      ...(linkedOutcomeRepo ? { linkedOutcomeRepo } : {}),
      ...(publishedCardId ? { publishedCardId } : {}),
      ...(publishedAt ? { publishedAt } : {}),
      createdAt: safeIso(obj.createdAt),
      updatedAt: safeIso(obj.updatedAt),
      revision,
    });
  }
  const surviving = new Set(out.map((cp) => cp.id));
  return out.map((cp) => {
    if (!cp.relatedProjectIds?.length) return cp;
    const valid = cp.relatedProjectIds.filter((rid) => rid !== cp.id && surviving.has(rid));
    if (valid.length === cp.relatedProjectIds.length) return cp;
    const copy = { ...cp };
    if (valid.length) copy.relatedProjectIds = valid;
    else delete copy.relatedProjectIds;
    return copy;
  });
}

export function sanitizeLibraryLayout(
  raw: unknown,
  savedIds: readonly string[],
): LibraryLayout | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const obj = raw as Record<string, unknown>;
  const savedSet = new Set(savedIds);
  const viewMode = obj.viewMode === "list" ? "list" : "grid";
  const assigned = new Set<string>();
  const seenFolders = new Set<string>();
  const folders: LibraryFolder[] = [];

  if (Array.isArray(obj.folders)) {
    for (const f of obj.folders.slice(0, 50)) {
      if (!f || typeof f !== "object") continue;
      const fo = f as Record<string, unknown>;
      const id = safeId(fo.id, 80);
      const name = safeString(fo.name, 80);
      if (!id || !name || seenFolders.has(id)) continue;
      seenFolders.add(id);
      const itemIds: string[] = [];
      if (Array.isArray(fo.itemIds)) {
        for (const item of fo.itemIds) {
          if (
            typeof item === "string" &&
            savedSet.has(item) &&
            !assigned.has(item)
          ) {
            assigned.add(item);
            itemIds.push(item);
          }
        }
      }
      folders.push({
        id,
        name,
        itemIds,
        updatedAt: safeIso(fo.updatedAt),
      });
    }
  }

  const folderIdSet = new Set(folders.map((f) => f.id));
  const folderOrder = [
    ...(Array.isArray(obj.folderOrder)
      ? obj.folderOrder.filter(
          (id): id is string => typeof id === "string" && folderIdSet.has(id),
        )
      : []),
    ...folders.map((f) => f.id),
  ].filter((id, i, arr) => arr.indexOf(id) === i);

  const rootOrder = [
    ...(Array.isArray(obj.rootOrder)
      ? obj.rootOrder.filter(
          (id): id is string =>
            typeof id === "string" && savedSet.has(id) && !assigned.has(id),
        )
      : []),
    ...savedIds.filter((id) => !assigned.has(id)),
  ].filter((id, i, arr) => arr.indexOf(id) === i);

  return { viewMode, folderOrder, folders, rootOrder };
}

export function normalizeLibraryLayout(state: WorkspaceState): LibraryLayout {
  return (
    sanitizeLibraryLayout(state.library, state.saved) ?? {
      viewMode: "grid",
      folderOrder: [],
      folders: [],
      rootOrder: [...state.saved],
    }
  );
}

export function updateBoardDetails(
  state: WorkspaceState,
  patch: Partial<BoardDetails>,
): WorkspaceState {
  const next: BoardDetails = {
    ...(state.board ?? {}),
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  return { ...state, board: next };
}

export function saveCreativeProject(
  state: WorkspaceState,
  options: { title?: string; asNew?: boolean } = {},
): {
  state: WorkspaceState;
  project: CreativeProject;
  updatedExisting: boolean;
  limitExceeded?: WorkspaceLimitError;
  message?: string;
} {
  const now = new Date().toISOString();
  const board = state.board ?? {};
  const existingList = state.creativeProjects ?? [];
  const linked =
    !options.asNew && board.linkedProjectId
      ? existingList.find((item) => item.id === board.linkedProjectId)
      : undefined;

  const chosenTitle =
    (options.title ?? board.title ?? linked?.title ?? "").trim().slice(0, 120) ||
    (state.selected.length
      ? `Project board (${state.selected.length} source${state.selected.length === 1 ? "" : "s"})`
      : "Untitled creative project");

  const project: CreativeProject = {
    id: linked ? linked.id : createPrefixedId("cp", 12),
    title: chosenTitle,
    selected: [...state.selected],
    messages: state.messages.slice(-80),
    ...(linked?.connectedProjectId
      ? { connectedProjectId: linked.connectedProjectId }
      : {}),
    ...(board.guidelines ? { guidelines: board.guidelines } : {}),
    ...(board.preferences ? { preferences: board.preferences } : {}),
    ...(board.parameters ? { parameters: board.parameters } : {}),
    goals: [...(board.goals ?? [])],
    milestones: [...(board.milestones ?? [])],
    requestedResearch: [...(board.requestedResearch ?? [])],
    ...(board.relatedProjectIds?.length
      ? {
          relatedProjectIds: [
            ...new Set(
              board.relatedProjectIds.filter(
                (rid) => rid !== (linked ? linked.id : ""),
              ),
            ),
          ].slice(0, 12),
        }
      : {}),
    ...(board.instructAgentToBegin ? { instructAgentToBegin: true } : {}),
    ...(board.licensingReport ?? linked?.licensingReport
      ? { licensingReport: board.licensingReport ?? linked?.licensingReport }
      : {}),
    ...(board.linkedOutcomeRepo ?? linked?.linkedOutcomeRepo
      ? {
          linkedOutcomeRepo:
            board.linkedOutcomeRepo ?? linked?.linkedOutcomeRepo,
        }
      : {}),
    ...(board.publishedCardId ?? linked?.publishedCardId
      ? {
          publishedCardId: board.publishedCardId ?? linked?.publishedCardId,
          publishedAt: board.publishedAt ?? linked?.publishedAt,
        }
      : {}),
    createdAt: linked ? linked.createdAt : now,
    updatedAt: now,
    revision: linked ? linked.revision + 1 : 1,
  };

  if (!linked && existingList.length >= MAX_CREATIVE_PROJECTS) {
    return {
      project,
      updatedExisting: false,
      state,
      limitExceeded: "project_limit_reached",
      message: `This workspace already has ${MAX_CREATIVE_PROJECTS} saved Creative Projects (the maximum). Export or delete one before saving another.`,
    };
  }

  const nextProjects = linked
    ? existingList.map((item) => (item.id === linked.id ? project : item))
    : [project, ...existingList];

  const deletedCreativeProjects = clearTombstone(
    state.deletedCreativeProjects,
    project.id,
  );

  const candidateState: WorkspaceState = {
    ...state,
    creativeProjects: nextProjects,
    ...(deletedCreativeProjects
      ? { deletedCreativeProjects }
      : { deletedCreativeProjects: undefined }),
    board: {
      ...board,
      linkedProjectId: project.id,
      title: project.title,
      updatedAt: now,
    },
  };

  const limits = checkWorkspaceLimits(candidateState);
  if (!limits.ok) {
    return {
      project,
      updatedExisting: false,
      state,
      limitExceeded: limits.error,
      message: limits.message,
    };
  }

  return {
    project,
    updatedExisting: Boolean(linked),
    state: candidateState,
  };
}

export function reopenCreativeProject(
  state: WorkspaceState,
  projectId: string,
): WorkspaceState {
  const target = (state.creativeProjects ?? []).find((p) => p.id === projectId);
  if (!target) return state;
  return {
    ...state,
    selected: [...target.selected],
    messages: [...target.messages],
    board: {
      linkedProjectId: target.id,
      title: target.title,
      ...(target.guidelines ? { guidelines: target.guidelines } : {}),
      ...(target.preferences ? { preferences: target.preferences } : {}),
      ...(target.parameters ? { parameters: target.parameters } : {}),
      goals: [...target.goals],
      milestones: [...target.milestones],
      requestedResearch: [...target.requestedResearch],
      ...(target.relatedProjectIds?.length
        ? { relatedProjectIds: [...target.relatedProjectIds] }
        : {}),
      ...(target.instructAgentToBegin ? { instructAgentToBegin: true } : {}),
      ...(target.licensingReport ? { licensingReport: target.licensingReport } : {}),
      ...(target.linkedOutcomeRepo
        ? { linkedOutcomeRepo: target.linkedOutcomeRepo }
        : {}),
      ...(target.publishedCardId ? { publishedCardId: target.publishedCardId } : {}),
      ...(target.publishedAt ? { publishedAt: target.publishedAt } : {}),
      updatedAt: target.updatedAt,
    },
  };
}

/**
 * Commits any in-progress edits on a currently linked Creative Project back into
 * its saved record (by project ID), then switches in place to an existing target
 * Creative Project. Never creates a new board; unknown IDs are ignored safely.
 */
export function switchCreativeProjectBoard(
  state: WorkspaceState,
  targetProjectId: string,
): { state: WorkspaceState; switched: boolean } {
  const existing = state.creativeProjects ?? [];
  const target = existing.find((p) => p.id === targetProjectId);
  if (!target) {
    return { state, switched: false };
  }
  if (state.board?.linkedProjectId === targetProjectId) {
    return { state, switched: false };
  }

  let next = state;
  if (
    state.board?.linkedProjectId &&
    existing.some((p) => p.id === state.board?.linkedProjectId)
  ) {
    next = saveCreativeProject(state, { asNew: false }).state;
  }

  return {
    state: reopenCreativeProject(next, targetProjectId),
    switched: true,
  };
}

/**
 * Creation entry point 1 (Discovery): starts a new named Creative Project board
 * from a discovered/catalog project while preserving any edits on the previously
 * active linked board.
 */
export function createBoardFromDiscovery(
  state: WorkspaceState,
  project: Project,
  customTitle?: string,
): {
  state: WorkspaceState;
  creativeProject: CreativeProject;
  limitExceeded?: WorkspaceLimitError;
  message?: string;
} {
  let working = state;
  if (
    working.board?.linkedProjectId &&
    (working.creativeProjects ?? []).some(
      (p) => p.id === working.board?.linkedProjectId,
    )
  ) {
    const savedPrev = saveCreativeProject(working, { asNew: false });
    if (!savedPrev.limitExceeded) {
      working = savedPrev.state;
    }
  }
  const now = new Date().toISOString();
  const title =
    (customTitle ?? `${project.name} board`).trim().slice(0, 120) ||
    `${project.name} board`;
  const initialEntry = buildLicenseReportEntry(project);
  const created: CreativeProject = {
    id: createPrefixedId("cp", 12),
    title,
    selected: [project.id],
    messages: [],
    goals: [],
    milestones: [],
    requestedResearch: [],
    licensingReport: {
      updatedAt: now,
      entries: [initialEntry],
    },
    createdAt: now,
    updatedAt: now,
    revision: 1,
  };
  if ((working.creativeProjects ?? []).length >= MAX_CREATIVE_PROJECTS) {
    return {
      creativeProject: created,
      state,
      limitExceeded: "project_limit_reached",
      message: `This workspace already has ${MAX_CREATIVE_PROJECTS} saved Creative Projects (the maximum). Export or delete one before starting another board.`,
    };
  }
  const nextState: WorkspaceState = {
    ...working,
    projects: working.projects.some((p) => p.id === project.id)
      ? working.projects
      : [project, ...working.projects].slice(0, 500),
    creativeProjects: [created, ...(working.creativeProjects ?? [])],
  };
  const reopened = reopenCreativeProject(nextState, created.id);
  const limits = checkWorkspaceLimits(reopened);
  if (!limits.ok) {
    return {
      creativeProject: created,
      state,
      limitExceeded: limits.error,
      message: limits.message,
    };
  }
  return {
    creativeProject: created,
    state: reopened,
  };
}

/**
 * Creation entry point 2 (Upload / Connect existing project): upserts the
 * owner's connected repository and starts a dedicated Creative Project board
 * linked to it (preserving edits on any previously active linked board).
 */
export function createBoardFromConnectedProject(
  state: WorkspaceState,
  connected: ConnectedProject,
  options: {
    addToLibrary?: boolean;
    folderId?: string | null;
    boardTitle?: string;
    initialLicenseEntry?: LicenseReportEntry;
  } = {},
): {
  state: WorkspaceState;
  creativeProject: CreativeProject;
  limitExceeded?: WorkspaceLimitError;
  message?: string;
} {
  let working = upsertConnectedProject(state, connected, {
    addToBoard: false,
    addToLibrary: options.addToLibrary,
    folderId: options.folderId,
  });
  if (
    working.board?.linkedProjectId &&
    (working.creativeProjects ?? []).some(
      (p) => p.id === working.board?.linkedProjectId,
    )
  ) {
    const savedPrev = saveCreativeProject(working, { asNew: false });
    if (!savedPrev.limitExceeded) {
      working = savedPrev.state;
    }
  }
  const now = new Date().toISOString();
  const title =
    (options.boardTitle ?? connected.name).trim().slice(0, 120) || connected.name;
  const licenseEntry =
    options.initialLicenseEntry ?? buildLicenseReportEntry(connected);
  const created: CreativeProject = {
    id: createPrefixedId("cp", 12),
    title,
    selected: [connected.id],
    messages: [],
    connectedProjectId: connected.id,
    goals: [],
    milestones: [],
    requestedResearch: [],
    licensingReport: {
      updatedAt: now,
      entries: [licenseEntry],
    },
    createdAt: now,
    updatedAt: now,
    revision: 1,
  };
  if ((working.creativeProjects ?? []).length >= MAX_CREATIVE_PROJECTS) {
    return {
      creativeProject: created,
      state,
      limitExceeded: "project_limit_reached",
      message: `This workspace already has ${MAX_CREATIVE_PROJECTS} saved Creative Projects (the maximum). Export or delete one before starting another board.`,
    };
  }
  const nextState: WorkspaceState = {
    ...working,
    creativeProjects: [created, ...(working.creativeProjects ?? [])],
  };
  const reopened = reopenCreativeProject(nextState, created.id);
  const limits = checkWorkspaceLimits(reopened);
  if (!limits.ok) {
    return {
      creativeProject: created,
      state,
      limitExceeded: limits.error,
      message: limits.message,
    };
  }
  return {
    creativeProject: created,
    state: reopened,
  };
}

/**
 * Safely merges a background licensing check result into both the target Creative Project
 * (by boardId) and the active board if it is currently open, without overwriting unrelated edits.
 */
export function upsertBoardLicensingEntry(
  state: WorkspaceState,
  entry: LicenseReportEntry,
  targetBoardId?: string | null,
): WorkspaceState {
  const now = new Date().toISOString();
  const mergeReport = (
    existing: BoardLicensingReport | undefined,
  ): BoardLicensingReport => {
    const prevEntries = existing?.entries ?? [];
    const idx = prevEntries.findIndex((item) => item.projectId === entry.projectId);
    const nextEntries =
      idx >= 0
        ? prevEntries.map((item, i) => (i === idx ? entry : item))
        : [...prevEntries, entry];
    return { updatedAt: now, entries: nextEntries.slice(0, 40) };
  };

  const nextCreativeProjects = targetBoardId
    ? (state.creativeProjects ?? []).map((cp) =>
        cp.id === targetBoardId
          ? {
              ...cp,
              licensingReport: mergeReport(cp.licensingReport),
              updatedAt: now,
            }
          : cp,
      )
    : state.creativeProjects;

  const shouldUpdateActiveBoard =
    !targetBoardId || state.board?.linkedProjectId === targetBoardId;

  return {
    ...state,
    ...(nextCreativeProjects ? { creativeProjects: nextCreativeProjects } : {}),
    ...(shouldUpdateActiveBoard
      ? {
          board: {
            ...(state.board ?? {}),
            licensingReport: mergeReport(state.board?.licensingReport),
            updatedAt: now,
          },
        }
      : {}),
  };
}

/**
 * Links the specific GitHub repository eventually created for an existing Creative Project
 * in place — WITHOUT creating a duplicate project and keeping original brainstorm notes,
 * dates, goals, milestones, and sources intact.
 */
export function linkOutcomeRepoToCreativeProject(
  state: WorkspaceState,
  projectId: string,
  repo: LinkedOutcomeRepo,
): WorkspaceState {
  const existing = state.creativeProjects ?? [];
  if (!existing.some((cp) => cp.id === projectId)) return state;
  const now = new Date().toISOString();
  const nextProjects = existing.map((cp) =>
    cp.id === projectId
      ? {
          ...cp,
          linkedOutcomeRepo: repo,
          updatedAt: now,
          revision: cp.revision + 1,
        }
      : cp,
  );
  const updateActive = state.board?.linkedProjectId === projectId;
  return {
    ...state,
    creativeProjects: nextProjects,
    ...(updateActive
      ? {
          board: {
            ...(state.board ?? {}),
            linkedOutcomeRepo: repo,
            updatedAt: now,
          },
        }
      : {}),
  };
}

/**
 * Records explicit OpenSorts card publication or unpublishing on an existing Creative Project.
 */
export function setCreativeProjectPublishedState(
  state: WorkspaceState,
  projectId: string,
  published: { cardId: string; publishedAt: string } | null,
): WorkspaceState {
  const existing = state.creativeProjects ?? [];
  if (!existing.some((cp) => cp.id === projectId)) return state;
  const now = new Date().toISOString();
  const nextProjects = existing.map((cp) => {
    if (cp.id !== projectId) return cp;
    if (!published) {
      const rest = { ...cp };
      delete rest.publishedCardId;
      delete rest.publishedAt;
      return { ...rest, updatedAt: now, revision: cp.revision + 1 };
    }
    return {
      ...cp,
      publishedCardId: published.cardId,
      publishedAt: published.publishedAt,
      updatedAt: now,
      revision: cp.revision + 1,
    };
  });
  const updateActive = state.board?.linkedProjectId === projectId;
  const nextBoard = (() => {
    if (!updateActive) return state.board;
    if (!published) {
      const rest = { ...(state.board ?? {}) };
      delete rest.publishedCardId;
      delete rest.publishedAt;
      return { ...rest, updatedAt: now };
    }
    return {
      ...(state.board ?? {}),
      publishedCardId: published.cardId,
      publishedAt: published.publishedAt,
      updatedAt: now,
    };
  })();

  return {
    ...state,
    creativeProjects: nextProjects,
    ...(nextBoard ? { board: nextBoard } : {}),
  };
}

export function startFreshBoard(state: WorkspaceState): WorkspaceState {
  return {
    ...state,
    selected: [],
    messages: [],
    board: {
      linkedProjectId: null,
      title: "",
      goals: [],
      milestones: [],
      requestedResearch: [],
      instructAgentToBegin: false,
      updatedAt: new Date().toISOString(),
    },
  };
}

export function hasUnsavedBoardChanges(state: WorkspaceState): boolean {
  const board = state.board;
  const linked = board?.linkedProjectId
    ? (state.creativeProjects ?? []).find((p) => p.id === board.linkedProjectId)
    : undefined;
  if (!linked) {
    return Boolean(
      state.selected.length ||
        state.messages.length ||
        board?.title?.trim() ||
        board?.guidelines?.trim() ||
        board?.preferences?.trim() ||
        board?.parameters?.trim() ||
        board?.goals?.length ||
        board?.milestones?.length ||
        board?.requestedResearch?.length,
    );
  }
  const snap = (
    title: string | undefined,
    selected: readonly string[],
    messages: readonly Message[],
    guidelines: string | undefined,
    preferences: string | undefined,
    parameters: string | undefined,
    goals: readonly PlanItem[] | undefined,
    milestones: readonly PlanItem[] | undefined,
    research: readonly ResearchPrompt[] | undefined,
    instruct: boolean | undefined,
  ) =>
    JSON.stringify({
      title: (title ?? "").trim(),
      selected,
      messages,
      guidelines: (guidelines ?? "").trim(),
      preferences: (preferences ?? "").trim(),
      parameters: (parameters ?? "").trim(),
      goals: goals ?? [],
      milestones: milestones ?? [],
      research: research ?? [],
      instruct: Boolean(instruct),
    });

  return (
    snap(
      board?.title,
      state.selected,
      state.messages,
      board?.guidelines,
      board?.preferences,
      board?.parameters,
      board?.goals,
      board?.milestones,
      board?.requestedResearch,
      board?.instructAgentToBegin,
    ) !==
    snap(
      linked.title,
      linked.selected,
      linked.messages,
      linked.guidelines,
      linked.preferences,
      linked.parameters,
      linked.goals,
      linked.milestones,
      linked.requestedResearch,
      linked.instructAgentToBegin,
    )
  );
}

export function deleteCreativeProject(
  state: WorkspaceState,
  projectId: string,
  deletedAt?: string,
): WorkspaceState {
  const target = (state.creativeProjects ?? []).find((p) => p.id === projectId);
  const nextList = (state.creativeProjects ?? [])
    .filter((p) => p.id !== projectId)
    .map((p) => {
      if (!p.relatedProjectIds?.includes(projectId)) return p;
      const filtered = p.relatedProjectIds.filter((rid) => rid !== projectId);
      const copy = { ...p };
      if (filtered.length) copy.relatedProjectIds = filtered;
      else delete copy.relatedProjectIds;
      return copy;
    });
  const targetUpdatedMs = target ? Date.parse(target.updatedAt) : NaN;
  const requestedMs = deletedAt ? Date.parse(deletedAt) : Date.now();
  const effectiveMs = Math.max(
    Number.isFinite(requestedMs) ? requestedMs : Date.now(),
    Number.isFinite(targetUpdatedMs) ? targetUpdatedMs + 1 : 0,
  );
  const effectiveDeletedAt = new Date(effectiveMs).toISOString();
  const deletedCreativeProjects = pruneDeletedTombstones({
    ...(state.deletedCreativeProjects ?? {}),
    [projectId]: effectiveDeletedAt,
  });

  const cleanActiveRelated = state.board?.relatedProjectIds?.filter(
    (rid) => rid !== projectId,
  );
  const board =
    state.board?.linkedProjectId === projectId
      ? {
          ...state.board,
          linkedProjectId: null,
          ...(cleanActiveRelated?.length
            ? { relatedProjectIds: cleanActiveRelated }
            : { relatedProjectIds: undefined }),
          updatedAt: effectiveDeletedAt,
        }
      : state.board?.relatedProjectIds?.includes(projectId)
        ? {
            ...state.board,
            ...(cleanActiveRelated?.length
              ? { relatedProjectIds: cleanActiveRelated }
              : { relatedProjectIds: undefined }),
          }
        : state.board;
  return {
    ...state,
    ...(nextList.length ? { creativeProjects: nextList } : { creativeProjects: undefined }),
    ...(deletedCreativeProjects ? { deletedCreativeProjects } : {}),
    ...(board ? { board } : {}),
  };
}

/**
 * Lightweight tangent capture: saves a separate private Creative Project without
 * switching away from the active board, optionally linking back bidirectionally.
 */
export function createSeparateIdea(
  state: WorkspaceState,
  options: {
    title: string;
    note?: string;
    linkToCurrent?: boolean;
  },
): {
  state: WorkspaceState;
  project: CreativeProject;
  linkedBack: boolean;
  limitExceeded?: WorkspaceLimitError;
  message?: string;
} {
  const existingList = state.creativeProjects ?? [];
  const title = options.title.trim().slice(0, 120) || "Separate idea";
  const noteText = (options.note ?? "").trim().slice(0, 6000);
  const now = new Date().toISOString();
  const currentLinkedId =
    state.board?.linkedProjectId &&
    existingList.some((cp) => cp.id === state.board?.linkedProjectId)
      ? state.board.linkedProjectId
      : null;
  const shouldLink = Boolean(options.linkToCurrent && currentLinkedId);

  const created: CreativeProject = {
    id: createPrefixedId("cp", 12),
    title,
    selected: [],
    messages: noteText
      ? [
          {
            id: createPrefixedId("note", 10),
            role: "user",
            text: noteText,
            createdAt: now,
          },
        ]
      : [],
    goals: [],
    milestones: [],
    requestedResearch: [],
    ...(shouldLink && currentLinkedId ? { relatedProjectIds: [currentLinkedId] } : {}),
    createdAt: now,
    updatedAt: now,
    revision: 1,
  };

  if (existingList.length >= MAX_CREATIVE_PROJECTS) {
    return {
      state,
      project: created,
      linkedBack: false,
      limitExceeded: "project_limit_reached",
      message: `This workspace already has ${MAX_CREATIVE_PROJECTS} saved Creative Projects (the maximum). Export or delete one before saving another.`,
    };
  }

  const nextProjects = shouldLink && currentLinkedId
    ? [
        created,
        ...existingList.map((cp) =>
          cp.id === currentLinkedId
            ? {
                ...cp,
                relatedProjectIds: [
                  ...new Set([...(cp.relatedProjectIds ?? []), created.id]),
                ].slice(0, 12),
                updatedAt: now,
                revision: cp.revision + 1,
              }
            : cp,
        ),
      ]
    : [created, ...existingList];

  const nextBoard =
    shouldLink && state.board
      ? {
          ...state.board,
          relatedProjectIds: [
            ...new Set([...(state.board.relatedProjectIds ?? []), created.id]),
          ].slice(0, 12),
          updatedAt: now,
        }
      : state.board;

  const candidateState: WorkspaceState = {
    ...state,
    creativeProjects: nextProjects,
    ...(nextBoard ? { board: nextBoard } : {}),
  };

  const limits = checkWorkspaceLimits(candidateState);
  if (!limits.ok) {
    return {
      state,
      project: created,
      linkedBack: false,
      limitExceeded: limits.error,
      message: limits.message,
    };
  }

  return {
    state: candidateState,
    project: created,
    linkedBack: shouldLink,
  };
}

/**
 * Toggles an optional bidirectional "Related ideas" link between two saved Creative Projects
 * (and updates the active board if either project is currently open).
 */
export function toggleRelatedCreativeProject(
  state: WorkspaceState,
  sourceId: string,
  targetId: string,
): WorkspaceState {
  if (!sourceId || !targetId || sourceId === targetId) return state;
  const existing = state.creativeProjects ?? [];
  const src = existing.find((cp) => cp.id === sourceId);
  const tgt = existing.find((cp) => cp.id === targetId);
  if (!src || !tgt) return state;

  const currentlyLinked = Boolean(src.relatedProjectIds?.includes(targetId));
  const now = new Date().toISOString();

  const updateList = (ids: readonly string[] | undefined, otherId: string) => {
    const next = currentlyLinked
      ? (ids ?? []).filter((id) => id !== otherId)
      : [...new Set([...(ids ?? []), otherId])].slice(0, 12);
    return next.length ? next : undefined;
  };

  const nextProjects = existing.map((cp) => {
    if (cp.id === sourceId) {
      const rel = updateList(cp.relatedProjectIds, targetId);
      const copy = { ...cp, updatedAt: now, revision: cp.revision + 1 };
      if (rel) copy.relatedProjectIds = rel;
      else delete copy.relatedProjectIds;
      return copy;
    }
    if (cp.id === targetId) {
      const rel = updateList(cp.relatedProjectIds, sourceId);
      const copy = { ...cp, updatedAt: now, revision: cp.revision + 1 };
      if (rel) copy.relatedProjectIds = rel;
      else delete copy.relatedProjectIds;
      return copy;
    }
    return cp;
  });

  const activeId = state.board?.linkedProjectId;
  const activeUpdated =
    activeId === sourceId || activeId === targetId
      ? nextProjects.find((cp) => cp.id === activeId)
      : undefined;

  return {
    ...state,
    creativeProjects: nextProjects,
    ...(activeUpdated && state.board
      ? {
          board: {
            ...state.board,
            relatedProjectIds: activeUpdated.relatedProjectIds,
            updatedAt: now,
          },
        }
      : {}),
  };
}

export function renameCreativeProject(
  state: WorkspaceState,
  projectId: string,
  newTitle: string,
): WorkspaceState {
  const title = newTitle.trim().slice(0, 120);
  if (!title) return state;
  const now = new Date().toISOString();
  const nextList = (state.creativeProjects ?? []).map((p) =>
    p.id === projectId ? { ...p, title, updatedAt: now, revision: p.revision + 1 } : p,
  );
  const board =
    state.board?.linkedProjectId === projectId
      ? { ...state.board, title, updatedAt: now }
      : state.board;
  return { ...state, creativeProjects: nextList, ...(board ? { board } : {}) };
}

export function upsertConnectedProject(
  state: WorkspaceState,
  project: ConnectedProject,
  options: { addToBoard?: boolean; addToLibrary?: boolean; folderId?: string | null } = {},
): WorkspaceState {
  const existing = state.connectedProjects ?? [];
  const isUpdate = existing.some((item) => item.id === project.id);
  if (!isUpdate && existing.length >= MAX_CONNECTED_PROJECTS) {
    return state;
  }
  const nextConnected = [
    project,
    ...existing.filter((item) => item.id !== project.id),
  ];

  const selected =
    options.addToBoard && !state.selected.includes(project.id)
      ? [...state.selected, project.id].slice(0, 100)
      : state.selected;

  const saved =
    options.addToLibrary && !state.saved.includes(project.id)
      ? [...state.saved, project.id].slice(0, 100)
      : state.saved;

  let nextState: WorkspaceState = {
    ...state,
    connectedProjects: nextConnected,
    selected,
    saved,
  };

  if (options.addToLibrary && options.folderId) {
    nextState = moveLibraryItemToFolder(nextState, project.id, options.folderId);
  } else if (options.addToLibrary) {
    nextState = { ...nextState, library: normalizeLibraryLayout(nextState) };
  }

  return nextState;
}

export function removeConnectedProject(
  state: WorkspaceState,
  id: string,
): WorkspaceState {
  const nextConnected = (state.connectedProjects ?? []).filter((p) => p.id !== id);
  const nextState: WorkspaceState = {
    ...state,
    connectedProjects: nextConnected.length ? nextConnected : undefined,
    selected: state.selected.filter((x) => x !== id),
    saved: state.saved.filter((x) => x !== id),
    ...(state.upvoted ? { upvoted: state.upvoted.filter((x) => x !== id) } : {}),
  };
  return {
    ...nextState,
    ...(state.library ? { library: normalizeLibraryLayout(nextState) } : {}),
  };
}

// === Saved Library folder & ordering helpers ===

function moveInArray<T>(list: readonly T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length ||
    fromIndex === toIndex
  ) {
    return [...list];
  }
  const copy = [...list];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

export function setLibraryViewMode(
  state: WorkspaceState,
  viewMode: "grid" | "list",
): WorkspaceState {
  const layout = normalizeLibraryLayout(state);
  return { ...state, library: { ...layout, viewMode } };
}

export function createLibraryFolder(
  state: WorkspaceState,
  name: string,
  initialItemIds: readonly string[] = [],
): { state: WorkspaceState; folderId: string | null } {
  const clean = name.trim().slice(0, 80);
  if (!clean) return { state, folderId: null };
  const layout = normalizeLibraryLayout(state);
  const savedSet = new Set(state.saved);
  const validInitial = [
    ...new Set(initialItemIds.filter((id) => savedSet.has(id))),
  ];
  const moveSet = new Set(validInitial);
  const folderId = createPrefixedId("fld", 10);
  const folder: LibraryFolder = {
    id: folderId,
    name: clean,
    itemIds: validInitial,
    updatedAt: new Date().toISOString(),
  };
  const folders = [
    ...layout.folders.map((f) => ({
      ...f,
      itemIds: f.itemIds.filter((id) => !moveSet.has(id)),
    })),
    folder,
  ].slice(0, 50);

  return {
    folderId,
    state: {
      ...state,
      library: {
        ...layout,
        folders,
        folderOrder: [...layout.folderOrder, folderId],
        rootOrder: layout.rootOrder.filter((id) => !moveSet.has(id)),
      },
    },
  };
}

export function renameLibraryFolder(
  state: WorkspaceState,
  folderId: string,
  name: string,
): WorkspaceState {
  const clean = name.trim().slice(0, 80);
  if (!clean) return state;
  const layout = normalizeLibraryLayout(state);
  return {
    ...state,
    library: {
      ...layout,
      folders: layout.folders.map((f) =>
        f.id === folderId ? { ...f, name: clean, updatedAt: new Date().toISOString() } : f,
      ),
    },
  };
}

export function deleteLibraryFolder(
  state: WorkspaceState,
  folderId: string,
): WorkspaceState {
  const layout = normalizeLibraryLayout(state);
  const target = layout.folders.find((f) => f.id === folderId);
  if (!target) return state;
  return {
    ...state,
    library: {
      ...layout,
      folders: layout.folders.filter((f) => f.id !== folderId),
      folderOrder: layout.folderOrder.filter((id) => id !== folderId),
      rootOrder: [...target.itemIds, ...layout.rootOrder],
    },
  };
}

export function moveLibraryItemToFolder(
  state: WorkspaceState,
  itemId: string,
  targetFolderId: string | null,
): WorkspaceState {
  if (!state.saved.includes(itemId)) return state;
  const layout = normalizeLibraryLayout(state);
  const folders = layout.folders.map((f) => {
    const cleaned = f.itemIds.filter((id) => id !== itemId);
    if (f.id === targetFolderId) {
      return {
        ...f,
        itemIds: [...cleaned, itemId],
        updatedAt: new Date().toISOString(),
      };
    }
    return { ...f, itemIds: cleaned };
  });
  const rootOrder = layout.rootOrder.filter((id) => id !== itemId);
  if (targetFolderId === null) {
    rootOrder.push(itemId);
  }
  return {
    ...state,
    library: { ...layout, folders, rootOrder },
  };
}

export function reorderLibraryFolders(
  state: WorkspaceState,
  fromIndex: number,
  toIndex: number,
): WorkspaceState {
  const layout = normalizeLibraryLayout(state);
  return {
    ...state,
    library: {
      ...layout,
      folderOrder: moveInArray(layout.folderOrder, fromIndex, toIndex),
    },
  };
}

export function reorderLibraryItems(
  state: WorkspaceState,
  containerId: "root" | string,
  fromIndex: number,
  toIndex: number,
): WorkspaceState {
  const layout = normalizeLibraryLayout(state);
  if (containerId === "root") {
    return {
      ...state,
      library: {
        ...layout,
        rootOrder: moveInArray(layout.rootOrder, fromIndex, toIndex),
      },
    };
  }
  return {
    ...state,
    library: {
      ...layout,
      folders: layout.folders.map((f) =>
        f.id === containerId
          ? {
              ...f,
              itemIds: moveInArray(f.itemIds, fromIndex, toIndex),
              updatedAt: new Date().toISOString(),
            }
          : f,
      ),
    },
  };
}

export function groupLibraryItemsIntoFolder(
  state: WorkspaceState,
  firstId: string,
  secondId: string,
  folderName: string,
): { state: WorkspaceState; folderId: string | null } {
  if (firstId === secondId) return { state, folderId: null };
  return createLibraryFolder(state, folderName, [secondId, firstId]);
}

/**
 * Strips browser-only local IndexedDB blob references before cloud sync,
 * ensuring binary/local-only image IDs never leak across devices.
 */
export function prepareStateForCloudSync(state: WorkspaceState): WorkspaceState {
  if (!state.connectedProjects?.length) return state;
  return {
    ...state,
    connectedProjects: state.connectedProjects.map((project) => {
      const rest = { ...project };
      delete rest.headerLocalBlobId;
      const remoteAdditional = project.additionalImages
        ?.filter((img) => Boolean(img.url))
        .map((img) => {
          const nextImg = { ...img };
          delete nextImg.localBlobId;
          return nextImg;
        });
      return {
        ...rest,
        ...(remoteAdditional?.length
          ? { additionalImages: remoteAdditional }
          : { additionalImages: undefined }),
      };
    }),
  };
}

export type WorkspaceMergeResult = {
  state: WorkspaceState;
  ok: boolean;
  hasConflicts: boolean;
  conflictReasons: string[];
  limitExceeded?: WorkspaceLimitError;
  message?: string;
  bytes: number;
  projectCount: number;
  deletedProjectIds: string[];
};

function creativeProjectContentSignature(cp: CreativeProject): string {
  return JSON.stringify({
    ...cp,
    updatedAt: "",
    revision: 0,
  });
}

function mergeIdSetThreeWay(
  localIds: string[],
  cloudIds: string[],
  baseIds: string[] | undefined,
  maxItems: number,
): string[] {
  if (!baseIds) {
    return [...new Set([...localIds, ...cloudIds])].slice(0, maxItems);
  }
  const baseSet = new Set(baseIds);
  const localSet = new Set(localIds);
  const cloudSet = new Set(cloudIds);
  const out: string[] = [];
  for (const id of [...localIds, ...cloudIds]) {
    if (out.includes(id)) continue;
    const inBase = baseSet.has(id);
    const inLocal = localSet.has(id);
    const inCloud = cloudSet.has(id);
    // Keep if present on both sides, or newly added on either side.
    // Honor deletion if it existed in base and was removed on one side.
    if ((inLocal && inCloud) || !inBase) {
      out.push(id);
    }
  }
  return out.slice(0, maxItems);
}

/**
 * Deletion-aware, capacity-safe 3-way (or 2-way with durable tombstones) cross-device merge.
 * - Never resurrects Creative Projects deleted on another device when the surviving copy is stale.
 * - Preserves concurrent disjoint edits (e.g. delete Project A on Device 1 + edit Project B on Device 2).
 * - Never silently evicts existing projects past MAX_CREATIVE_PROJECTS or MAX_SYNC_WORKSPACE_BYTES;
 *   signals `ok: false` + `limitExceeded` so the caller can show an explicit conflict choice.
 */
export function mergeWorkspaceStatesDetailed(
  local: WorkspaceState,
  cloud: WorkspaceState,
  base?: WorkspaceState | null,
): WorkspaceMergeResult {
  const saved = mergeIdSetThreeWay(local.saved, cloud.saved, base?.saved, 100);
  const upvoted = mergeIdSetThreeWay(
    local.upvoted ?? [],
    cloud.upvoted ?? [],
    base?.upvoted,
    200,
  );

  // Merge durable deletion tombstones (keep latest deletedAt per ID)
  const mergedTombstonesMap: Record<string, string> = {};
  for (const source of [cloud.deletedCreativeProjects, local.deletedCreativeProjects]) {
    if (!source) continue;
    for (const [id, iso] of Object.entries(source)) {
      const prev = mergedTombstonesMap[id];
      if (!prev || Date.parse(iso) > Date.parse(prev)) {
        mergedTombstonesMap[id] = iso;
      }
    }
  }

  // Also infer deletions from common baseline if an older client lacked tombstones
  const baseCpById = new Map<string, CreativeProject>();
  for (const cp of base?.creativeProjects ?? []) {
    baseCpById.set(cp.id, cp);
  }
  const localCpById = new Map<string, CreativeProject>();
  for (const cp of local.creativeProjects ?? []) {
    localCpById.set(cp.id, cp);
  }
  const cloudCpById = new Map<string, CreativeProject>();
  for (const cp of cloud.creativeProjects ?? []) {
    cloudCpById.set(cp.id, cp);
  }

  if (base) {
    for (const [id, baseCp] of baseCpById) {
      const missingLocal = !localCpById.has(id);
      const missingCloud = !cloudCpById.has(id);
      if ((missingLocal || missingCloud) && !mergedTombstonesMap[id]) {
        const inferredMs = Math.max(
          Date.parse(baseCp.updatedAt) + 1,
          Date.parse(cloud.board?.updatedAt ?? "") || 0,
          Date.parse(local.board?.updatedAt ?? "") || 0,
        );
        mergedTombstonesMap[id] = new Date(
          Number.isFinite(inferredMs) && inferredMs > 0 ? inferredMs : Date.now(),
        ).toISOString();
      }
    }
  }

  // Merge projects metadata by ID (preferring pinned evidence & thumbnail)
  const projMap = new Map<string, Project>();
  for (const p of [...cloud.projects, ...local.projects]) {
    const prev = projMap.get(p.id);
    projMap.set(
      p.id,
      prev
        ? {
            ...prev,
            ...p,
            evidence: p.evidence ?? prev.evidence,
            thumbnail: p.thumbnail ?? prev.thumbnail,
          }
        : p,
    );
  }

  // Merge connected projects by ID (honor deletions vs base; preserve local IndexedDB blob IDs)
  const baseConnIds = base ? new Set((base.connectedProjects ?? []).map((c) => c.id)) : null;
  const localConnIds = new Set((local.connectedProjects ?? []).map((c) => c.id));
  const cloudConnIds = new Set((cloud.connectedProjects ?? []).map((c) => c.id));
  const connMap = new Map<string, ConnectedProject>();
  for (const c of [...(cloud.connectedProjects ?? []), ...(local.connectedProjects ?? [])]) {
    if (
      baseConnIds?.has(c.id) &&
      (!localConnIds.has(c.id) || !cloudConnIds.has(c.id))
    ) {
      continue;
    }
    const prev = connMap.get(c.id);
    connMap.set(
      c.id,
      prev
        ? {
            ...prev,
            ...c,
            headerLocalBlobId: c.headerLocalBlobId ?? prev.headerLocalBlobId,
          }
        : c,
    );
  }

  // Deletion-aware Creative Projects merge
  const allCreativeIds = new Set<string>([
    ...cloudCpById.keys(),
    ...localCpById.keys(),
  ]);
  const keptProjects: CreativeProject[] = [];
  const conflictCopies: CreativeProject[] = [];
  const conflictReasons: string[] = [];
  const deletedProjectIds: string[] = [];

  for (const id of allCreativeIds) {
    const localCp = localCpById.get(id);
    const cloudCp = cloudCpById.get(id);
    const baseCp = baseCpById.get(id);
    const deletedAtIso = mergedTombstonesMap[id];
    const deletedAtMs = deletedAtIso ? Date.parse(deletedAtIso) : NaN;

    if (deletedAtIso && Number.isFinite(deletedAtMs)) {
      const survivor = localCp ?? cloudCp;
      if (!survivor) {
        deletedProjectIds.push(id);
        continue;
      }
      const survivorMs = Date.parse(survivor.updatedAt);
      const changedSinceBase = baseCp
        ? creativeProjectContentSignature(survivor) !==
          creativeProjectContentSignature(baseCp)
        : false;
      const isDeleteVsEditConflict = baseCp
        ? changedSinceBase
        : Number.isFinite(survivorMs) && survivorMs > deletedAtMs;

      if (!isDeleteVsEditConflict) {
        // Stale device still holds an untouched deleted project -> honor deletion, do NOT resurrect.
        deletedProjectIds.push(id);
        continue;
      }

      // True delete-vs-edit conflict on the same project: keep edited copy & flag conflict!
      conflictReasons.push(
        `Project “${survivor.title}” was deleted on one device and edited on another.`,
      );
      keptProjects.push(survivor);
      delete mergedTombstonesMap[id];
      continue;
    }

    if (localCp && !cloudCp) {
      keptProjects.push(localCp);
      continue;
    }
    if (cloudCp && !localCp) {
      keptProjects.push(cloudCp);
      continue;
    }
    if (localCp && cloudCp) {
      const localSig = creativeProjectContentSignature(localCp);
      const cloudSig = creativeProjectContentSignature(cloudCp);
      if (localSig === cloudSig) {
        keptProjects.push(localCp.revision >= cloudCp.revision ? localCp : cloudCp);
        continue;
      }
      if (baseCp) {
        const baseSig = creativeProjectContentSignature(baseCp);
        const localChanged = localSig !== baseSig;
        const cloudChanged = cloudSig !== baseSig;
        if (localChanged && !cloudChanged) {
          keptProjects.push({
            ...localCp,
            revision: Math.max(localCp.revision, cloudCp.revision) + 1,
          });
          continue;
        }
        if (cloudChanged && !localChanged) {
          keptProjects.push({
            ...cloudCp,
            revision: Math.max(localCp.revision, cloudCp.revision) + 1,
          });
          continue;
        }
      }
      // Genuine concurrent edit to the same project on both devices -> keep both & flag conflict
      const localNewer = Date.parse(localCp.updatedAt) >= Date.parse(cloudCp.updatedAt);
      const winner = localNewer ? localCp : cloudCp;
      const other = localNewer ? cloudCp : localCp;
      keptProjects.push({
        ...winner,
        revision: Math.max(localCp.revision, cloudCp.revision) + 1,
      });
      conflictCopies.push({
        ...other,
        id: createPrefixedId("cp-merge", 8),
        title: `${other.title} (synced copy)`.slice(0, 120),
        revision: 1,
      });
      conflictReasons.push(
        `Project “${winner.title}” was edited differently on both devices.`,
      );
    }
  }

  // Never silently evict projects via .slice(0, 60)
  const creativeProjects = [...keptProjects, ...conflictCopies];
  const survivingCreativeIds = new Set(creativeProjects.map((cp) => cp.id));
  const deletedCreativeProjects = pruneDeletedTombstones(mergedTombstonesMap);

  // Merge library folders by ID (honor folder deletions vs base)
  const localLayout = normalizeLibraryLayout(local);
  const cloudLayout = normalizeLibraryLayout(cloud);
  const baseFolderIds = base
    ? new Set(normalizeLibraryLayout(base).folders.map((f) => f.id))
    : null;
  const localFolderIds = new Set(localLayout.folders.map((f) => f.id));
  const cloudFolderIds = new Set(cloudLayout.folders.map((f) => f.id));
  const folderMap = new Map<string, LibraryFolder>();
  for (const f of [...cloudLayout.folders, ...localLayout.folders]) {
    if (
      baseFolderIds?.has(f.id) &&
      (!localFolderIds.has(f.id) || !cloudFolderIds.has(f.id))
    ) {
      continue;
    }
    const prev = folderMap.get(f.id);
    folderMap.set(
      f.id,
      prev
        ? {
            ...prev,
            ...(Date.parse(f.updatedAt) >= Date.parse(prev.updatedAt) ? f : prev),
            itemIds: [...new Set([...prev.itemIds, ...f.itemIds])],
          }
        : f,
    );
  }
  const mergedLibrary = sanitizeLibraryLayout(
    {
      viewMode: localLayout.viewMode,
      folderOrder: [
        ...new Set([...localLayout.folderOrder, ...cloudLayout.folderOrder]),
      ].filter((id) => folderMap.has(id)),
      folders: [...folderMap.values()],
      rootOrder: [
        ...new Set([...localLayout.rootOrder, ...cloudLayout.rootOrder]),
      ],
    },
    saved,
  );

  // Reconcile active board without resurrecting deleted board links
  const sanitizeBoardRef = (b: BoardDetails | undefined): BoardDetails | undefined => {
    if (!b) return undefined;
    if (b.linkedProjectId && !survivingCreativeIds.has(b.linkedProjectId)) {
      return { ...b, linkedProjectId: null };
    }
    return b;
  };
  const localBoardClean = sanitizeBoardRef(local.board);
  const cloudBoardClean = sanitizeBoardRef(cloud.board);
  const localWasDeletedBoard = Boolean(
    local.board?.linkedProjectId &&
      !survivingCreativeIds.has(local.board.linkedProjectId),
  );
  const cloudWasDeletedBoard = Boolean(
    cloud.board?.linkedProjectId &&
      !survivingCreativeIds.has(cloud.board.linkedProjectId),
  );

  let mergedBoard: BoardDetails | undefined;
  let boardWinner: "local" | "cloud" | "both" = "both";
  if (localWasDeletedBoard && !cloudWasDeletedBoard && cloudBoardClean) {
    mergedBoard = cloudBoardClean;
    boardWinner = "cloud";
  } else if (cloudWasDeletedBoard && !localWasDeletedBoard && localBoardClean) {
    mergedBoard = localBoardClean;
    boardWinner = "local";
  } else if (localBoardClean && cloudBoardClean) {
    const baseBoardSig = base?.board
      ? JSON.stringify({ ...base.board, updatedAt: "" })
      : null;
    const localBoardSig = JSON.stringify({ ...localBoardClean, updatedAt: "" });
    const cloudBoardSig = JSON.stringify({ ...cloudBoardClean, updatedAt: "" });
    if (baseBoardSig && localBoardSig !== baseBoardSig && cloudBoardSig === baseBoardSig) {
      mergedBoard = localBoardClean;
      boardWinner = "local";
    } else if (baseBoardSig && cloudBoardSig !== baseBoardSig && localBoardSig === baseBoardSig) {
      mergedBoard = cloudBoardClean;
      boardWinner = "cloud";
    } else if (
      Date.parse(localBoardClean.updatedAt ?? "") >=
      Date.parse(cloudBoardClean.updatedAt ?? "")
    ) {
      mergedBoard = localBoardClean;
      boardWinner = "local";
    } else {
      mergedBoard = cloudBoardClean;
      boardWinner = "cloud";
    }
  } else {
    mergedBoard = localBoardClean ?? cloudBoardClean;
    boardWinner = localBoardClean ? "local" : "cloud";
  }

  // Keep active board messages & selected sources aligned with the winning board when linked,
  // or merge disjoint messages/selected cleanly.
  let selected: string[];
  let messages: Message[];
  const winningLinkedProject = mergedBoard?.linkedProjectId
    ? creativeProjects.find((cp) => cp.id === mergedBoard?.linkedProjectId)
    : undefined;

  if (winningLinkedProject) {
    selected = [...winningLinkedProject.selected];
    messages = [...winningLinkedProject.messages];
    mergedBoard = {
      ...mergedBoard,
      title: winningLinkedProject.title,
      guidelines: winningLinkedProject.guidelines,
      preferences: winningLinkedProject.preferences,
      parameters: winningLinkedProject.parameters,
      goals: [...winningLinkedProject.goals],
      milestones: [...winningLinkedProject.milestones],
      requestedResearch: [...winningLinkedProject.requestedResearch],
      instructAgentToBegin: winningLinkedProject.instructAgentToBegin,
      licensingReport: winningLinkedProject.licensingReport,
      linkedOutcomeRepo: winningLinkedProject.linkedOutcomeRepo,
      publishedCardId: winningLinkedProject.publishedCardId,
      publishedAt: winningLinkedProject.publishedAt,
      updatedAt: winningLinkedProject.updatedAt,
    };
  } else if (boardWinner === "local" && cloudWasDeletedBoard) {
    selected = [...local.selected];
    messages = [...local.messages];
  } else if (boardWinner === "cloud" && localWasDeletedBoard) {
    selected = [...cloud.selected];
    messages = [...cloud.messages];
  } else {
    selected = mergeIdSetThreeWay(local.selected, cloud.selected, base?.selected, 100);
    const msgMap = new Map<string, Message>();
    for (const m of [...cloud.messages, ...local.messages]) {
      msgMap.set(m.id, m);
    }
    messages = [...msgMap.values()].slice(-200);
  }

  const mergedSavedNotesMap: Record<string, SavedProjectNote> = {};
  const allNoteIds = new Set<string>([
    ...Object.keys(cloud.savedNotes ?? {}),
    ...Object.keys(local.savedNotes ?? {}),
  ]);
  for (const id of allNoteIds) {
    const localNote = local.savedNotes?.[id];
    const cloudNote = cloud.savedNotes?.[id];
    const baseNote = base?.savedNotes?.[id];
    if (localNote && cloudNote) {
      const localMs = Date.parse(localNote.updatedAt ?? "") || 0;
      const cloudMs = Date.parse(cloudNote.updatedAt ?? "") || 0;
      mergedSavedNotesMap[id] = localMs >= cloudMs ? localNote : cloudNote;
    } else if (localNote) {
      const removedInCloud = Boolean(baseNote && !cloudNote);
      const changedLocally =
        !baseNote ||
        baseNote.why !== localNote.why ||
        baseNote.role !== localNote.role;
      if (!removedInCloud || changedLocally) {
        mergedSavedNotesMap[id] = localNote;
      }
    } else if (cloudNote) {
      const removedLocally = Boolean(baseNote && !localNote);
      const changedInCloud =
        !baseNote ||
        baseNote.why !== cloudNote.why ||
        baseNote.role !== cloudNote.role;
      if (!removedLocally || changedInCloud) {
        mergedSavedNotesMap[id] = cloudNote;
      }
    }
  }
  const mergedSavedNotes = sanitizeSavedProjectNotes(mergedSavedNotesMap);

  const mergedState: WorkspaceState = {
    version: 2,
    selected,
    saved,
    ...(upvoted.length ? { upvoted } : {}),
    ...(mergedSavedNotes ? { savedNotes: mergedSavedNotes } : {}),
    messages,
    projects: [...projMap.values()].slice(0, 500),
    ...(mergedBoard ? { board: mergedBoard } : {}),
    ...(creativeProjects.length ? { creativeProjects } : {}),
    ...(deletedCreativeProjects ? { deletedCreativeProjects } : {}),
    ...(mergedLibrary ? { library: mergedLibrary } : {}),
    ...(connMap.size ? { connectedProjects: [...connMap.values()] } : {}),
  };

  const limits = checkWorkspaceLimits(mergedState);
  if (!limits.ok) {
    return {
      state: mergedState,
      ok: false,
      hasConflicts: true,
      conflictReasons: [...conflictReasons, limits.message],
      limitExceeded: limits.error,
      message: limits.message,
      bytes: limits.bytes,
      projectCount: limits.projectCount,
      deletedProjectIds,
    };
  }

  return {
    state: mergedState,
    ok: true,
    hasConflicts: conflictReasons.length > 0,
    conflictReasons,
    bytes: limits.bytes,
    projectCount: limits.projectCount,
    deletedProjectIds,
  };
}

/**
 * Deterministic entity-level cross-device merge for BoardSync conflicts:
 * honors durable deletion tombstones (and optional common baseline) so stale
 * clients never resurrect deleted projects.
 */
export function mergeWorkspaceStates(
  local: WorkspaceState,
  cloud: WorkspaceState,
  base?: WorkspaceState | null,
): WorkspaceState {
  return mergeWorkspaceStatesDetailed(local, cloud, base).state;
}

/**
 * Collect every project the current user has given a thumbs-up, regardless of
 * active search query, category, facet filters, or whether it is bookmarked.
 */
export function collectLikedProjects(options: {
  allKnownProjects: Project[];
  upvotedIds: string[];
  communityLikedProjects?: Project[];
  sort?: string;
}): Project[] {
  const {
    allKnownProjects,
    upvotedIds,
    communityLikedProjects = [],
    sort = "featured",
  } = options;

  const likedIdSet = new Set<string>(upvotedIds);
  for (const cp of communityLikedProjects) {
    likedIdSet.add(cp.id);
  }
  if (likedIdSet.size === 0) return [];

  const byId = new Map<string, Project>();
  for (const p of allKnownProjects) {
    if (likedIdSet.has(p.id) && !byId.has(p.id)) {
      byId.set(p.id, p);
    }
  }
  for (const cp of communityLikedProjects) {
    if (likedIdSet.has(cp.id) && !byId.has(cp.id)) {
      byId.set(cp.id, cp);
    }
  }

  // Order most-recently upvoted first by default, then apply explicit sort
  const ordered: Project[] = [];
  for (const id of [...upvotedIds].reverse()) {
    const match = byId.get(id);
    if (match) {
      ordered.push(match);
      byId.delete(id);
    }
  }
  for (const remaining of byId.values()) {
    ordered.push(remaining);
  }

  if (sort === "name") {
    return [...ordered].sort((a, b) => a.name.localeCompare(b.name));
  }
  if (sort === "stars") {
    return [...ordered].sort((a, b) => (b.stars ?? -1) - (a.stars ?? -1));
  }
  if (sort === "updated") {
    return [...ordered].sort(
      (a, b) =>
        (Date.parse(b.updatedAt ?? "") || 0) -
        (Date.parse(a.updatedAt ?? "") || 0),
    );
  }
  return ordered;
}
