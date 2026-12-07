"use client";

import { useState, type DragEvent, type FormEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderInput,
  FolderPlus,
  GitBranch,
  GripVertical,
  LayoutGrid,
  List,
  Lock,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import type { Project } from "@/lib/catalog";
import {
  SOURCE_ROLE_LABELS,
  type ConnectedProject,
  type LibraryFolder,
  type LibraryLayout,
  type SavedProjectNote,
  type SourceRole,
} from "@/lib/workspace";
import { ProjectVisual } from "@/components/project-visual";
import { LocalImage } from "@/components/local-image";
import { ShareRepoPopover } from "@/components/share-repo-popover";

const SOURCE_ROLE_OPTIONS: SourceRole[] = [
  "inspiration",
  "starting-point",
  "design-reference",
  "investigate",
];

type SavedLibraryViewProps = {
  layout: LibraryLayout;
  filteredProjects: Project[];
  allSavedProjects: Project[];
  selectedIds: string[];
  savedNotes?: Record<string, SavedProjectNote>;
  onUpdateSavedNote?: (
    projectId: string,
    patch: { why?: string; role?: SourceRole | null },
  ) => void;
  onSetViewMode: (mode: "grid" | "list") => void;
  onCreateFolder: (name: string, initialIds?: string[]) => void;
  onRenameFolder: (folderId: string, name: string) => void;
  onDeleteFolder: (folderId: string) => void;
  onMoveItemToFolder: (itemId: string, targetFolderId: string | null) => void;
  onReorderFolders: (fromIndex: number, toIndex: number) => void;
  onReorderItems: (
    containerId: "root" | string,
    fromIndex: number,
    toIndex: number,
  ) => void;
  onGroupIntoNewFolder: (
    firstId: string,
    secondId: string,
    folderName: string,
  ) => void;
  onInspect: (project: Project) => void;
  onToggleBoard: (id: string) => void;
  onRemoveFromLibrary: (id: string) => void;
  onEditConnected?: (project: ConnectedProject) => void;
  onOpenConnectProject: () => void;
  onShareStatus?: (message: string) => void;
  categoryLabel: (name: string) => string;
  sourceHostLabel: (project: Project) => string;
};

type DragPayload =
  | { kind: "project"; id: string; containerId: "root" | string; index: number }
  | { kind: "folder"; id: string; index: number };

function isConnected(project: Project): project is ConnectedProject {
  return (project as Partial<ConnectedProject>).connected === true;
}

export function SavedLibraryView(props: SavedLibraryViewProps) {
  const {
    layout,
    filteredProjects,
    allSavedProjects,
    selectedIds,
    savedNotes = {},
    onUpdateSavedNote,
    onSetViewMode,
    onCreateFolder,
    onRenameFolder,
    onDeleteFolder,
    onMoveItemToFolder,
    onReorderFolders,
    onReorderItems,
    onGroupIntoNewFolder,
    onInspect,
    onToggleBoard,
    onRemoveFromLibrary,
    onEditConnected,
    onOpenConnectProject,
    onShareStatus,
    categoryLabel,
    sourceHostLabel,
  } = props;

  const [addingFolder, setAddingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [collapsedFolders, setCollapsedFolders] = useState<Set<string>>(
    () => new Set(),
  );
  const [renamingFolderId, setRenamingFolderId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [dragState, setDragState] = useState<DragPayload | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);

  // Prompt modal state when dropping one project onto another (or keyboard/touch "Group with…")
  const [groupPrompt, setGroupPrompt] = useState<{
    first: Project;
    second: Project;
  } | null>(null);
  const [groupFolderName, setGroupFolderName] = useState("");

  // Accessible keyboard/touch "Group with another project" picker
  const [groupingSource, setGroupingSource] = useState<Project | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteWhyDraft, setNoteWhyDraft] = useState("");
  const [noteRoleDraft, setNoteRoleDraft] = useState<SourceRole | null>(null);

  function renderSavedWhyBlock(project: Project) {
    const note = savedNotes[project.id];
    const isEditing = editingNoteId === project.id;

    if (isEditing && onUpdateSavedNote) {
      return (
        <form
          className="quick-why-capture"
          data-testid={`saved-why-editor-${project.id}`}
          onSubmit={(e) => {
            e.preventDefault();
            onUpdateSavedNote(project.id, {
              why: noteWhyDraft,
              role: noteRoleDraft,
            });
            setEditingNoteId(null);
          }}
        >
          <input
            type="text"
            value={noteWhyDraft}
            maxLength={280}
            placeholder="What would you use this for? (optional)"
            aria-label={`Why you saved ${project.name}`}
            onChange={(e) => setNoteWhyDraft(e.target.value)}
            autoFocus
          />
          <div className="quick-why-roles" role="group" aria-label="Source role">
            {SOURCE_ROLE_OPTIONS.map((role) => (
              <button
                key={role}
                type="button"
                className={`quick-why-role-chip ${noteRoleDraft === role ? "is-selected" : ""}`}
                aria-pressed={noteRoleDraft === role}
                onClick={() =>
                  setNoteRoleDraft((cur) => (cur === role ? null : role))
                }
              >
                {SOURCE_ROLE_LABELS[role]}
              </button>
            ))}
          </div>
          <div className="quick-why-actions">
            <button type="submit" className="primary-button compact-btn">
              Save note
            </button>
            <button
              type="button"
              className="ghost-button compact-btn"
              onClick={() => setEditingNoteId(null)}
            >
              Cancel
            </button>
          </div>
        </form>
      );
    }

    return (
      <div className="saved-why-row" data-testid={`saved-why-${project.id}`}>
        {note?.role && (
          <span className="stamp-pill stamp-pill-vetted">
            {SOURCE_ROLE_LABELS[note.role]}
          </span>
        )}
        {note?.why ? (
          <p className="saved-why-text">{note.why}</p>
        ) : (
          <span className="saved-why-empty">No why-note yet</span>
        )}
        {onUpdateSavedNote && (
          <button
            type="button"
            className="text-button saved-why-edit-btn"
            onClick={() => {
              setEditingNoteId(project.id);
              setNoteWhyDraft(note?.why ?? "");
              setNoteRoleDraft(note?.role ?? null);
            }}
          >
            {note?.why || note?.role ? "Edit note" : "+ Add why"}
          </button>
        )}
      </div>
    );
  }

  const visibleById = new Map(filteredProjects.map((p) => [p.id, p]));
  const orderedFolders: LibraryFolder[] = layout.folderOrder
    .map((id) => layout.folders.find((f) => f.id === id))
    .filter((f): f is LibraryFolder => Boolean(f));
  const rootProjects: Project[] = layout.rootOrder
    .map((id) => visibleById.get(id))
    .filter((p): p is Project => Boolean(p));

  function handleCreateFolder(event: FormEvent) {
    event.preventDefault();
    if (!newFolderName.trim()) return;
    onCreateFolder(newFolderName.trim());
    setNewFolderName("");
    setAddingFolder(false);
  }

  function handleConfirmGroup(event: FormEvent) {
    event.preventDefault();
    if (!groupPrompt || !groupFolderName.trim()) return;
    onGroupIntoNewFolder(
      groupPrompt.first.id,
      groupPrompt.second.id,
      groupFolderName.trim(),
    );
    setGroupPrompt(null);
    setGroupFolderName("");
  }

  function startProjectDrag(
    event: DragEvent,
    project: Project,
    containerId: "root" | string,
    index: number,
  ) {
    const payload: DragPayload = {
      kind: "project",
      id: project.id,
      containerId,
      index,
    };
    setDragState(payload);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("application/x-opensorts-drag", JSON.stringify(payload));
  }

  function startFolderDrag(event: DragEvent, folder: LibraryFolder, index: number) {
    const payload: DragPayload = { kind: "folder", id: folder.id, index };
    setDragState(payload);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("application/x-opensorts-drag", JSON.stringify(payload));
  }

  function readPayload(event: DragEvent): DragPayload | null {
    if (dragState) return dragState;
    try {
      const raw = event.dataTransfer.getData("application/x-opensorts-drag");
      return raw ? (JSON.parse(raw) as DragPayload) : null;
    } catch {
      return null;
    }
  }

  function handleDropOnProject(
    event: DragEvent,
    targetProject: Project,
    targetContainer: "root" | string,
    targetIndex: number,
  ) {
    event.preventDefault();
    event.stopPropagation();
    setDropTargetId(null);
    const payload = readPayload(event);
    setDragState(null);
    if (!payload || payload.kind !== "project" || payload.id === targetProject.id) {
      return;
    }
    const draggedProject = allSavedProjects.find((p) => p.id === payload.id);
    if (!draggedProject) return;

    // Dropping one project onto another prompts to name a new folder containing both!
    if (targetContainer === "root") {
      setGroupPrompt({ first: draggedProject, second: targetProject });
      setGroupFolderName(`${targetProject.name} & ${draggedProject.name}`.slice(0, 60));
      return;
    }

    // Inside an existing folder: reorder if same folder, otherwise file into folder
    if (payload.containerId === targetContainer) {
      onReorderItems(targetContainer, payload.index, targetIndex);
    } else {
      onMoveItemToFolder(payload.id, targetContainer);
    }
  }

  function handleDropOnFolder(
    event: DragEvent,
    folder: LibraryFolder,
    folderIndex: number,
  ) {
    event.preventDefault();
    event.stopPropagation();
    setDropTargetId(null);
    const payload = readPayload(event);
    setDragState(null);
    if (!payload) return;
    if (payload.kind === "folder") {
      if (payload.index !== folderIndex) {
        onReorderFolders(payload.index, folderIndex);
      }
      return;
    }
    onMoveItemToFolder(payload.id, folder.id);
  }

  function handleDropOnRootZone(event: DragEvent) {
    event.preventDefault();
    setDropTargetId(null);
    const payload = readPayload(event);
    setDragState(null);
    if (!payload || payload.kind !== "project") return;
    if (payload.containerId !== "root") {
      onMoveItemToFolder(payload.id, null);
    }
  }

  function renderProjectVisualThumb(project: Project) {
    if (isConnected(project) && project.headerLocalBlobId && !project.thumbnail) {
      return (
        <LocalImage
          blobId={project.headerLocalBlobId}
          alt={project.name}
          className="project-visual-img"
        />
      );
    }
    return <ProjectVisual project={project} />;
  }

  function renderItemControls(
    project: Project,
    containerId: "root" | string,
    index: number,
    totalInContainer: number,
  ) {
    const isSelected = selectedIds.includes(project.id);
    const otherProjects = allSavedProjects.filter((p) => p.id !== project.id);

    return (
      <div className="lib-item-controls">
        <div className="lib-move-group" role="group" aria-label={`Organize ${project.name}`}>
          <button
            type="button"
            className="icon-button tiny-icon"
            aria-label={`Move ${project.name} up`}
            disabled={index === 0}
            onClick={() => onReorderItems(containerId, index, index - 1)}
          >
            <ArrowUp size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-button tiny-icon"
            aria-label={`Move ${project.name} down`}
            disabled={index === totalInContainer - 1}
            onClick={() => onReorderItems(containerId, index, index + 1)}
          >
            <ArrowDown size={14} aria-hidden="true" />
          </button>

          <label className="lib-folder-move-select">
            <FolderInput size={14} aria-hidden="true" />
            <span className="sr-only">Move {project.name} to folder</span>
            <select
              aria-label={`Move ${project.name} to folder`}
              value={containerId === "root" ? "" : containerId}
              onChange={(e) =>
                onMoveItemToFolder(project.id, e.target.value || null)
              }
            >
              <option value="">Library root</option>
              {orderedFolders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>

          {otherProjects.length > 0 && (
            <button
              type="button"
              className="ghost-button compact-btn"
              title="Group with another saved project into a new folder (touch/keyboard alternative to drag-drop)"
              onClick={() => setGroupingSource(project)}
            >
              <FolderPlus size={14} aria-hidden="true" />
              <span>Group…</span>
            </button>
          )}
        </div>

        <div className="lib-action-group">
          {isConnected(project) && onEditConnected && (
            <button
              type="button"
              className="ghost-button compact-btn"
              onClick={() => onEditConnected(project)}
            >
              <Pencil size={13} aria-hidden="true" />
              Edit
            </button>
          )}
          <button
            type="button"
            className={`add-project ${isSelected ? "is-added" : ""}`}
            onClick={() => onToggleBoard(project.id)}
            aria-pressed={isSelected}
          >
            {isSelected ? (
              <Check size={14} aria-hidden="true" />
            ) : (
              <Plus size={14} aria-hidden="true" />
            )}
            <span>{isSelected ? "On board" : "Add to board"}</span>
          </button>
          <ShareRepoPopover
            name={project.name}
            repo={project.repo}
            source={project.source}
            description={project.description}
            coverUrl={project.thumbnail?.url}
            compact
            onStatus={onShareStatus}
          />
          <button
            type="button"
            className="icon-button tiny-icon"
            aria-label={`Remove ${project.name} from Saved Library`}
            title="Remove from Saved Library"
            onClick={() => onRemoveFromLibrary(project.id)}
          >
            <Bookmark size={15} fill="currentColor" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  function renderProjectCollection(
    items: Project[],
    containerId: "root" | string,
  ) {
    if (!items.length) return null;

    if (layout.viewMode === "list") {
      return (
        <div
          className="library-file-list"
          role="list"
          data-testid={`library-list-${containerId}`}
        >
          {items.map((p, index) => {
            const isDrop = dropTargetId === `proj:${p.id}`;
            return (
              <div
                key={p.id}
                role="listitem"
                draggable
                onDragStart={(e) => startProjectDrag(e, p, containerId, index)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropTargetId(`proj:${p.id}`);
                }}
                onDragLeave={() => setDropTargetId(null)}
                onDrop={(e) => handleDropOnProject(e, p, containerId, index)}
                className={`library-file-row ${isDrop ? "is-drop-target" : ""}`}
              >
                <span
                  className="drag-grip"
                  aria-hidden="true"
                  title="Drag to reorder, drop into a folder, or drop onto another project to create a folder"
                >
                  <GripVertical size={16} />
                </span>
                <button
                  type="button"
                  className="file-row-thumb"
                  onClick={() => onInspect(p)}
                  aria-label={`Inspect ${p.name}`}
                >
                  {renderProjectVisualThumb(p)}
                </button>
                <div className="file-row-main">
                  <button
                    type="button"
                    className="file-row-title"
                    onClick={() => onInspect(p)}
                  >
                    <strong>{p.name}</strong>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </button>
                  <p>{p.description}</p>
                  {renderSavedWhyBlock(p)}
                  <div className="editorial-stamps">
                    <a
                      href={p.source}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="stamp-pill stamp-pill-link"
                    >
                      {sourceHostLabel(p)} ↗
                    </a>
                    <span className="stamp-pill">{categoryLabel(p.category)}</span>
                    {isConnected(p) && p.forgeVisibility === "private" && (
                      <span className="stamp-pill">
                        <Lock size={11} aria-hidden="true" /> Private repo
                      </span>
                    )}
                    <span className="stamp-pill">
                      {p.evidence?.license ?? p.license ?? "License unreviewed"}
                    </span>
                  </div>
                </div>
                {renderItemControls(p, containerId, index, items.length)}
              </div>
            );
          })}
        </div>
      );
    }

    return (
      <div
        className="project-grid library-grid"
        data-testid={`library-grid-${containerId}`}
      >
        {items.map((p, index) => {
          const isDrop = dropTargetId === `proj:${p.id}`;
          return (
            <article
              key={p.id}
              draggable
              onDragStart={(e) => startProjectDrag(e, p, containerId, index)}
              onDragOver={(e) => {
                e.preventDefault();
                setDropTargetId(`proj:${p.id}`);
              }}
              onDragLeave={() => setDropTargetId(null)}
              onDrop={(e) => handleDropOnProject(e, p, containerId, index)}
              className={`project-card library-card ${isDrop ? "is-drop-target" : ""}`}
            >
              <div className="card-image">
                <button
                  type="button"
                  className="art-button"
                  onClick={() => onInspect(p)}
                  aria-label={`Inspect ${p.name}`}
                >
                  {renderProjectVisualThumb(p)}
                </button>
                <span className="image-tag">{categoryLabel(p.category)}</span>
                <span
                  className="card-drag-badge"
                  title="Drag onto another project to create a folder, or use Move controls below"
                >
                  <GripVertical size={14} aria-hidden="true" />
                </span>
              </div>
              <div className="card-body">
                <div className="card-title">
                  <button type="button" onClick={() => onInspect(p)}>
                    <h3>{p.title}</h3>
                  </button>
                  <ArrowUpRight size={17} aria-hidden="true" />
                </div>
                <p className="card-description">{p.description}</p>
                {renderSavedWhyBlock(p)}
                <div className="editorial-stamps">
                  <a
                    href={p.source}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="stamp-pill stamp-pill-link"
                  >
                    {sourceHostLabel(p)} ↗
                  </a>
                  {isConnected(p) && (
                    <span className="stamp-pill">
                      {p.forgeVisibility === "private" ? "Private repo" : "Connected"}
                    </span>
                  )}
                  <span className="stamp-pill">
                    {p.evidence?.license ?? p.license ?? "License unreviewed"}
                  </span>
                </div>
                {renderItemControls(p, containerId, index, items.length)}
              </div>
            </article>
          );
        })}
      </div>
    );
  }

  return (
    <div className="saved-library-organizer" data-testid="saved-library-view">
      {/* Toolbar: Grid / File-list toggle, + Add folder, Connect existing project */}
      <div className="library-toolbar">
        <div
          className="view-mode-toggle"
          role="group"
          aria-label="Saved Library layout"
        >
          <button
            type="button"
            className={layout.viewMode === "grid" ? "is-active" : ""}
            aria-pressed={layout.viewMode === "grid"}
            data-testid="library-view-grid"
            onClick={() => onSetViewMode("grid")}
          >
            <LayoutGrid size={15} aria-hidden="true" />
            Grid
          </button>
          <button
            type="button"
            className={layout.viewMode === "list" ? "is-active" : ""}
            aria-pressed={layout.viewMode === "list"}
            data-testid="library-view-list"
            onClick={() => onSetViewMode("list")}
          >
            <List size={15} aria-hidden="true" />
            File list
          </button>
        </div>

        <div className="library-toolbar-actions">
          <button
            type="button"
            className="outline-button compact-btn"
            data-testid="add-folder-btn"
            onClick={() => setAddingFolder((v) => !v)}
          >
            <FolderPlus size={15} aria-hidden="true" />
            + Add folder
          </button>
          <button
            type="button"
            className="primary-button compact-btn"
            onClick={onOpenConnectProject}
          >
            <GitBranch size={15} aria-hidden="true" />
            Connect an existing project
          </button>
        </div>
      </div>

      <p className="library-hint">
        Drag a project onto another project to create a new folder, drag into
        any folder to file it, or use the Move and Group controls on any item
        with keyboard or touch.
      </p>

      {addingFolder && (
        <form className="inline-folder-form" onSubmit={handleCreateFolder}>
          <Folder size={17} aria-hidden="true" />
          <input
            type="text"
            value={newFolderName}
            maxLength={80}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder="Folder name (e.g. Pixel Art Tools, Lighting Ideas)…"
            aria-label="New folder name"
            autoFocus
          />
          <button
            type="submit"
            className="primary-button compact-btn"
            disabled={!newFolderName.trim()}
          >
            Create folder
          </button>
          <button
            type="button"
            className="ghost-button compact-btn"
            onClick={() => {
              setAddingFolder(false);
              setNewFolderName("");
            }}
          >
            Cancel
          </button>
        </form>
      )}

      {/* Reorganizable Folders */}
      {orderedFolders.length > 0 && (
        <div className="library-folders-stack">
          {orderedFolders.map((folder, folderIndex) => {
            const folderItems = folder.itemIds
              .map((id) => visibleById.get(id))
              .filter((p): p is Project => Boolean(p));
            const isCollapsed = collapsedFolders.has(folder.id);
            const isDrop = dropTargetId === `folder:${folder.id}`;

            return (
              <section
                key={folder.id}
                draggable
                onDragStart={(e) => startFolderDrag(e, folder, folderIndex)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropTargetId(`folder:${folder.id}`);
                }}
                onDragLeave={() => setDropTargetId(null)}
                onDrop={(e) => handleDropOnFolder(e, folder, folderIndex)}
                className={`library-folder ${isDrop ? "is-drop-target" : ""}`}
                aria-label={`Folder ${folder.name}`}
              >
                <div className="library-folder-head">
                  <span className="drag-grip" aria-hidden="true">
                    <GripVertical size={16} />
                  </span>
                  <button
                    type="button"
                    className="folder-collapse-btn"
                    aria-expanded={!isCollapsed}
                    onClick={() =>
                      setCollapsedFolders((prev) => {
                        const next = new Set(prev);
                        if (next.has(folder.id)) next.delete(folder.id);
                        else next.add(folder.id);
                        return next;
                      })
                    }
                  >
                    {isCollapsed ? (
                      <ChevronRight size={16} aria-hidden="true" />
                    ) : (
                      <ChevronDown size={16} aria-hidden="true" />
                    )}
                    <Folder size={17} aria-hidden="true" />
                    {renamingFolderId === folder.id ? null : (
                      <strong>{folder.name}</strong>
                    )}
                    <span className="checklist-count">
                      {folder.itemIds.length}
                    </span>
                  </button>

                  {renamingFolderId === folder.id ? (
                    <form
                      className="cp-rename-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (renameDraft.trim()) {
                          onRenameFolder(folder.id, renameDraft.trim());
                        }
                        setRenamingFolderId(null);
                      }}
                    >
                      <input
                        type="text"
                        value={renameDraft}
                        maxLength={80}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        aria-label="Rename folder"
                        autoFocus
                      />
                      <button
                        type="submit"
                        className="primary-button compact-btn"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        className="ghost-button compact-btn"
                        onClick={() => setRenamingFolderId(null)}
                      >
                        Cancel
                      </button>
                    </form>
                  ) : (
                    <div className="folder-head-actions">
                      <button
                        type="button"
                        className="icon-button tiny-icon"
                        aria-label={`Move folder ${folder.name} up`}
                        disabled={folderIndex === 0}
                        onClick={() =>
                          onReorderFolders(folderIndex, folderIndex - 1)
                        }
                      >
                        <ArrowUp size={14} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="icon-button tiny-icon"
                        aria-label={`Move folder ${folder.name} down`}
                        disabled={folderIndex === orderedFolders.length - 1}
                        onClick={() =>
                          onReorderFolders(folderIndex, folderIndex + 1)
                        }
                      >
                        <ArrowDown size={14} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="icon-button tiny-icon"
                        aria-label={`Rename folder ${folder.name}`}
                        onClick={() => {
                          setRenamingFolderId(folder.id);
                          setRenameDraft(folder.name);
                        }}
                      >
                        <Pencil size={14} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="icon-button tiny-icon"
                        aria-label={`Delete folder ${folder.name} (keeps saved projects)`}
                        title="Delete folder (returns its projects to Library root)"
                        onClick={() => onDeleteFolder(folder.id)}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>

                {!isCollapsed && (
                  <div className="library-folder-body">
                    {folderItems.length > 0 ? (
                      renderProjectCollection(folderItems, folder.id)
                    ) : (
                      <p className="folder-empty-drop">
                        Drop projects here or use “Move to folder” on any saved
                        project.
                      </p>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Unfoldered Saved Projects (Drop Zone back to Root) */}
      <div
        className={`library-root-zone ${dropTargetId === "root" ? "is-drop-target" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDropTargetId("root");
        }}
        onDragLeave={() => setDropTargetId(null)}
        onDrop={handleDropOnRootZone}
      >
        {orderedFolders.length > 0 && (
          <h3 className="library-root-heading">
            Unfiled projects ({rootProjects.length})
          </h3>
        )}
        {renderProjectCollection(rootProjects, "root")}
      </div>

      {/* Modal: Prompt to name new folder when dropping one project onto another */}
      {groupPrompt && (
        <div className="inline-modal-backdrop" role="presentation">
          <div
            className="inline-modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="group-folder-title"
          >
            <h3 id="group-folder-title">Name your new folder</h3>
            <p>
              Group <strong>{groupPrompt.second.name}</strong> and{" "}
              <strong>{groupPrompt.first.name}</strong> together in a new Saved
              Library folder.
            </p>
            <form onSubmit={handleConfirmGroup}>
              <input
                type="text"
                value={groupFolderName}
                maxLength={80}
                onChange={(e) => setGroupFolderName(e.target.value)}
                placeholder="Folder name…"
                autoFocus
                aria-label="New folder name"
              />
              <div className="detail-actions">
                <button
                  type="submit"
                  className="primary-button compact-btn"
                  disabled={!groupFolderName.trim()}
                >
                  Create folder
                </button>
                <button
                  type="button"
                  className="outline-button compact-btn"
                  onClick={() => setGroupPrompt(null)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Accessible Keyboard/Touch Modal: Choose another project to group into a new folder */}
      {groupingSource && (
        <div className="inline-modal-backdrop" role="presentation">
          <div
            className="inline-modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pick-group-partner-title"
          >
            <h3 id="pick-group-partner-title">
              Group “{groupingSource.name}” with another project
            </h3>
            <p>
              Choose a second project to place together in a new named folder:
            </p>
            <div className="group-partner-list">
              {allSavedProjects
                .filter((p) => p.id !== groupingSource.id)
                .map((partner) => (
                  <button
                    type="button"
                    key={partner.id}
                    className="outline-button full-width"
                    onClick={() => {
                      const src = groupingSource;
                      setGroupingSource(null);
                      setGroupPrompt({ first: src, second: partner });
                      setGroupFolderName(
                        `${partner.name} & ${src.name}`.slice(0, 60),
                      );
                    }}
                  >
                    <FolderPlus size={15} aria-hidden="true" />
                    <span>{partner.name}</span>
                  </button>
                ))}
            </div>
            <div className="detail-actions">
              <button
                type="button"
                className="ghost-button compact-btn"
                onClick={() => setGroupingSource(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
