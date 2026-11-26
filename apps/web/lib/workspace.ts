import {
  catalog,
  findProjects,
  categories,
  type Project,
  type SourceEvidence,
} from "./catalog.ts";
import { safeThumbnailUrl } from "./thumbnails.ts";
import { annotateProject } from "./taxonomy.ts";
export const storageKey = "open-sorts-workspace-v1";
// Read the old key on first load so existing local work survives the rename.
export const legacyStorageKey = "open-sauce-workspace-v1";
export type Message = {
  id: string;
  role: "user" | "assistant";
  text: string;
  projectIds?: string[];
};
export type WorkspaceState = {
  version: 2;
  selected: string[];
  saved: string[];
  messages: Message[];
  projects: Project[];
};
export const initialState: WorkspaceState = {
  version: 2,
  selected: [],
  saved: [],
  messages: [],
  projects: [],
};
export function allProjects(state: WorkspaceState) {
  const byId = new Map(catalog.map((p) => [p.id, p]));
  state.projects.forEach((p) => byId.set(p.id, annotateProject(p)));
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
  if (e && typeof e.revision === "string" && /^[a-f0-9]{40}$/i.test(e.revision))
    evidence = {
      revision: e.revision,
      checkedAt:
        typeof e.checkedAt === "string" ? e.checkedAt.slice(0, 40) : "",
      license: typeof e.license === "string" ? e.license.slice(0, 80) : null,
      licensePath: path(e.licensePath),
      readmePath: path(e.readmePath),
      readmeExcerpt:
        typeof e.readmeExcerpt === "string"
          ? e.readmeExcerpt.slice(0, 1800)
          : null,
    };
  const source = `https://${origin === "gitlab" ? "gitlab.com" : "github.com"}/${p.repo}`;
  const t = p.thumbnail as { url?: unknown; creditUrl?: unknown } | undefined;
  const thumbnail =
    t &&
    typeof t.url === "string" &&
    safeThumbnailUrl(t.url) &&
    typeof t.creditUrl === "string" &&
    t.creditUrl.startsWith(source + "/blob/")
      ? { url: safeThumbnailUrl(t.url)!, creditUrl: t.creditUrl }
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
    const validIds = new Set([...catalog, ...projects].map((p) => p.id));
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
        ...(Array.isArray(m.projectIds)
          ? { projectIds: ids(m.projectIds) }
          : {}),
      }));
    return {
      state: {
        version: 2,
        projects,
        selected: ids(data.selected).slice(0, 100),
        saved: ids(data.saved).slice(0, 100),
        messages,
      },
      recovered:
        ids(data.selected).length !== data.selected.length ||
        ids(data.saved).length !== data.saved.length ||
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
    reply =
      "Your idea is saved. Use Find foundations below to search public GitHub projects for a starting point. You can keep refining the idea here and add projects as you explore.\n\nNo AI request or project modification has been performed. The workspace guide uses basic matching and templates, not an AI model.";
  }
  return {
    ...state,
    messages: [
      ...state.messages,
      { id: crypto.randomUUID(), role: "user" as const, text },
      {
        id: crypto.randomUUID(),
        role: "assistant" as const,
        text: reply,
        projectIds,
      },
    ].slice(-200),
  };
}
