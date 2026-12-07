"use client";

import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Compass,
  Copy,
  Download,
  ExternalLink,
  Flag,
  FolderKanban,
  GitBranch,
  Globe,
  Layers3,
  Lightbulb,
  Pencil,
  Scale,
  Search,
  Target,
  Trash2,
  Upload,
} from "lucide-react";
import type { Project } from "@/lib/catalog";
import {
  SOURCE_ROLE_LABELS,
  matchesPrivateSearch,
  type CreativeProject,
  type SavedProjectNote,
} from "@/lib/workspace";
import {
  buildCreativeProjectJourneyRecap,
  linkRepoTipDismissedKey,
} from "@/lib/project-journey";

type CreativeProjectsViewProps = {
  creativeProjects: CreativeProject[];
  activeLinkedId: string | null;
  projects: Project[];
  savedNotes?: Record<string, SavedProjectNote>;
  onReopen: (projectId: string) => void;
  onRename: (projectId: string, title: string) => void;
  onDuplicate: (project: CreativeProject) => void;
  onDelete: (project: CreativeProject) => void;
  onOpenExportBrief: (project: CreativeProject) => void;
  onCopyResumeBrief: (project: CreativeProject) => void;
  onViewLicensing: (project: CreativeProject) => void;
  onLinkOutcomeRepo: (project: CreativeProject) => void;
  onPublishCard: (project: CreativeProject) => void;
  onExploreToStartBoard: () => void;
  onConnectProject: () => void;
  onImportPortableDraft?: (rawJson: string) => { ok: boolean; message: string };
};

