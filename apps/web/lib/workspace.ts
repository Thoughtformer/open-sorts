import { isLedIdea } from "./led-pilot.ts";
import { createLocalUuid } from "./id.ts";
import {
  catalog,
  curatedCatalog,
  findProjects,
  categories,
  type Project,
  type SourceEvidence,
} from "./catalog.ts";
import { safeOfficialSiteUrl, safeThumbnailUrl } from "./thumbnails.ts";
import { annotateProject } from "./taxonomy.ts";
import { enrichProjectSignals } from "./discovery-quality.ts";
import {
  sanitizeBoardDetails,
  sanitizeConnectedProjects,
  sanitizeCreativeProjects,
  sanitizeDeletedCreativeProjects,
  sanitizeLibraryLayout,
  sanitizeSavedProjectNotes,
  type BoardDetails,
  type ConnectedProject,
  type CreativeProject,
  type LibraryLayout,
  type SavedProjectNote,
} from "./workspace-extensions.ts";
export * from "./workspace-extensions.ts";
export const storageKey = "open-sorts-workspace-v1";
// Read the old key on first load so existing local work survives the rename.
export const legacyStorageKey = "open-sauce-workspace-v1";
export type Message = {
  id: string;
  role: "user" | "assistant";
  text: string;
  createdAt?: string;
  projectIds?: string[];
};
export type WorkspaceState = {
  version: 2;
  selected: string[];
  saved: string[];
  upvoted?: string[];
  savedNotes?: Record<string, SavedProjectNote>;
  messages: Message[];
  projects: Project[];
  board?: BoardDetails;
  creativeProjects?: CreativeProject[];
  deletedCreativeProjects?: Record<string, string>;
  library?: LibraryLayout;
  connectedProjects?: ConnectedProject[];
};
export const initialState: WorkspaceState = {
  version: 2,
  selected: [],
  saved: [],
  messages: [],
  projects: [],
};
export function removeFromBoard(
  state: WorkspaceState,
  id: string,
): WorkspaceState {
  if (!state.selected.includes(id)) return state;
  return {
    ...state,
    selected: state.selected.filter((item) => item !== id),
  };
}
export function toggleLocalUpvote(
  state: WorkspaceState,
  id: string,
): WorkspaceState {
  const current = state.upvoted ?? [];
  const next = current.includes(id)
    ? current.filter((item) => item !== id)
    : [...current, id].slice(0, 200);
  if (!next.length) {
    const rest = { ...state };
    delete rest.upvoted;
    return rest;
  }
  return { ...state, upvoted: next };
}
export function allProjects(state: WorkspaceState) {
  const byId = new Map(catalog.map((p) => [p.id, enrichProjectSignals(p)]));
  curatedCatalog.forEach((p) => {
    if (!byId.has(p.id)) {
      byId.set(p.id, enrichProjectSignals(p));
    }
  });
  state.projects.forEach((p) => {
    const base = byId.get(p.id);
    const merged: Project = base
      ? {
          ...base,
          ...p,
          evidence: p.evidence ?? base.evidence,
          thumbnail: p.thumbnail ?? base.thumbnail,
          categoryIds:
            base.categoryIds?.length || p.categoryIds?.length
              ? [
                  ...new Set([
                    ...(base.categoryIds ?? []),
                    ...(p.categoryIds ?? []),
                  ]),
                ]
              : undefined,
          editorialSources: base.editorialSources ?? p.editorialSources,
          vetted: p.vetted ?? base.vetted,
        }
      : p;
    byId.set(p.id, enrichProjectSignals(annotateProject(merged)));
  });
  (state.connectedProjects ?? []).forEach((c) => {
    byId.set(c.id, c);
  });
  return [...byId.values()];
}
export function registerProjects(
  state: WorkspaceState,
  projects: Project[],
): WorkspaceState {
  const byId = new Map(state.projects.map((p) => [p.id, p]));
  projects.forEach((p) => {
    const old = byId.get(p.id);
    byId.set(p.id, {
      ...old,
      ...p,
      evidence: p.evidence ?? old?.evidence,
      thumbnail: p.thumbnail ?? old?.thumbnail,
    });
  });
  const priority = new Set([
    ...state.selected,
    ...state.saved,
    ...(state.upvoted ?? []),
    ...projects.map((p) => p.id),
  ]);
  const items = [...byId.values()];
  return {
    ...state,
    projects: [
      ...items.filter((p) => priority.has(p.id)),
      ...items.filter((p) => !priority.has(p.id)).reverse(),
    ].slice(0, 500),
  };
}
function storedProject(value: unknown): Project | null {
  if (!value || typeof value !== "object") return null;
  const p = value as Record<string, unknown>;
  const knownCuratedNonForge =
    typeof p.id === "string" && p.id.startsWith("curated:")
      ? curatedCatalog.find((item) => item.id === p.id)
      : undefined;
  if (knownCuratedNonForge) {
    return knownCuratedNonForge;
  }
  if (
    typeof p.repo !== "string" ||
    !/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,99}(?:\/[a-zA-Z0-9_.-]{1,100}){1,8}$/.test(
      p.repo,
    ) ||
    p.repo.split("/").some((x) => x === "." || x === "..")
  )
    return null;
  const origin = p.origin === "gitlab" ? "gitlab" : "github";
  const known = catalog.find(
    (item) =>
      item.id === p.id &&
      item.repo.toLowerCase() === String(p.repo).toLowerCase(),
  );
  if (
    !known &&
    (p.id !== `${origin}:${p.repo.toLowerCase()}` || p.origin !== origin)
  )
    return null;
  const string = (key: string, fallback: string, max = 700) =>
    typeof p[key] === "string" ? (p[key] as string).slice(0, max) : fallback;
  const arts = new Set(catalog.map((p) => p.art));
  let evidence: SourceEvidence | undefined;
  const e = p.evidence as Partial<SourceEvidence> | undefined;
  const path = (x: unknown) =>
    typeof x === "string" &&
    x.length < 500 &&
    !x.split("/").some((y) => y === "..")
      ? x
      : null;
  if (e && typeof e.revision === "string" && /^[a-f0-9]{40}$/i.test(e.revision)) {
    const additionalLicensePaths = Array.isArray(e.additionalLicensePaths)
      ? e.additionalLicensePaths
          .map(path)
          .filter((x): x is string => x !== null)
          .slice(0, 8)
      : undefined;
    const licenseStatus =
      e.licenseStatus === "single-spdx" ||
      e.licenseStatus === "dual-or-multi-file" ||
      e.licenseStatus === "custom-or-unrecognized" ||
      e.licenseStatus === "missing"
        ? e.licenseStatus
        : undefined;
    const retrievalMode =
      e.retrievalMode === "ref-and-raw" || e.retrievalMode === "rest-api"
        ? e.retrievalMode
        : undefined;
    evidence = {
      revision: e.revision,
      checkedAt:
        typeof e.checkedAt === "string" ? e.checkedAt.slice(0, 40) : "",
      license: typeof e.license === "string" ? e.license.slice(0, 80) : null,
      licensePath: path(e.licensePath),
      ...(additionalLicensePaths?.length ? { additionalLicensePaths } : {}),
      ...(licenseStatus ? { licenseStatus } : {}),
      ...(typeof e.licenseExcerpt === "string"
        ? { licenseExcerpt: e.licenseExcerpt.slice(0, 400) }
        : {}),
      readmePath: path(e.readmePath),
      readmeExcerpt:
        typeof e.readmeExcerpt === "string"
          ? e.readmeExcerpt.slice(0, 1800)
          : null,
      ...(retrievalMode ? { retrievalMode } : {}),
    };
  }
  const source = `https://${origin === "gitlab" ? "gitlab.com" : "github.com"}/${p.repo}`;
  const homepage =
    typeof p.homepage === "string" ? safeOfficialSiteUrl(p.homepage) ?? undefined : undefined;
  const t = p.thumbnail as
    | {
        url?: unknown;
        creditUrl?: unknown;
        creditLabel?: unknown;
        kind?: unknown;
        animated?: unknown;
      }
    | undefined;
  const creditSite =
    t && typeof t.creditUrl === "string"
      ? safeOfficialSiteUrl(t.creditUrl)
      : null;
  const allowedThumbHost = creditSite
    ? new URL(creditSite).hostname.toLowerCase().replace(/^www\./, "")
    : homepage
      ? new URL(homepage).hostname.toLowerCase().replace(/^www\./, "")
      : undefined;
  const validThumbUrl =
    t && typeof t.url === "string"
      ? safeThumbnailUrl(t.url, { allowedHost: allowedThumbHost })
      : null;
  const validCreditUrl =
    t &&
    typeof t.creditUrl === "string" &&
    (t.creditUrl.startsWith(source + "/blob/") || Boolean(creditSite))
      ? t.creditUrl
      : null;
  const thumbnail =
    validThumbUrl && validCreditUrl
      ? {
          url: validThumbUrl,
          creditUrl: validCreditUrl,
          ...(typeof t?.creditLabel === "string"
            ? { creditLabel: t.creditLabel.slice(0, 120) }
            : {}),
          ...(t?.kind === "screenshot"
            ? { kind: "screenshot" as const }
            : t?.kind === "header"
              ? { kind: "header" as const }
              : t?.kind === "media"
                ? { kind: "media" as const }
                : {}),
          ...(t?.animated === true ? { animated: true } : {}),
        }
      : undefined;
  return annotateProject({
    id: p.id as string,
    repo: p.repo,
    source,
    origin,
    name: string("name", p.repo.split("/").at(-1)!, 100),
    title: string("title", p.repo, 150),
    description: string("description", "No description available."),
    category:
      typeof p.category === "string" && categories.includes(p.category)
        ? p.category
        : "Everyday life",
    art: typeof p.art === "string" && arts.has(p.art) ? p.art : "notes",
    keywords: Array.isArray(p.keywords)
      ? p.keywords
          .filter((x): x is string => typeof x === "string")
          .slice(0, 20)
          .map((x) => x.slice(0, 80))
      : [],
    possibilities: Array.isArray(p.possibilities)
      ? p.possibilities
          .filter((x): x is string => typeof x === "string")
          .slice(0, 5)
          .map((x) => x.slice(0, 250))
      : [],
    requirements: string(
      "requirements",
      "Requirements have not been inspected.",
    ),
    license: typeof p.license === "string" ? p.license.slice(0, 80) : null,
    updatedAt: string("updatedAt", "", 40),
    discoveredAt: string("discoveredAt", "", 40),
    defaultBranch: string("defaultBranch", "", 250),
    stars:
      typeof p.stars === "number" && Number.isFinite(p.stars)
        ? Math.max(0, p.stars)
        : 0,
    ...(p.archived === true ? { archived: true } : {}),
    ...(p.fork === true ? { fork: true } : {}),
    ...(typeof p.requestedRepo === "string" &&
    /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,99}\/[a-zA-Z0-9_.-]{1,100}$/.test(p.requestedRepo)
      ? { requestedRepo: p.requestedRepo }
      : {}),
    ...(evidence ? { evidence } : {}),
    ...(thumbnail ? { thumbnail } : {}),
  });
}
export function readState(raw: string | null): {
  state: WorkspaceState;
  recovered: boolean;
} {
  if (!raw) return { state: { ...initialState }, recovered: false };
  try {
    const data = JSON.parse(raw);
    if (
      !data ||
      ![1, 2].includes(data.version) ||
      !Array.isArray(data.selected) ||
      !Array.isArray(data.saved) ||
      !Array.isArray(data.messages)
    )
      throw new Error("Invalid workspace");
    const projects: Project[] =
      data.version === 2 && Array.isArray(data.projects)
        ? data.projects
            .slice(0, 500)
            .map(storedProject)
            .filter((p: Project | null): p is Project => p !== null)
        : [];
    const connectedProjects = sanitizeConnectedProjects(data.connectedProjects);
    const validIds = new Set(
      [...catalog, ...curatedCatalog, ...projects, ...connectedProjects].map(
        (p) => p.id,
      ),
    );
    const ids = (values: unknown[]) => [
      ...new Set(
        values.filter(
          (x): x is string => typeof x === "string" && validIds.has(x),
        ),
      ),
    ];
    const messages: Message[] = data.messages
      .filter(
        (m: unknown): m is Message =>
          !!m &&
          typeof m === "object" &&
          "id" in m &&
          typeof m.id === "string" &&
          "text" in m &&
          typeof m.text === "string" &&
          "role" in m &&
          (m.role === "user" || m.role === "assistant"),
      )
      .slice(-200)
      .map((m: Message) => ({
        id: m.id.slice(0, 100),
        role: m.role,
        text: m.text.slice(0, 10000),
        ...(typeof m.createdAt === "string" && Number.isFinite(Date.parse(m.createdAt))
          ? { createdAt: m.createdAt.slice(0, 40) }
          : {}),
        ...(Array.isArray(m.projectIds)
          ? { projectIds: ids(m.projectIds) }
          : {}),
      }));
    const upvoted = Array.isArray(data.upvoted)
      ? ids(data.upvoted).slice(0, 200)
      : [];
    const saved = ids(data.saved).slice(0, 100);
    const selected = ids(data.selected).slice(0, 100);
    const savedNotes = sanitizeSavedProjectNotes(data.savedNotes, validIds);
    const creativeProjects = sanitizeCreativeProjects(
      data.creativeProjects,
      validIds,
    );
    const deletedCreativeProjects = sanitizeDeletedCreativeProjects(
      data.deletedCreativeProjects,
    );
    const validCreativeIds = new Set(creativeProjects.map((cp) => cp.id));
    const board = sanitizeBoardDetails(data.board, validCreativeIds);
    const library = sanitizeLibraryLayout(data.library, saved);
    return {
      state: {
        version: 2,
        projects,
        selected,
        saved,
        ...(upvoted.length ? { upvoted } : {}),
        ...(savedNotes ? { savedNotes } : {}),
        messages,
        ...(board ? { board } : {}),
        ...(creativeProjects.length ? { creativeProjects } : {}),
        ...(deletedCreativeProjects ? { deletedCreativeProjects } : {}),
        ...(library ? { library } : {}),
        ...(connectedProjects.length ? { connectedProjects } : {}),
      },
      recovered:
        selected.length !== data.selected.length ||
        saved.length !== data.saved.length ||
        (Array.isArray(data.upvoted) && upvoted.length !== data.upvoted.length) ||
        messages.length !== data.messages.length,
    };
  } catch {
    return { state: { ...initialState }, recovered: true };
  }
}
export function addMessage(
  state: WorkspaceState,
  input: string,
): WorkspaceState {
  const text = input.trim().slice(0, 6000);
  if (!text) return state;
  const projects = allProjects(state),
    selected = projects.filter((p) => state.selected.includes(p.id));
  const known = findProjects(text).slice(0, 3);
  let reply: string,
    projectIds: string[] = [];
  if (
    /combin|together|these|selected|merge/i.test(text) &&
    selected.length > 1
  ) {
    projectIds = selected.map((p) => p.id);
    reply = `Your combination idea is saved with ${selected.map((p) => p.name).join(" + ")}. Describe the capability you want from each and what the finished experience should do.\n\nThis workspace has not inspected their interfaces or tested compatibility. Connecting these projects requires license, dependency, and interface review before a build.`;
  } else {
    projectIds = known.map((p) => p.id);
    reply = isLedIdea(text)
      ? "Try the LED simulator to preview color changes without hardware. Use Find foundations below to explore projects for controlling real lights. Check their setup before choosing one."
      : "Your idea is saved. Use Find foundations below to search public GitHub projects for a starting point. You can keep refining the idea here and add projects as you explore.\n\nNo AI request or project modification has been performed. The workspace guide uses basic matching and templates, not an AI model.";
  }
  return {
    ...state,
    messages: [
      ...state.messages,
      { id: createLocalUuid(), role: "user" as const, text },
      {
        id: createLocalUuid(),
        role: "assistant" as const,
        text: reply,
        projectIds,
      },
    ].slice(-200),
  };
}

/**
 * Adds a clean user brainstorm note with a recorded timestamp, without appending
 * an inline template disclaimer bubble. Legacy notes without createdAt are never backfilled.
 */
export function addBoardNote(
  state: WorkspaceState,
  input: string,
  createdAt = new Date().toISOString(),
): WorkspaceState {
  const text = input.trim().slice(0, 6000);
  if (!text) return state;
  return {
    ...state,
    messages: [
      ...state.messages,
      {
        id: createLocalUuid(),
        role: "user" as const,
        text,
        createdAt,
      },
    ].slice(-200),
  };
}
