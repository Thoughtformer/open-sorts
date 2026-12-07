"use client";

import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  Download,
  Flag,
  FolderPlus,
  GitBranch,
  Layers3,
  Lightbulb,
  Link2,
  Lock,
  Pencil,
  Plus,
  Save,
  Scale,
  Search,
  Sparkles,
  Target,
  Trash2,
} from "lucide-react";
import type { Project } from "@/lib/catalog";
import type {
  BoardDetails,
  PlanItem,
  ResearchPrompt,
  WorkspaceState,
} from "@/lib/workspace";
import {
  formatBoardNoteLabel,
  type NoteMetaPreferences,
} from "@/lib/licensing-report";
import {
  buildProjectJourneyRecap,
  linkRepoTipDismissedKey,
} from "@/lib/project-journey";
import { ContextualTip } from "@/components/contextual-tip";
import { DelayedTooltip, InfoPopover } from "@/components/info-popover";
import {
  SOURCE_BOARD_INTRO_COPY,
  type ContextualTipId,
} from "@/lib/contextual-tips";
import { ProjectArt } from "@/components/project-art";
import { StartingPointCard } from "@/components/starting-point-card";
import { createPrefixedId } from "@/lib/id";
import { startingPointFor } from "@/lib/starting-points";

function BrainstormIcon() {
  return (
    <svg
      className="brainstorm-empty-icon"
      data-testid="brainstorm-empty-icon"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      {/* Orange lightning bolts */}
      <path
        className="brainstorm-bolt brainstorm-bolt-left"
        d="M17 7 L11.5 16 H16.5 L13.5 23 L22 13.5 H16.8 L19.5 7 Z"
        stroke="var(--accent)"
        fill="var(--accent-soft)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        className="brainstorm-bolt brainstorm-bolt-right"
        d="M48.5 7 L43 16 H48 L45 23 L53.5 13.5 H48.3 L51 7 Z"
        stroke="var(--accent)"
        fill="var(--accent-soft)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        className="brainstorm-spark"
        d="M32 6 V12 M26 9.5 L28.5 13 M38 9.5 L35.5 13"
        stroke="var(--accent)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Spark-green brain */}
      <g className="brainstorm-brain">
        <path
          d="M32 23 C32 19.5 29 17 25.5 17 C22.8 17 20.6 18.6 19.8 20.9 C16.6 21.4 14.2 24.2 14.2 27.5 C14.2 29.4 15 31.1 16.3 32.3 C14.9 33.7 14 35.6 14 37.8 C14 41.5 16.8 44.5 20.4 45 C21.2 47.6 23.6 49.5 26.5 49.5 C29.6 49.5 32 47.1 32 44 Z"
          fill="var(--spark-soft)"
          stroke="var(--spark)"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M32 23 C32 19.5 35 17 38.5 17 C41.2 17 43.4 18.6 44.2 20.9 C47.4 21.4 49.8 24.2 49.8 27.5 C49.8 29.4 49 31.1 47.7 32.3 C49.1 33.7 50 35.6 50 37.8 C50 41.5 47.2 44.5 43.6 45 C42.8 47.6 40.4 49.5 37.5 49.5 C34.4 49.5 32 47.1 32 44 Z"
          fill="var(--spark-soft)"
          stroke="var(--spark)"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M25.5 23.5 C23 23.5 21.5 25.2 21.5 27.2 M20.5 34 C22.5 34 24.2 35.2 24.8 37 M26 42.5 C24.2 42.5 22.8 41.4 22.3 40"
          stroke="var(--spark)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M38.5 23.5 C41 23.5 42.5 25.2 42.5 27.2 M43.5 34 C41.5 34 39.8 35.2 39.2 37 M38 42.5 C39.8 42.5 41.2 41.4 41.7 40"
          stroke="var(--spark)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

type ActiveBoardWorkspaceProps = {
  state: WorkspaceState;
  ready: boolean;
  selected: Project[];
  projects: Project[];
  activeBoardCollapsed: boolean;
  onToggleActiveBoardCollapsed: () => void;
  hasUnsavedChanges: boolean;
  linkedProjectTitle: string | null;
  prompt: string;
  onPromptChange: (value: string) => void;
  onSubmitNote: (event?: FormEvent, text?: string) => void;
  onUpdateBoard: (patch: Partial<BoardDetails>) => void;
  onSaveProject: (options?: { asNew?: boolean }) => void;
  onSwitchBoard: (projectId: string) => void;
  onOpenConnectProject: () => void;
  onOpenExportDialog: () => void;
  onExplore: () => void;
  onOpenCreativeProjects: () => void;
  onInspectProject: (project: Project) => void;
  onSearchIdea: (text: string) => void;
  onRequestDeleteFromBoard: (project: Project) => void;
  onOpenBoardContextMenu: (
    event: MouseEvent<HTMLDivElement>,
    project: Project,
  ) => void;
  onKeyboardContextMenu: (
    project: Project,
    rect: DOMRect,
  ) => void;
  onClearNotes: () => void;
  categoryLabel: (name: string) => string;
  ideaStartingPoint?: ReturnType<typeof startingPointFor>;
  noteMetaPrefs: NoteMetaPreferences;
  onChangeNoteMetaPrefs: (patch: Partial<NoteMetaPreferences>) => void;
  onOpenLicensingDetails: () => void;
  onOpenLinkRepo?: () => void;
  onOpenPublishCard?: () => void;
  signedIn?: boolean;
  dismissedTips: Set<ContextualTipId>;
  onDismissTip: (id: ContextualTipId) => void;
  onSaveSeparateIdea?: (options: {
    title: string;
    note?: string;
    linkToCurrent?: boolean;
  }) => { ok: boolean; message?: string };
  onToggleRelatedProject?: (targetProjectId: string) => void;
};

function ChecklistSection({
  kind,
  items,
  onChange,
}: {
  kind: "goal" | "milestone";
  items: PlanItem[];
  onChange: (next: PlanItem[]) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [draftText, setDraftText] = useState("");
  const [draftNote, setDraftNote] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [editNote, setEditNote] = useState("");

  const isGoal = kind === "goal";
  const label = isGoal ? "Goals" : "Milestones";
  const addLabel = isGoal ? "+ Add Goal" : "+ Add Milestone";
  const completed = items.filter((item) => item.done).length;
  const pct = items.length ? Math.round((completed / items.length) * 100) : 0;

  function submitNew(event: FormEvent) {
    event.preventDefault();
    const text = draftText.trim();
    if (!text) return;
    const nextItem: PlanItem = {
      id: createPrefixedId(kind, 10),
      text: text.slice(0, 320),
      done: false,
      ...(draftNote.trim() ? { note: draftNote.trim().slice(0, 500) } : {}),
      createdAt: new Date().toISOString(),
    };
    onChange([...items, nextItem]);
    setDraftText("");
    setDraftNote("");
    setAdding(false);
  }

  function startEdit(item: PlanItem) {
    setEditingId(item.id);
    setEditText(item.text);
    setEditNote(item.note ?? "");
  }

  function saveEdit(id: string) {
    const text = editText.trim();
    if (!text) return;
    onChange(
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              text: text.slice(0, 320),
              note: editNote.trim() ? editNote.trim().slice(0, 500) : undefined,
            }
          : item,
      ),
    );
    setEditingId(null);
  }

  function moveItem(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChange(copy);
  }

  return (
    <div className="checklist-card" data-testid={`${kind}s-section`}>
      <div className="checklist-header">
        <div className="checklist-title">
          {isGoal ? (
            <Target size={17} aria-hidden="true" />
          ) : (
            <Flag size={17} aria-hidden="true" />
          )}
          <h3>{label}</h3>
          <span className="checklist-count">
            {completed}/{items.length}
          </span>
        </div>
        <button
          type="button"
          className="outline-button compact-btn"
          data-testid={`add-${kind}-btn`}
          onClick={() => setAdding((v) => !v)}
        >
          {addLabel}
        </button>
      </div>

      {items.length > 0 && (
        <div
          className="progress-track"
          role="progressbar"
          aria-label={`${label} progress`}
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
      )}

      {adding && (
        <form className="checklist-add-form" onSubmit={submitNew}>
          <input
            type="text"
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            placeholder={
              isGoal
                ? "Add a goal (e.g. Offline export works cleanly)…"
                : "Add a milestone (e.g. Working local prototype)…"
            }
            maxLength={320}
            autoFocus
            aria-label={isGoal ? "New goal text" : "New milestone text"}
          />
          <input
            type="text"
            value={draftNote}
            onChange={(e) => setDraftNote(e.target.value)}
            placeholder="Optional detail or target timeframe…"
            maxLength={500}
            aria-label={isGoal ? "Goal note (optional)" : "Milestone note (optional)"}
          />
          <div className="checklist-form-actions">
            <button
              type="submit"
              className="primary-button compact-btn"
              disabled={!draftText.trim()}
            >
              Add {isGoal ? "goal" : "milestone"}
            </button>
            <button
              type="button"
              className="ghost-button compact-btn"
              onClick={() => {
                setAdding(false);
                setDraftText("");
                setDraftNote("");
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {items.length > 0 ? (
        <ul className="checklist-list">
          {items.map((item, index) => (
            <li
              key={item.id}
              className={`checklist-row ${item.done ? "is-done" : ""}`}
            >
              {editingId === item.id ? (
                <div className="checklist-edit-inline">
                  <input
                    type="text"
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    maxLength={320}
                    aria-label="Edit item text"
                  />
                  <input
                    type="text"
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                    placeholder="Optional note…"
                    maxLength={500}
                    aria-label="Edit item note"
                  />
                  <div className="checklist-form-actions">
                    <button
                      type="button"
                      className="primary-button compact-btn"
                      onClick={() => saveEdit(item.id)}
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      className="ghost-button compact-btn"
                      onClick={() => setEditingId(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <label className="checklist-check">
                    <input
                      type="checkbox"
                      checked={item.done}
                      onChange={() =>
                        onChange(
                          items.map((entry) =>
                            entry.id === item.id
                              ? {
                                  ...entry,
                                  done: !entry.done,
                                  completedAt: !entry.done
                                    ? new Date().toISOString()
                                    : undefined,
                                }
                              : entry,
                          ),
                        )
                      }
                    />
                    <span className="checklist-check-box" aria-hidden="true">
                      {item.done && <Check size={13} />}
                    </span>
                    <span className="checklist-copy">
                      <strong>{item.text}</strong>
                      {item.note && <small>{item.note}</small>}
                    </span>
                  </label>
                  <div className="checklist-row-actions">
                    <button
                      type="button"
                      className="icon-button tiny-icon"
                      aria-label={`Move ${item.text} up`}
                      disabled={index === 0}
                      onClick={() => moveItem(index, -1)}
                    >
                      <ArrowUp size={14} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="icon-button tiny-icon"
                      aria-label={`Move ${item.text} down`}
                      disabled={index === items.length - 1}
                      onClick={() => moveItem(index, 1)}
                    >
                      <ArrowDown size={14} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="icon-button tiny-icon"
                      aria-label={`Edit ${item.text}`}
                      onClick={() => startEdit(item)}
                    >
                      <Pencil size={14} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="icon-button tiny-icon"
                      aria-label={`Remove ${item.text}`}
                      onClick={() =>
                        onChange(items.filter((entry) => entry.id !== item.id))
                      }
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      ) : (
        !adding && (
          <p className="checklist-empty">
            {isGoal
              ? "Optional: capture outcomes you want this project to achieve."
              : "Optional: break the work into checkable milestones."}
          </p>
        )
      )}
    </div>
  );
}

export function ActiveBoardWorkspace(props: ActiveBoardWorkspaceProps) {
  const {
    state,
    ready,
    selected,
    activeBoardCollapsed,
    onToggleActiveBoardCollapsed,
    hasUnsavedChanges,
    linkedProjectTitle,
    prompt,
    onPromptChange,
    onSubmitNote,
    onUpdateBoard,
    onSaveProject,
    onSwitchBoard,
    onOpenConnectProject,
    onOpenExportDialog,
    onExplore,
    onOpenCreativeProjects,
    onInspectProject,
    onSearchIdea,
    onRequestDeleteFromBoard,
    onOpenBoardContextMenu,
    onKeyboardContextMenu,
    onClearNotes,
    categoryLabel,
    ideaStartingPoint,
    noteMetaPrefs,
    onChangeNoteMetaPrefs,
    onOpenLicensingDetails,
    onOpenLinkRepo,
    onOpenPublishCard,
    signedIn = false,
    dismissedTips,
    onDismissTip,
    onSaveSeparateIdea,
    onToggleRelatedProject,
  } = props;

  const board = state.board ?? {};
  const goals = board.goals ?? [];
  const milestones = board.milestones ?? [];
  const research = board.requestedResearch ?? [];
  const creativeProjects = state.creativeProjects ?? [];
  const userNotes = state.messages.filter((m) => m.role === "user");
  const licenseEntries = board.licensingReport?.entries ?? [];
  const checkingCount = licenseEntries.filter((e) => e.status === "checking").length;
  const verifiedCount = licenseEntries.filter((e) => e.status === "verified").length;
  const attentionCount = licenseEntries.filter(
    (e) => e.status !== "checking" && e.status !== "verified",
  ).length;
  const connectedById = new Map(
    (state.connectedProjects ?? []).map((c) => [c.id, c]),
  );
  const currentBoardId =
    board.linkedProjectId &&
    creativeProjects.some((cp) => cp.id === board.linkedProjectId)
      ? board.linkedProjectId
      : "";

  const boardTitleInputRef = useRef<HTMLInputElement>(null);
  const planSectionRef = useRef<HTMLDivElement>(null);
  const [boardNameError, setBoardNameError] = useState("");
  const [linkRepoTipDismissed, setLinkRepoTipDismissed] = useState(true);
  const [guidelinesOpen, setGuidelinesOpen] = useState(
    Boolean(board.guidelines || board.preferences || board.parameters),
  );
  const [researchDraft, setResearchDraft] = useState("");
  const [editingResearchId, setEditingResearchId] = useState<string | null>(null);
  const [editResearchText, setEditResearchText] = useState("");
  const [tangentOpen, setTangentOpen] = useState(false);
  const [tangentTitle, setTangentTitle] = useState("");
  const [tangentNote, setTangentNote] = useState("");
  const [tangentLinkBack, setTangentLinkBack] = useState(true);
  const [tangentError, setTangentError] = useState("");

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        setLinkRepoTipDismissed(
          localStorage.getItem(linkRepoTipDismissedKey) === "dismissed",
        );
      } catch {
        setLinkRepoTipDismissed(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  function dismissLinkRepoTip() {
    setLinkRepoTipDismissed(true);
    try {
      localStorage.setItem(linkRepoTipDismissedKey, "dismissed");
    } catch {
      // Ignore storage errors in restricted browsing modes.
    }
  }

  const activeLinkedProject = currentBoardId
    ? creativeProjects.find((cp) => cp.id === currentBoardId)
    : undefined;
  const activeJourneyRecap = activeLinkedProject
    ? buildProjectJourneyRecap({
        id: activeLinkedProject.id,
        title: board.title ?? activeLinkedProject.title,
        createdAt: activeLinkedProject.createdAt,
        messages: state.messages,
        goals,
        milestones,
        linkedOutcomeRepo: board.linkedOutcomeRepo ?? activeLinkedProject.linkedOutcomeRepo,
        publishedAt: board.publishedAt ?? activeLinkedProject.publishedAt,
      })
    : null;

  function handleSaveClick(options: { asNew?: boolean } = {}) {
    const trimmed = (board.title ?? "").trim();
    if (!trimmed) {
      setBoardNameError("Please give your board a name before saving.");
      boardTitleInputRef.current?.focus();
      return;
    }
    setBoardNameError("");
    onSaveProject(options);
  }

  function addResearchPrompt(event: FormEvent) {
    event.preventDefault();
    const clean = researchDraft.trim();
    if (!clean) return;
    const item: ResearchPrompt = {
      id: createPrefixedId("res", 10),
      prompt: clean.slice(0, 1200),
      createdAt: new Date().toISOString(),
    };
    onUpdateBoard({ requestedResearch: [...research, item] });
    setResearchDraft("");
  }

  function saveResearchEdit(id: string) {
    const clean = editResearchText.trim();
    if (!clean) return;
    onUpdateBoard({
      requestedResearch: research.map((r) =>
        r.id === id ? { ...r, prompt: clean.slice(0, 1200) } : r,
      ),
    });
    setEditingResearchId(null);
  }

  return (
    <section
      className="workspace"
      aria-label="Source board"
    >
      <header className="board-compact-header">
        <div className="board-compact-heading">
          <div className="heading-with-info">
            <h1 className="section-primary-heading" data-testid="source-board-eyebrow">
              Source <em>Board.</em>
            </h1>
            <InfoPopover
              label="About Source board"
              content={SOURCE_BOARD_INTRO_COPY}
              align="left"
              testId="source-board-info"
            />
          </div>
        </div>
        <div
          className="board-icon-actions"
          role="group"
          aria-label="Board actions"
        >
          <DelayedTooltip label="Export source board" align="center">
            {(tipProps) => (
              <button
                type="button"
                className="outline-button board-icon-btn"
                aria-label="Export source board"
                data-testid="open-export-handoff-btn"
                onClick={onOpenExportDialog}
                {...tipProps}
              >
                <Download size={18} aria-hidden="true" />
              </button>
            )}
          </DelayedTooltip>
          <DelayedTooltip label="Connect repository" align="center">
            {(tipProps) => (
              <button
                type="button"
                className="outline-button board-icon-btn"
                aria-label="Connect repository"
                data-testid="connect-existing-project-btn"
                onClick={onOpenConnectProject}
                {...tipProps}
              >
                <Link2 size={18} aria-hidden="true" />
              </button>
            )}
          </DelayedTooltip>
          <DelayedTooltip
            label={linkedProjectTitle ? "Save changes" : "Save project"}
            align="right"
          >
            {(tipProps) => (
              <button
                type="button"
                className="primary-button board-icon-btn"
                aria-label={linkedProjectTitle ? "Save changes" : "Save project"}
                data-testid="save-creative-project-btn"
                onClick={() => handleSaveClick({ asNew: false })}
                {...tipProps}
              >
                <Save size={18} aria-hidden="true" />
              </button>
            )}
          </DelayedTooltip>
        </div>
      </header>

      <ContextualTip
        id="board-intro"
        dismissed={dismissedTips.has("board-intro")}
        onDismiss={onDismissTip}
      />

      {/* Board Name & Licensing Status Bar */}
      <div
        className="board-flow-bar"
        aria-label="Board details and save controls"
      >
        <div className="board-title-row">
          <div className="board-title-field">
            <label>
              <span className="sr-only">Board name (required)</span>
              <input
                ref={boardTitleInputRef}
                type="text"
                required
                aria-invalid={Boolean(boardNameError)}
                aria-describedby={boardNameError ? "board-name-error" : undefined}
                value={board.title ?? ""}
                maxLength={120}
                onChange={(e) => {
                  if (boardNameError && e.target.value.trim()) {
                    setBoardNameError("");
                  }
                  onUpdateBoard({ title: e.target.value });
                }}
                placeholder="Give your board a name…"
                data-testid="board-title-input"
              />
            </label>
            {boardNameError && (
              <p
                id="board-name-error"
                className="board-name-error"
                role="alert"
                data-testid="board-name-error"
              >
                {boardNameError}
              </p>
            )}
          </div>
          {(linkedProjectTitle || creativeProjects.length > 0) && (
            <div className="board-save-controls">
              {linkedProjectTitle && (
                <span className="board-link-status">
                  {hasUnsavedChanges
                    ? `Editing “${linkedProjectTitle}” · unsaved`
                    : `Saved`}
                </span>
              )}
              {linkedProjectTitle && (
                <button
                  type="button"
                  className="outline-button compact-btn"
                  onClick={() => handleSaveClick({ asNew: true })}
                >
                  <FolderPlus size={15} aria-hidden="true" />
                  Save as copy
                </button>
              )}
              {creativeProjects.length > 0 && (
                <button
                  type="button"
                  className="text-button"
                  onClick={onOpenCreativeProjects}
                >
                  Creative Projects ({creativeProjects.length})
                  <ArrowUpRight size={14} aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>

        <div className="licensing-inline-bar" data-testid="licensing-inline-bar">
          <div className="licensing-inline-status">
            <Scale size={15} aria-hidden="true" />
            <span>
              {checkingCount > 0
                ? `Checking licensing in the background (${checkingCount} source${checkingCount === 1 ? "" : "s"})…`
                : licenseEntries.length > 0
                  ? `${verifiedCount} pinned/checked${attentionCount > 0 ? ` · ${attentionCount} needing review or retry` : ""}`
                  : selected.length > 0
                    ? `${selected.length} source${selected.length === 1 ? "" : "s"} attached — inspect licensing evidence anytime`
                    : "Automatic licensing checks run when creating boards via Discovery or Upload"}
            </span>
          </div>
          <button
            type="button"
            className="outline-button compact-btn"
            data-testid="view-licensing-details-btn"
            onClick={onOpenLicensingDetails}
          >
            <Scale size={14} aria-hidden="true" />
            View licensing details
          </button>
        </div>
      </div>

      {/* Brainstorming-First Layout: Notes & Planning Primary, Active Board Collapsible */}
      <div
        className={`workspace-layout brainstorm-first ${activeBoardCollapsed ? "active-board-is-collapsed" : ""}`}
      >
        <div className="workspace-primary-column">
          {/* Brainstorm & General Notes */}
          <div className="conversation" id="step-brainstorm">
            <div className="conversation-bar">
              <span>
                <Sparkles size={16} aria-hidden="true" />
                <span className="brainstorm-heading-label">Brainstorm &amp; general notes</span>
              </span>
              <div className="note-header-controls">
                <label className="note-meta-check">
                  <input
                    type="checkbox"
                    checked={noteMetaPrefs.showDate}
                    data-testid="note-show-date"
                    onChange={(e) =>
                      onChangeNoteMetaPrefs({ showDate: e.target.checked })
                    }
                  />
                  <span>Date</span>
                </label>
                <label className="note-meta-check">
                  <input
                    type="checkbox"
                    checked={noteMetaPrefs.showTime}
                    data-testid="note-show-time"
                    onChange={(e) =>
                      onChangeNoteMetaPrefs({ showTime: e.target.checked })
                    }
                  />
                  <span>Time</span>
                </label>
                <span
                  className="brainstorm-privacy-badge"
                  data-testid="brainstorm-privacy-top-right"
                >
                  <Lock size={12} aria-hidden="true" />
                  <span>{signedIn ? "Private · Synced" : "Private · Local"}</span>
                  <InfoPopover
                    label="Brainstorm privacy details"
                    content={
                      signedIn
                        ? "Private to your signed-in account and synced across your own devices. OpenSorts does not run an AI agent on your notes."
                        : "Private on this device only (browser-local, no AI agent). Nothing is shared unless you explicitly export or sign in to sync."
                    }
                    align="right"
                    testId="brainstorm-privacy-info"
                  />
                </span>
              </div>
            </div>

            <div
              className="messages"
              role="log"
              aria-label="Board notes"
              aria-live="polite"
            >
              {!userNotes.length && (
                <div className="conversation-empty">
                  <BrainstormIcon />
                  <h2>Start with an idea.</h2>
                  <p>
                    Jot down your idea, guidelines, or questions first. You can
                    save or export at any point—only sources in your Active
                    Board are included in exports.
                  </p>
                </div>
              )}

              {userNotes.map((m, noteIndex) => {
                const label = formatBoardNoteLabel(
                  noteIndex + 1,
                  m.createdAt,
                  noteMetaPrefs,
                );
                const tooltipId = `note-search-tip-${m.id}`;
                return (
                  <article
                    className="message user spark-note"
                    key={m.id}
                    data-testid="board-note-item"
                  >
                    <div className="note-top-row">
                      <span
                        className="note-seq-label"
                        data-testid="board-note-label"
                      >
                        {label}
                      </span>
                      <div className="note-search-wrap">
                        <button
                          type="button"
                          className="note-search-btn"
                          aria-label="Search public projects for this note"
                          aria-describedby={tooltipId}
                          data-testid="note-search-btn"
                          onClick={() => onSearchIdea(m.text)}
                        >
                          <Search size={15} aria-hidden="true" />
                        </button>
                        <span
                          id={tooltipId}
                          role="tooltip"
                          className="note-tooltip"
                        >
                          Search public projects for this note
                        </span>
                      </div>
                    </div>
                    <p className="note-body-text">{m.text}</p>
                  </article>
                );
              })}
              {ideaStartingPoint && (
                <StartingPointCard point={ideaStartingPoint} />
              )}
            </div>

            <ContextualTip
              id="board-jot"
              dismissed={dismissedTips.has("board-jot")}
              onDismiss={onDismissTip}
            />

            <form className="composer" onSubmit={onSubmitNote}>
              <label className="sr-only" htmlFor="idea">
                Write a note for your board
              </label>
              <textarea
                id="idea"
                value={prompt}
                maxLength={6000}
                onChange={(e) => onPromptChange(e.target.value)}
                placeholder="Jot an idea…"
                rows={3}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    onSubmitNote();
                  }
                }}
              />
              <div className="composer-footer composer-footer-stacked">
                <div className="composer-footer-meta">
                  {selected.length > 0 && (
                    <span>
                      {selected.length} source{selected.length === 1 ? "" : "s"} on board
                    </span>
                  )}
                  {state.messages.length > 0 && (
                    <button
                      type="button"
                      className="ghost-button compact-btn"
                      onClick={onClearNotes}
                    >
                      Clear notes
                    </button>
                  )}
                </div>
                <div className="composer-footer-actions composer-actions-stacked">
                  <button
                    type="submit"
                    className="composer-submit"
                    disabled={!ready || !prompt.trim()}
                  >
                    Save note
                    <ArrowUp size={16} aria-hidden="true" />
                  </button>
                  {onSaveSeparateIdea && (
                    <button
                      type="button"
                      className="ghost-button compact-btn"
                      data-testid="save-separate-idea-toggle"
                      aria-expanded={tangentOpen}
                      onClick={() => {
                        setTangentOpen((v) => !v);
                        setTangentError("");
                      }}
                    >
                      <FolderPlus size={14} aria-hidden="true" />
                      Save as separate idea
                    </button>
                  )}
                </div>
              </div>
            </form>

            {tangentOpen && onSaveSeparateIdea && (
              <form
                className="quick-why-capture separate-idea-form"
                data-testid="separate-idea-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  const cleanTitle = tangentTitle.trim();
                  if (!cleanTitle) {
                    setTangentError("Give this separate idea a short title.");
                    return;
                  }
                  const res = onSaveSeparateIdea({
                    title: cleanTitle,
                    note: tangentNote.trim() || undefined,
                    linkToCurrent: Boolean(currentBoardId && tangentLinkBack),
                  });
                  if (!res.ok) {
                    setTangentError(res.message || "Could not save separate idea.");
                    return;
                  }
                  setTangentTitle("");
                  setTangentNote("");
                  setTangentError("");
                  setTangentOpen(false);
                }}
              >
                <div className="separate-idea-head">
                  <strong>Capture a tangent without leaving this board</strong>
                </div>
                <input
                  type="text"
                  value={tangentTitle}
                  maxLength={120}
                  data-testid="separate-idea-title"
                  placeholder="Separate idea title…"
                  aria-label="Separate idea title"
                  onChange={(e) => {
                    setTangentTitle(e.target.value);
                    if (tangentError) setTangentError("");
                  }}
                  autoFocus
                />
                <input
                  type="text"
                  value={tangentNote}
                  maxLength={500}
                  data-testid="separate-idea-note"
                  placeholder="Optional quick note (stay on this board after saving)"
                  aria-label="Separate idea note"
                  onChange={(e) => setTangentNote(e.target.value)}
                />
                {currentBoardId && (
                  <label className="check-label">
                    <input
                      type="checkbox"
                      checked={tangentLinkBack}
                      data-testid="separate-idea-link-back"
                      onChange={(e) => setTangentLinkBack(e.target.checked)}
                    />
                    <span>Link back to &ldquo;{linkedProjectTitle ?? "this board"}&rdquo; under Related ideas</span>
                  </label>
                )}
                {tangentError && (
                  <p className="board-name-error" role="alert">
                    {tangentError}
                  </p>
                )}
                <div className="quick-why-actions">
                  <button
                    type="submit"
                    className="primary-button compact-btn"
                    data-testid="separate-idea-submit"
                  >
                    Save separate idea
                  </button>
                  <button
                    type="button"
                    className="ghost-button compact-btn"
                    onClick={() => {
                      setTangentOpen(false);
                      setTangentError("");
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {currentBoardId &&
              onToggleRelatedProject &&
              creativeProjects.length > 1 && (
                <div
                  className="related-ideas-bar"
                  data-testid="related-ideas-bar"
                >
                  <span className="related-ideas-label">Related ideas:</span>
                  {(board.relatedProjectIds ?? [])
                    .map((id) => creativeProjects.find((cp) => cp.id === id))
                    .filter((cp): cp is NonNullable<typeof cp> => Boolean(cp))
                    .map((rel) => (
                      <span key={rel.id} className="related-idea-chip">
                        <button
                          type="button"
                          className="text-button"
                          onClick={() => onSwitchBoard(rel.id)}
                        >
                          {rel.title}
                        </button>
                        <button
                          type="button"
                          className="icon-button tiny-icon"
                          aria-label={`Unlink ${rel.title}`}
                          onClick={() => onToggleRelatedProject(rel.id)}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  {(() => {
                    const available = creativeProjects.filter(
                      (cp) =>
                        cp.id !== currentBoardId &&
                        !(board.relatedProjectIds ?? []).includes(cp.id),
                    );
                    if (!available.length) return null;
                    return (
                      <select
                        className="related-idea-select"
                        aria-label="Link a related idea"
                        data-testid="link-related-idea-select"
                        value=""
                        onChange={(e) => {
                          if (e.target.value) {
                            onToggleRelatedProject(e.target.value);
                          }
                        }}
                      >
                        <option value="">+ Link related idea…</option>
                        {available.map((cp) => (
                          <option key={cp.id} value={cp.id}>
                            {cp.title}
                          </option>
                        ))}
                      </select>
                    );
                  })()}
                </div>
              )}

            {/* Guidelines, Preferences & Parameters (included in Markdown export) */}
            <div className="guidelines-drawer">
              <div className="guidelines-toggle-row">
                <button
                  type="button"
                  className="guidelines-toggle"
                  aria-expanded={guidelinesOpen}
                  onClick={() => setGuidelinesOpen((v) => !v)}
                >
                  {guidelinesOpen ? (
                    <ChevronDown size={16} aria-hidden="true" />
                  ) : (
                    <ChevronRight size={16} aria-hidden="true" />
                  )}
                  <span>Guidelines, preferences &amp; parameters</span>
                </button>
                <InfoPopover
                  label="About guidelines, preferences & parameters"
                  content="Optional: provides useful detail which is included in your markdown when the project is exported."
                  align="right"
                  direction="up"
                  testId="guidelines-info"
                />
              </div>
              {guidelinesOpen && (
                <div className="guidelines-grid">
                  <label>
                    Guidelines
                    <textarea
                      rows={2}
                      maxLength={3000}
                      value={board.guidelines ?? ""}
                      onChange={(e) =>
                        onUpdateBoard({ guidelines: e.target.value })
                      }
                      placeholder="Design principles, quality rules, accessibility or licensing guardrails…"
                    />
                  </label>
                  <label>
                    Preferences
                    <textarea
                      rows={2}
                      maxLength={3000}
                      value={board.preferences ?? ""}
                      onChange={(e) =>
                        onUpdateBoard({ preferences: e.target.value })
                      }
                      placeholder="Preferred tools, aesthetic direction, tone, or workflows…"
                    />
                  </label>
                  <label>
                    Parameters &amp; constraints
                    <textarea
                      rows={2}
                      maxLength={3000}
                      value={board.parameters ?? ""}
                      onChange={(e) =>
                        onUpdateBoard({ parameters: e.target.value })
                      }
                      placeholder="Target devices, offline needs, budget, hardware limits, non-goals…"
                    />
                  </label>
                </div>
              )}
            </div>
          </div>

          {/* Optional Goals & Milestones + Contextual Dismissible Tip */}
          <div
            ref={planSectionRef}
            id="step-plan"
            className="planning-section-wrap"
          >
            <ContextualTip
              id="board-plan"
              dismissed={dismissedTips.has("board-plan") || !dismissedTips.has("board-jot")}
              onDismiss={onDismissTip}
            />

            <div className="planning-grid">
              <ChecklistSection
                kind="goal"
                items={goals}
                onChange={(next) => onUpdateBoard({ goals: next })}
              />
              <ChecklistSection
                kind="milestone"
                items={milestones}
                onChange={(next) => onUpdateBoard({ milestones: next })}
              />
            </div>
          </div>

          {/* Link Created GitHub Repo + Chronological Project Journey Recap (for saved Creative Projects) */}
          {activeLinkedProject && (
            <section
              className="journey-card"
              aria-label="Project repo link and journey recap"
              data-testid="board-journey-section"
            >
              <div className="checklist-header">
                <div className="checklist-title">
                  <GitBranch size={17} aria-hidden="true" />
                  <h3>Project repo &amp; journey</h3>
                </div>
                <div className="journey-actions">
                  {onOpenLinkRepo && (
                    <button
                      type="button"
                      className="outline-button compact-btn"
                      data-testid="board-link-repo-btn"
                      onClick={onOpenLinkRepo}
                    >
                      <GitBranch size={14} aria-hidden="true" />
                      {board.linkedOutcomeRepo
                        ? "Change linked repo"
                        : "Link your GitHub repo"}
                    </button>
                  )}
                  {onOpenPublishCard && (
                    <button
                      type="button"
                      className="outline-button compact-btn"
                      data-testid="board-publish-card-btn"
                      onClick={onOpenPublishCard}
                    >
                      {board.publishedCardId
                        ? "Manage published card"
                        : "Publish project card"}
                    </button>
                  )}
                </div>
              </div>

              {!linkRepoTipDismissed && !board.linkedOutcomeRepo && (
                <div
                  className="first-use-tip"
                  role="region"
                  aria-label="Link project repository tip"
                  data-testid="board-link-repo-tip"
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      e.preventDefault();
                      dismissLinkRepoTip();
                    }
                  }}
                >
                  <Lightbulb size={16} aria-hidden="true" />
                  <p>
                    Once you have a repo for your idea, add it here to document
                    how your project came together.{" "}
                    <span>(A repo is your project’s online folder of files on GitHub.)</span>
                  </p>
                  <button
                    type="button"
                    className="outline-button compact-btn"
                    data-testid="dismiss-board-link-tip-btn"
                    onClick={dismissLinkRepoTip}
                  >
                    Got it
                  </button>
                </div>
              )}

              {board.linkedOutcomeRepo && (
                <p className="journey-linked-line">
                  Linked GitHub project link:{" "}
                  <a
                    href={board.linkedOutcomeRepo.source}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {board.linkedOutcomeRepo.repo}
                  </a>
                </p>
              )}

              {activeJourneyRecap &&
                (activeJourneyRecap.events.length > 0 ||
                  activeJourneyRecap.undatedNoteCount > 0) && (
                  <details
                    className="journey-recap-details"
                    data-testid="project-journey-recap"
                  >
                    <summary>
                      Project journey recap ({activeJourneyRecap.events.length}{" "}
                      recorded event
                      {activeJourneyRecap.events.length === 1 ? "" : "s"})
                    </summary>
                    <ol className="journey-timeline">
                      {activeJourneyRecap.events.map((ev) => (
                        <li key={ev.id}>
                          <time dateTime={ev.timestamp}>
                            {new Date(ev.timestamp).toLocaleDateString()}
                          </time>
                          <div>
                            <strong>{ev.title}</strong>
                            {ev.detail && <p>{ev.detail}</p>}
                          </div>
                        </li>
                      ))}
                    </ol>
                    {activeJourneyRecap.undatedNoteCount > 0 && (
                      <small className="journey-undated-note">
                        Plus {activeJourneyRecap.undatedNoteCount} earlier
                        undated brainstorm note
                        {activeJourneyRecap.undatedNoteCount === 1 ? "" : "s"}{" "}
                        (dates were not recorded and were not invented).
                      </small>
                    )}
                  </details>
                )}
            </section>
          )}

          {/* Step 3: Requested Research (opt-in agent handoff instruction) */}
          <section
            className="research-card"
            id="step-research"
            aria-label="Requested Research"
          >
            <div className="checklist-header">
              <div className="checklist-title">
                <Search size={17} aria-hidden="true" />
                <h3>Requested Research</h3>
                <span className="checklist-count">{research.length}</span>
                <InfoPopover
                  label="About Requested Research"
                  content="Optional: list open questions to investigate yourself later, or automatically include in your Markdown export so a receiving agent can start or delegate project research through your usual workflow. Note: OpenSorts does not currently run an agent at this time."
                  align="left"
                  testId="requested-research-info"
                />
              </div>
            </div>

            <form className="research-form" onSubmit={addResearchPrompt}>
              <input
                type="text"
                value={researchDraft}
                maxLength={1200}
                onChange={(e) => setResearchDraft(e.target.value)}
                placeholder="Add a research question (e.g. Compare licenses)…"
                aria-label="Requested research prompt"
              />
              <button
                type="submit"
                className="outline-button compact-btn"
                disabled={!researchDraft.trim()}
              >
                <Plus size={15} aria-hidden="true" />
                Add request
              </button>
            </form>

            {research.length > 0 && (
              <ul className="research-list">
                {research.map((item) => (
                  <li key={item.id} className="research-row">
                    {editingResearchId === item.id ? (
                      <div className="checklist-edit-inline">
                        <textarea
                          rows={2}
                          value={editResearchText}
                          onChange={(e) => setEditResearchText(e.target.value)}
                          maxLength={1200}
                        />
                        <div className="checklist-form-actions">
                          <button
                            type="button"
                            className="primary-button compact-btn"
                            onClick={() => saveResearchEdit(item.id)}
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            className="ghost-button compact-btn"
                            onClick={() => setEditingResearchId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p>{item.prompt}</p>
                        <div className="checklist-row-actions">
                          <button
                            type="button"
                            className="icon-button tiny-icon"
                            aria-label="Edit research request"
                            onClick={() => {
                              setEditingResearchId(item.id);
                              setEditResearchText(item.prompt);
                            }}
                          >
                            <Pencil size={14} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="icon-button tiny-icon"
                            aria-label="Delete research request"
                            onClick={() =>
                              onUpdateBoard({
                                requestedResearch: research.filter(
                                  (r) => r.id !== item.id,
                                ),
                              })
                            }
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </button>
                        </div>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}

            <div className="research-opt-in-row">
              <label className="check-label research-opt-in">
                <input
                  type="checkbox"
                  checked={Boolean(board.instructAgentToBegin)}
                  data-testid="auto-start-research-checkbox"
                  onChange={(e) =>
                    onUpdateBoard({ instructAgentToBegin: e.target.checked })
                  }
                />
                <span>auto-start research</span>
              </label>
              <InfoPopover
                label="About auto-start research"
                content="Opt in: include an instruction in the Markdown export asking a receiving agent to begin or delegate these research requests through my usual workflow."
                align="left"
                direction="up"
                testId="auto-start-research-info"
              />
            </div>
          </section>
        </div>

        {/* Step 4: Change board selector + Separate Collapsible Active Board */}
        <aside
          className={`foundations ${activeBoardCollapsed ? "is-collapsed" : ""}`}
          id="step-active-board"
          aria-label="Active Board"
          data-testid="active-board-panel"
        >
          {/* Clearly labeled Change board selector — switches among existing boards only, separate from Active Board collapse */}
          <div className="change-board-box">
            <label htmlFor="change-board-select" className="change-board-label">
              Change board
            </label>
            <select
              id="change-board-select"
              data-testid="change-board-select"
              aria-label="Change board"
              value={currentBoardId}
              disabled={creativeProjects.length === 0}
              onChange={(e) => {
                const targetId = e.target.value;
                if (targetId && targetId !== currentBoardId) {
                  onSwitchBoard(targetId);
                }
              }}
            >
              {creativeProjects.length === 0 ? (
                <option value="">No saved boards yet</option>
              ) : (
                <>
                  {!currentBoardId && (
                    <option value="" disabled>
                      Unsaved working board…
                    </option>
                  )}
                  {creativeProjects.map((cp) => {
                    const conn = cp.connectedProjectId
                      ? connectedById.get(cp.connectedProjectId)
                      : undefined;
                    const suffix = conn
                      ? conn.forgeVisibility === "private"
                        ? " · Private repo"
                        : " · Connected"
                      : "";
                    return (
                      <option key={cp.id} value={cp.id}>
                        {cp.title} ({cp.selected.length} source
                        {cp.selected.length === 1 ? "" : "s"}
                        {suffix})
                      </option>
                    );
                  })}
                </>
              )}
            </select>
            <small className="change-board-hint">
              {creativeProjects.length > 0
                ? "Switches in place and preserves edits per board. Start new boards from Explore or Connect an existing project."
                : "Start a board from Explore or Connect an existing project."}
            </small>
          </div>

          <div className="foundation-heading">
            <div className="foundation-heading-left">
              <button
                type="button"
                className="active-board-toggle"
                aria-expanded={!activeBoardCollapsed}
                aria-controls="active-board-sources-list"
                data-testid="toggle-active-board"
                onClick={onToggleActiveBoardCollapsed}
              >
                {activeBoardCollapsed ? (
                  <ChevronRight size={18} aria-hidden="true" />
                ) : (
                  <ChevronDown size={18} aria-hidden="true" />
                )}
                <h2>
                  Active Board <span>{selected.length}</span>
                </h2>
              </button>
              <InfoPopover
                label="About Active Board exports and source management"
                content="Only projects listed here are included in your Markdown and ZIP exports. Right-click or use the delete button to remove a source without touching Saved Library."
                align="right"
                testId="active-board-export-info"
              />
            </div>
            <Layers3 size={18} aria-hidden="true" />
          </div>

          {activeBoardCollapsed ? (
            <p className="active-board-collapsed-summary">
              {selected.length
                ? `${selected.length} source${selected.length === 1 ? "" : "s"} hidden (${selected.slice(0, 3).map((p) => p.name).join(", ")}${selected.length > 3 ? "…" : ""}). Expand to manage.`
                : "No sources attached yet. Expand to browse or connect a project."}
            </p>
          ) : (
            <div id="active-board-sources-list" className="active-board-body">
              {selected.length ? (
                selected.map((p) => (
                  <div
                    className="foundation-card"
                    key={p.id}
                    onContextMenu={(e) => onOpenBoardContextMenu(e, p)}
                    onKeyDown={(e) => {
                      if (
                        e.key === "ContextMenu" ||
                        (e.shiftKey && e.key === "F10")
                      ) {
                        e.preventDefault();
                        onKeyboardContextMenu(
                          p,
                          e.currentTarget.getBoundingClientRect(),
                        );
                      }
                    }}
                  >
                    <button
                      type="button"
                      className="foundation-art"
                      onClick={() => onInspectProject(p)}
                      aria-label={`Inspect ${p.name}`}
                    >
                      <ProjectArt kind={p.art} />
                    </button>
                    <div>
                      <button
                        type="button"
                        className="foundation-name"
                        onClick={() => onInspectProject(p)}
                      >
                        {p.name}
                      </button>
                      <span>
                        {p.evidence
                          ? `Pinned · ${p.evidence.license ?? "See file"}`
                          : categoryLabel(p.category)}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Delete ${p.name} from Active Board`}
                      title="Delete from Active Board (or right-click)"
                      onClick={() => onRequestDeleteFromBoard(p)}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                ))
              ) : (
                <div className="foundation-empty">
                  <Plus size={22} aria-hidden="true" />
                  <strong>Your Active Board is open.</strong>
                  <p>
                    Explore public projects, connect your own repo, or paste
                    GitHub URLs above.
                  </p>
                </div>
              )}

              <div className="active-board-cta-stack">
                <button
                  type="button"
                  className="outline-button full-width"
                  onClick={onExplore}
                >
                  <Compass size={16} aria-hidden="true" />
                  Explore projects to add
                </button>
                <button
                  type="button"
                  className="ghost-button full-width"
                  onClick={onOpenConnectProject}
                >
                  <GitBranch size={16} aria-hidden="true" />
                  Connect an existing project
                </button>
              </div>

              <div className="active-board-bottom-info">
                <InfoPopover
                  label="About attaching sources"
                  content="Attaching a source saves a reference and any recorded evidence—not a runnable copy or legal approval."
                  align="right"
                  direction="up"
                  testId="active-board-attachment-info"
                />
              </div>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