export function CreativeProjectsView({
  creativeProjects,
  activeLinkedId,
  projects,
  savedNotes = {},
  onReopen,
  onRename,
  onDuplicate,
  onDelete,
  onOpenExportBrief,
  onCopyResumeBrief,
  onViewLicensing,
  onLinkOutcomeRepo,
  onPublishCard,
  onExploreToStartBoard,
  onConnectProject,
  onImportPortableDraft,
}: CreativeProjectsViewProps) {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [linkTipDismissed, setLinkTipDismissed] = useState(true);
  const [importOpen, setImportOpen] = useState(false);
  const [importJson, setImportJson] = useState("");
  const [importError, setImportError] = useState("");

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        setLinkTipDismissed(
          localStorage.getItem(linkRepoTipDismissedKey) === "dismissed",
        );
      } catch {
        setLinkTipDismissed(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  function dismissLinkTip() {
    setLinkTipDismissed(true);
    try {
      localStorage.setItem(linkRepoTipDismissedKey, "dismissed");
    } catch {
      // Ignore storage errors
    }
  }

  function commitRename(id: string) {
    if (renameDraft.trim()) {
      onRename(id, renameDraft.trim());
    }
    setRenamingId(null);
  }

  const orderedCreativeProjects = [...creativeProjects].sort(
    (a, b) => (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0),
  );

  const visibleCreativeProjects = searchQuery.trim()
    ? orderedCreativeProjects.filter((cp) => {
        const attached = cp.selected
          .map((id) => projects.find((p) => p.id === id))
          .filter((p): p is Project => Boolean(p));
        const searchFields: (string | undefined)[] = [
          cp.title,
          cp.guidelines,
          cp.preferences,
          cp.parameters,
          ...cp.messages.filter((m) => m.role === "user").map((m) => m.text),
          ...cp.goals.flatMap((g) => [g.text, g.note]),
          ...cp.milestones.flatMap((m) => [m.text, m.note]),
          ...cp.requestedResearch.map((r) => r.prompt),
          ...(cp.relatedProjectIds ?? []).map(
            (rid) => creativeProjects.find((item) => item.id === rid)?.title,
          ),
          ...attached.flatMap((src) => {
            const note = savedNotes[src.id];
            return [
              src.name,
              src.title,
              src.description,
              note?.why,
              note?.role ? SOURCE_ROLE_LABELS[note.role] : undefined,
            ];
          }),
        ];
        return matchesPrivateSearch(searchQuery, searchFields);
      })
    : orderedCreativeProjects;

  return (
    <section className="creative-projects-page" aria-label="Creative Projects">
      <header className="page-hero">
        <div className="page-hero-copy">
          <div className="eyebrow">
            Private boards · Recently touched first
          </div>
          <h1>
            Creative <em>Projects.</em>
          </h1>
          <p>
            Reopen any board right where you left off, or find an idea by a rough
            note, goal, or source reason.
          </p>
        </div>
        <div className="workspace-export-actions">
          <button
            type="button"
            className="primary-button"
            onClick={onExploreToStartBoard}
          >
            <Compass size={16} aria-hidden="true" />
            Start from Explore
          </button>
          <button
            type="button"
            className="outline-button"
            onClick={onConnectProject}
          >
            <GitBranch size={16} aria-hidden="true" />
            Connect repo
          </button>
          {onImportPortableDraft && (
            <button
              type="button"
              className="ghost-button"
              data-testid="import-portable-draft-toggle"
              aria-expanded={importOpen}
              onClick={() => {
                setImportOpen((v) => !v);
                setImportError("");
              }}
            >
              <Upload size={16} aria-hidden="true" />
              Import JSON
            </button>
          )}
        </div>
      </header>

      {creativeProjects.length > 0 && (
        <div className="cp-search-bar">
          <label className="search-box">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              maxLength={240}
              data-testid="projects-search-input"
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search your ideas, rough notes, goals, or saved reasons…"
              aria-label="Search Creative Projects"
            />
          </label>
          {searchQuery.trim() && (
            <button
              type="button"
              className="ghost-button compact-btn"
              onClick={() => setSearchQuery("")}
            >
              Clear
            </button>
          )}
        </div>
      )}

      {importOpen && onImportPortableDraft && (
        <form
          className="board-flow-bar"
          data-testid="import-portable-draft-panel"
          onSubmit={(e) => {
            e.preventDefault();
            const res = onImportPortableDraft(importJson);
            if (res.ok) {
              setImportJson("");
              setImportError("");
              setImportOpen(false);
            } else {
              setImportError(res.message);
            }
          }}
        >
          <p className="publish-lead">
            Choose a project draft file or paste its JSON. Import creates a private copy.
          </p>
          <label>
            Project draft file
            <input
              type="file"
              accept=".json,application/json"
              onChange={async (event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                if (!file) return;
                if (file.size > 128 * 1024) {
                  setImportError("Choose a draft file smaller than 128 KiB.");
                  return;
                }
                try {
                  setImportJson(await file.text());
                  setImportError("");
                } catch {
                  setImportError("Couldn’t read this file. Try choosing it again.");
                }
              }}
            />
          </label>
          <textarea
            rows={4}
            value={importJson}
            data-testid="import-portable-draft-textarea"
            onChange={(e) => {
              setImportJson(e.target.value);
              if (importError) setImportError("");
            }}
            placeholder='{"title":"My idea","notes":["Initial brainstorm"],"goals":[{"text":"First step"}],"requestedResearch":["Compare MIT libraries"],"sourceIds":[]}'
          />
          {importError && (
            <p className="board-name-error" role="alert">
              {importError}
            </p>
          )}
          <div className="board-save-controls">
            <button
              type="submit"
              className="primary-button compact-btn"
              data-testid="import-portable-draft-submit"
              disabled={!importJson.trim()}
            >
              Import private draft
            </button>
            <button
              type="button"
              className="ghost-button compact-btn"
              onClick={() => {
                setImportOpen(false);
                setImportError("");
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {creativeProjects.length > 0 && !linkTipDismissed && (
        <div
          className="first-use-tip cp-first-tip"
          role="region"
          aria-label="Link project repository tip"
          data-testid="link-repo-first-tip"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              dismissLinkTip();
            }
          }}
        >
          <Lightbulb size={16} aria-hidden="true" />
          <p>
            Once you have a repo for your idea, add it here to document how your
            project came together.{" "}
            <span>(A repo is your project’s online folder of files on GitHub.)</span>
          </p>
          <button
            type="button"
            className="outline-button compact-btn"
            data-testid="dismiss-link-repo-tip-btn"
            onClick={dismissLinkTip}
          >
            Got it
          </button>
        </div>
      )}

      {visibleCreativeProjects.length > 0 ? (
        <div className="creative-project-grid" data-testid="creative-projects-list">
          {visibleCreativeProjects.map((cp) => {
            const attached = cp.selected
              .map((id) => projects.find((p) => p.id === id))
              .filter((p): p is Project => Boolean(p));
            const isActive = activeLinkedId === cp.id;
            const goalsDone = cp.goals.filter((g) => g.done).length;
            const milestonesDone = cp.milestones.filter((m) => m.done).length;
            const latestNote = cp.messages
              .filter((m) => m.role === "user")
              .at(-1)?.text;

            return (
              <article
                key={cp.id}
                className={`creative-project-card ${isActive ? "is-active" : ""}`}
              >
                <div className="cp-card-head">
                  {renamingId === cp.id ? (
                    <form
                      className="cp-rename-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        commitRename(cp.id);
                      }}
                    >
                      <input
                        type="text"
                        value={renameDraft}
                        maxLength={120}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        autoFocus
                        aria-label="Rename creative project"
                      />
                      <button type="submit" className="primary-button compact-btn">
                        Save
                      </button>
                      <button
                        type="button"
                        className="ghost-button compact-btn"
                        onClick={() => setRenamingId(null)}
                      >
                        Cancel
                      </button>
                    </form>
                  ) : (
                    <>
                      <div>
                        <div className="cp-title-line">
                          <h2>{cp.title}</h2>
                          {isActive && (
                            <span className="stamp-pill stamp-pill-vetted">
                              Open on Source Board
                            </span>
                          )}
                        </div>
                        <small className="cp-updated">
                          Updated {cp.updatedAt.slice(0, 10)} · rev {cp.revision}
                        </small>
                      </div>
                      <button
                        type="button"
                        className="icon-button tiny-icon"
                        aria-label={`Rename ${cp.title}`}
                        onClick={() => {
                          setRenamingId(cp.id);
                          setRenameDraft(cp.title);
                        }}
                      >
                        <Pencil size={15} aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>

                {latestNote && (
                  <p className="cp-excerpt">
                    {latestNote.length > 180
                      ? `${latestNote.slice(0, 177)}…`
                      : latestNote}
                  </p>
                )}

                <div className="cp-stats">
                  <span className="stamp-pill">
                    <Layers3 size={12} aria-hidden="true" />
                    {attached.length} source{attached.length === 1 ? "" : "s"}
                  </span>
                  {cp.goals.length > 0 && (
                    <span className="stamp-pill">
                      <Target size={12} aria-hidden="true" />
                      Goals {goalsDone}/{cp.goals.length}
                    </span>
                  )}
                  {cp.milestones.length > 0 && (
                    <span className="stamp-pill">
                      <Flag size={12} aria-hidden="true" />
                      Milestones {milestonesDone}/{cp.milestones.length}
                    </span>
                  )}
                  {cp.requestedResearch.length > 0 && (
                    <span className="stamp-pill">
                      <Search size={12} aria-hidden="true" />
                      {cp.requestedResearch.length} research{" "}
                      {cp.instructAgentToBegin ? "· agent opt-in" : ""}
                    </span>
                  )}
                </div>

                {attached.length > 0 && (
                  <div className="cp-sources-preview">
                    {attached.slice(0, 5).map((src) => (
                      <span key={src.id} className="cp-source-chip">
                        <span
                          className={`project-dot ${src.art}`}
                          aria-hidden="true"
                        />
                        {src.name}
                      </span>
                    ))}
                    {attached.length > 5 && (
                      <span className="cp-source-chip">
                        +{attached.length - 5} more
                      </span>
                    )}
                  </div>
                )}

                {cp.relatedProjectIds && cp.relatedProjectIds.length > 0 && (
                  <div
                    className="cp-related-row"
                    data-testid={`cp-related-${cp.id}`}
                  >
                    <span className="related-ideas-label">Related:</span>
                    {cp.relatedProjectIds
                      .map((rid) => creativeProjects.find((x) => x.id === rid))
                      .filter((x): x is CreativeProject => Boolean(x))
                      .map((rel) => (
                        <button
                          key={rel.id}
                          type="button"
                          className="cp-source-chip cp-related-chip-btn"
                          onClick={() => onReopen(rel.id)}
                        >
                          {rel.title}
                        </button>
                      ))}
                  </div>
                )}

                {cp.linkedOutcomeRepo && (
                  <div className="cp-linked-repo-chip">
                    <GitBranch size={13} aria-hidden="true" />
                    <a
                      href={cp.linkedOutcomeRepo.source}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {cp.linkedOutcomeRepo.repo}
                      <ExternalLink size={12} aria-hidden="true" />
                    </a>
                    {cp.publishedCardId && (
                      <span className="stamp-pill stamp-pill-private">
                        <Globe size={11} aria-hidden="true" />
                        Published card
                      </span>
                    )}
                  </div>
                )}

                {(() => {
                  const recap = buildCreativeProjectJourneyRecap(cp);
                  if (!recap.events.length && !recap.undatedNoteCount) return null;
                  return (
                    <details
                      className="journey-recap-details"
                      data-testid="cp-journey-recap"
                    >
                      <summary>
                        Project journey recap ({recap.events.length} recorded
                        event{recap.events.length === 1 ? "" : "s"})
                      </summary>
                      <ol className="journey-timeline">
                        {recap.events.map((ev) => (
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
                      {recap.undatedNoteCount > 0 && (
                        <small className="journey-undated-note">
                          Plus {recap.undatedNoteCount} earlier undated
                          brainstorm note
                          {recap.undatedNoteCount === 1 ? "" : "s"}.
                        </small>
                      )}
                    </details>
                  );
                })()}

                <div className="cp-card-actions">
                  <button
                    type="button"
                    className="primary-button compact-btn"
                    onClick={() => onReopen(cp.id)}
                  >
                    {isActive ? "Continue editing" : "Reopen on board"}
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="outline-button compact-btn"
                    data-testid="cp-copy-resume-btn"
                    onClick={() => onCopyResumeBrief(cp)}
                  >
                    <Copy size={14} aria-hidden="true" />
                    Copy resume brief
                  </button>
                  <button
                    type="button"
                    className="outline-button compact-btn"
                    data-testid="cp-export-brief-btn"
                    onClick={() => onOpenExportBrief(cp)}
                  >
                    <Download size={14} aria-hidden="true" />
                    Export
                  </button>
                  <details className="cp-more-actions">
                    <summary className="ghost-button compact-btn">
                      More actions
                    </summary>
                    <div className="cp-more-actions-menu">
                      <button
                        type="button"
                        className="outline-button compact-btn"
                        data-testid="link-outcome-repo-btn"
                        onClick={() => onLinkOutcomeRepo(cp)}
                      >
                        <GitBranch size={14} aria-hidden="true" />
                        {cp.linkedOutcomeRepo
                          ? "Change linked repo"
                          : "Link your GitHub repo"}
                      </button>
                      <button
                        type="button"
                        className="outline-button compact-btn"
                        data-testid="publish-card-btn"
                        onClick={() => onPublishCard(cp)}
                      >
                        <Globe size={14} aria-hidden="true" />
                        {cp.publishedCardId
                          ? "Manage published card"
                          : "Publish project card"}
                      </button>
                      <button
                        type="button"
                        className="outline-button compact-btn"
                        data-testid="cp-view-licensing-btn"
                        onClick={() => onViewLicensing(cp)}
                      >
                        <Scale size={14} aria-hidden="true" />
                        View licensing details
                      </button>
                      <button
                        type="button"
                        className="ghost-button compact-btn"
                        onClick={() => onDuplicate(cp)}
                      >
                        <Copy size={14} aria-hidden="true" />
                        Duplicate
                      </button>
                      <button
                        type="button"
                        className="ghost-button compact-btn danger-text"
                        onClick={() => onDelete(cp)}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        Delete
                      </button>
                    </div>
                  </details>
                </div>
              </article>
            );
          })}
        </div>
      ) : creativeProjects.length > 0 && searchQuery.trim() ? (
        <div className="empty-state" data-testid="projects-search-empty">
          <Search size={28} aria-hidden="true" />
          <h3>No matching Creative Projects.</h3>
          <p>
            No saved board title, note, goal, or source reason matched &ldquo;
            {searchQuery.trim()}&rdquo;.
          </p>
          <button
            type="button"
            className="outline-button"
            onClick={() => setSearchQuery("")}
          >
            Clear search
          </button>
        </div>
      ) : (
        <div className="empty-state">
          <FolderKanban size={30} aria-hidden="true" />
          <h3>No Creative Projects saved yet.</h3>
          <p>
            Start brainstorming on Source Board, attach one or more sources (or
            connect your own repository), and click Save to Creative Projects.
          </p>
          <div className="workspace-export-actions">
            <button
              type="button"
              className="primary-button"
              onClick={onExploreToStartBoard}
            >
              Start board from Explore
            </button>
            <button
              type="button"
              className="outline-button"
              onClick={onConnectProject}
            >
              Connect an existing project
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
