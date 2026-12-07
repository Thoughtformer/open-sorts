export const contextualTipsStorageKey = "open-sorts.tips.v1";

export type ContextualTipId =
  | "board-intro"
  | "explore-intro"
  | "saved-intro"
  | "connect-repo"
  | "licensing-details"
  | "explore-save"
  | "board-jot"
  | "board-plan"
  | "sync-open"
  | "export-open";

export type ContextualTipDefinition = {
  id: ContextualTipId;
  title: string;
  body: string;
};

export const SOURCE_BOARD_INTRO_COPY =
  "Save and organize open-source projects. Create your own ideas. Take notes. Export for your agent when you're ready to start working on a project idea.";

export const EXPLORE_INTRO_COPY =
  "Find open sources worth exploring. Search public GitHub and GitLab tools in plain language, save favorites with a quick why-note, or jump straight to original sources.";

export const SAVED_INTRO_COPY =
  "Projects worth keeping. Private on this device. Search by project name or your own why-notes, or move sources onto a board.";

export const CONNECT_REPO_INTRO_COPY =
  "Bring in your GitHub or GitLab repo with an editable description and cover images. Private repos stay private by default, and OpenSorts never changes repository visibility on GitHub or GitLab.";

export const LICENSING_DETAILS_INTRO_COPY =
  "OpenSorts checks repository license evidence in the background when you create boards via Discovery or Upload. This report explains what was found and what remains unknown in plain English—it is source evidence, not legal advice, and is included in Markdown/ZIP project exports.";

export const CONTEXTUAL_TIPS: Record<ContextualTipId, ContextualTipDefinition> = {
  "board-intro": {
    id: "board-intro",
    title: "Source board",
    body: SOURCE_BOARD_INTRO_COPY,
  },
  "explore-intro": {
    id: "explore-intro",
    title: "Explore open sources",
    body: EXPLORE_INTRO_COPY,
  },
  "saved-intro": {
    id: "saved-intro",
    title: "Saved Library",
    body: SAVED_INTRO_COPY,
  },
  "connect-repo": {
    id: "connect-repo",
    title: "Connect Repository",
    body: CONNECT_REPO_INTRO_COPY,
  },
  "licensing-details": {
    id: "licensing-details",
    title: "Licensing report",
    body: LICENSING_DETAILS_INTRO_COPY,
  },
  "explore-save": {
    id: "explore-save",
    title: "Quick save & why-note",
    body: "Tap the bookmark on any card to keep it in Saved library. You can add a 1-line note on what you would use it for without leaving your search.",
  },
  "board-jot": {
    id: "board-jot",
    title: "Private by default",
    body: "Jot rough thoughts here at any time. Your notes stay private on this device unless you choose to sync or export them.",
  },
  "board-plan": {
    id: "board-plan",
    title: "Optional structure",
    body: "Guidelines, goals, milestones, and research requests are all optional. Add only what helps your idea move forward.",
  },
  "sync-open": {
    id: "sync-open",
    title: "Optional cross-device sync",
    body: "Guest mode stores everything in this browser. Sign in only if you want private sync across your own devices.",
  },
  "export-open": {
    id: "export-open",
    title: "Portable agent handoff",
    body: "Review exactly what travels before you copy or download. Exports include only your notes and chosen source links — never credentials or upstream code.",
  },
};

export function parseDismissedTips(raw: string | null): Set<ContextualTipId> {
  if (!raw) return new Set();
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    const valid = new Set<ContextualTipId>(
      Object.keys(CONTEXTUAL_TIPS) as ContextualTipId[],
    );
    return new Set(
      parsed.filter((item): item is ContextualTipId =>
        typeof item === "string" && valid.has(item as ContextualTipId),
      ),
    );
  } catch {
    return new Set();
  }
}

export function serializeDismissedTips(dismissed: Iterable<ContextualTipId>): string {
  return JSON.stringify([...new Set(dismissed)]);
}

export function readDismissedTips(): Set<ContextualTipId> {
  try {
    return parseDismissedTips(localStorage.getItem(contextualTipsStorageKey));
  } catch {
    return new Set();
  }
}

export function isTipDismissed(id: ContextualTipId): boolean {
  return readDismissedTips().has(id);
}

export function dismissContextualTip(id: ContextualTipId): Set<ContextualTipId> {
  const next = readDismissedTips();
  next.add(id);
  try {
    localStorage.setItem(contextualTipsStorageKey, serializeDismissedTips(next));
  } catch {
    // Ignore restricted browser storage errors.
  }
  return next;
}

export const CONTEXTUAL_TIP_ORDER: readonly ContextualTipId[] = [
  "board-intro",
  "explore-intro",
  "saved-intro",
  "connect-repo",
  "licensing-details",
  "explore-save",
  "board-jot",
  "board-plan",
  "sync-open",
  "export-open",
];

export function replayContextualTip(id: ContextualTipId): Set<ContextualTipId> {
  const next = readDismissedTips();
  next.delete(id);
  try {
    localStorage.setItem(contextualTipsStorageKey, serializeDismissedTips(next));
  } catch {
    // Ignore restricted browser storage errors.
  }
  return next;
}

export function resetAllContextualTips(): void {
  try {
    localStorage.removeItem(contextualTipsStorageKey);
  } catch {
    // Ignore restricted browser storage errors.
  }
}
