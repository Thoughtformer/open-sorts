import type { CreativeProject, PlanItem } from "./workspace-extensions.ts";
import type { Message } from "./workspace.ts";

export type LinkedOutcomeRepo = {
  origin: "github";
  repo: string;
  source: string;
  name: string;
  description?: string;
  homepage?: string;
  forgeVisibility: "public" | "private";
  license?: string | null;
  verifiedPublic: boolean;
  linkedAt: string;
};

export type JourneyEventKind =
  | "board-created"
  | "note"
  | "goal-added"
  | "goal-completed"
  | "milestone-added"
  | "milestone-completed"
  | "repo-linked"
  | "card-published";

export type ProjectJourneyEvent = {
  id: string;
  kind: JourneyEventKind;
  timestamp: string;
  title: string;
  detail?: string;
  url?: string;
};

export type ProjectJourneyRecap = {
  events: ProjectJourneyEvent[];
  undatedNoteCount: number;
};

export const goalsTipDismissedKey = "open-sorts.tip.goals-milestones.v1";
export const linkRepoTipDismissedKey = "open-sorts.tip.link-repo.v1";

function isValidIso(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

export function sanitizeLinkedOutcomeRepo(raw: unknown): LinkedOutcomeRepo | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const obj = raw as Record<string, unknown>;
  if (
    typeof obj.repo !== "string" ||
    !/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,99}\/[a-zA-Z0-9_.-]{1,100}$/.test(obj.repo)
  ) {
    return undefined;
  }
  if (!isValidIso(obj.linkedAt)) return undefined;
  const repo = obj.repo.trim();
  const source = `https://github.com/${repo}`;
  const name =
    typeof obj.name === "string" && obj.name.trim()
      ? obj.name.trim().slice(0, 120)
      : repo.split("/").at(-1)!;
  const description =
    typeof obj.description === "string" && obj.description.trim()
      ? obj.description.trim().slice(0, 1000)
      : undefined;
  const homepage =
    typeof obj.homepage === "string" && /^https:\/\/[^/\s]+\.[^/\s]+/i.test(obj.homepage.trim())
      ? obj.homepage.trim().slice(0, 300)
      : undefined;
  const forgeVisibility = obj.forgeVisibility === "private" ? "private" : "public";
  const license =
    typeof obj.license === "string" && obj.license.trim()
      ? obj.license.trim().slice(0, 80)
      : null;

  return {
    origin: "github",
    repo,
    source,
    name,
    ...(description ? { description } : {}),
    ...(homepage ? { homepage } : {}),
    forgeVisibility,
    license,
    verifiedPublic: forgeVisibility === "public" && obj.verifiedPublic === true,
    linkedAt: obj.linkedAt.slice(0, 40),
  };
}

/**
 * Builds a chronological recap from documented idea through goals, milestones,
 * and GitHub repo connection using real recorded events and dates ONLY.
 * Never fabricates dates for legacy notes or items that lack recorded timestamps.
 */
export function buildProjectJourneyRecap(input: {
  id?: string;
  title?: string;
  createdAt?: string;
  messages: readonly Message[];
  goals: readonly PlanItem[];
  milestones: readonly PlanItem[];
  linkedOutcomeRepo?: LinkedOutcomeRepo;
  publishedAt?: string;
}): ProjectJourneyRecap {
  const events: ProjectJourneyEvent[] = [];
  let undatedNoteCount = 0;

  if (isValidIso(input.createdAt)) {
    events.push({
      id: `created-${input.id ?? "board"}`,
      kind: "board-created",
      timestamp: input.createdAt,
      title: input.title?.trim()
        ? `Started project board “${input.title.trim()}”`
        : "Started project board",
    });
  }

  let noteNum = 0;
  for (const m of input.messages) {
    if (m.role !== "user") continue;
    noteNum += 1;
    if (isValidIso(m.createdAt)) {
      events.push({
        id: `note-${m.id}`,
        kind: "note",
        timestamp: m.createdAt,
        title: `Documented //note ${noteNum}`,
        detail: m.text.length > 140 ? `${m.text.slice(0, 140)}…` : m.text,
      });
    } else {
      undatedNoteCount += 1;
    }
  }

  for (const goal of input.goals) {
    if (isValidIso(goal.createdAt)) {
      events.push({
        id: `goal-add-${goal.id}`,
        kind: "goal-added",
        timestamp: goal.createdAt,
        title: `Added goal: ${goal.text}`,
      });
    }
    if (goal.done && isValidIso(goal.completedAt)) {
      events.push({
        id: `goal-done-${goal.id}`,
        kind: "goal-completed",
        timestamp: goal.completedAt,
        title: `Completed goal: ${goal.text}`,
      });
    }
  }

  for (const ms of input.milestones) {
    if (isValidIso(ms.createdAt)) {
      events.push({
        id: `ms-add-${ms.id}`,
        kind: "milestone-added",
        timestamp: ms.createdAt,
        title: `Added milestone: ${ms.text}`,
      });
    }
    if (ms.done && isValidIso(ms.completedAt)) {
      events.push({
        id: `ms-done-${ms.id}`,
        kind: "milestone-completed",
        timestamp: ms.completedAt,
        title: `Reached milestone: ${ms.text}`,
      });
    }
  }

  if (input.linkedOutcomeRepo && isValidIso(input.linkedOutcomeRepo.linkedAt)) {
    events.push({
      id: `repo-${input.linkedOutcomeRepo.repo}`,
      kind: "repo-linked",
      timestamp: input.linkedOutcomeRepo.linkedAt,
      title: `Linked GitHub repo ${input.linkedOutcomeRepo.repo}`,
      detail:
        input.linkedOutcomeRepo.forgeVisibility === "public"
          ? "Verified public project link on GitHub"
          : "Linked private repository (kept private)",
      url:
        input.linkedOutcomeRepo.forgeVisibility === "public"
          ? input.linkedOutcomeRepo.source
          : undefined,
    });
  }

  if (isValidIso(input.publishedAt)) {
    events.push({
      id: `published-${input.id ?? "board"}`,
      kind: "card-published",
      timestamp: input.publishedAt,
      title: "Published public OpenSorts project card",
    });
  }

  events.sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));

  return { events, undatedNoteCount };
}

export function buildCreativeProjectJourneyRecap(
  project: CreativeProject,
): ProjectJourneyRecap {
  return buildProjectJourneyRecap({
    id: project.id,
    title: project.title,
    createdAt: project.createdAt,
    messages: project.messages,
    goals: project.goals,
    milestones: project.milestones,
    linkedOutcomeRepo: project.linkedOutcomeRepo,
    publishedAt: project.publishedAt,
  });
}

export function formatProjectJourneyMarkdown(recap: ProjectJourneyRecap): string {
  if (!recap.events.length && !recap.undatedNoteCount) return "";
  const lines = recap.events.map((ev) => {
    const dateLabel = ev.timestamp.slice(0, 10);
    const detailPart = ev.detail ? ` — ${ev.detail.replace(/\r?\n/g, " ")}` : "";
    const linkPart = ev.url ? ` (<${ev.url}>)` : "";
    return `- **${dateLabel}** — ${ev.title}${detailPart}${linkPart}`;
  });
  if (recap.undatedNoteCount > 0) {
    lines.push(
      `- *(Plus ${recap.undatedNoteCount} earlier undated brainstorm note${recap.undatedNoteCount === 1 ? "" : "s"} — dates were not recorded and were not invented.)*`,
    );
  }
  return lines.join("\n");
}
