import { catalog, findProjects } from "./catalog.ts";
export const storageKey = "open-sauce-workspace-v1";
export type Message = {
  id: string;
  role: "user" | "assistant";
  text: string;
  projectIds?: string[];
};
export type WorkspaceState = {
  version: 1;
  selected: string[];
  saved: string[];
  messages: Message[];
};
export const initialState: WorkspaceState = {
  version: 1,
  selected: [],
  saved: [],
  messages: [],
};
const validIds = new Set(catalog.map((p) => p.id));
export function readState(raw: string | null): {
  state: WorkspaceState;
  recovered: boolean;
} {
  if (!raw) return { state: { ...initialState }, recovered: false };
  try {
    const data = JSON.parse(raw);
    if (
      !data ||
      data.version !== 1 ||
      !Array.isArray(data.selected) ||
      !Array.isArray(data.saved) ||
      !Array.isArray(data.messages)
    )
      throw new Error("Invalid workspace");
    const ids = (value: unknown[]) => [
      ...new Set(
        value.filter(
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
    const state: WorkspaceState = {
      version: 1,
      selected: ids(data.selected),
      saved: ids(data.saved),
      messages,
    };
    return {
      state,
      recovered:
        state.selected.length !== data.selected.length ||
        state.saved.length !== data.saved.length ||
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
  const selected = catalog.filter((p) => state.selected.includes(p.id));
  const matches = findProjects(text).slice(0, 3);
  const combination = /combin|together|these|selected|merge/i.test(text);
  let reply: string;
  let projectIds: string[] = [];
  if (combination && selected.length > 1) {
    projectIds = selected.map((p) => p.id);
    reply = `Your combination idea is saved with ${selected.map((p) => p.name).join(" + ")}. A useful next step is to describe which capability you want from each project and what the finished experience should do.\n\nThis prototype has not inspected their interfaces or tested compatibility. Live AI planning will need to check licenses, dependencies, and possible connections before proposing a build.`;
  } else if (matches.length) {
    projectIds = matches.map((p) => p.id);
    reply = `Your idea is saved. Basic keyword matching found ${matches.map((p) => p.name).join(", ")} in the sample catalog. Open a project below to explore it, then add the foundations you want.\n\nWhat would your first useful version let someone do? You can add that detail here. These are sample matches, not an AI feasibility assessment; nothing has been built or changed.`;
  } else if (combination) {
    reply =
      "Your idea is saved. Add at least two projects from Explore to collect a combination here, then describe the parts you want from each. This prototype does not inspect or combine code yet.";
  } else {
    reply =
      "Your idea is saved. There isn’t a clear match in this small sample catalog yet. That doesn’t mean a useful foundation doesn’t exist. Live discovery is a planned next step.\n\nYou can keep describing your idea here, browse for starting points, or export these notes. No AI request or project modification has been performed.";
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
