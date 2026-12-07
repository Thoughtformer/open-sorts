"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Check,
  ExternalLink,
  GitBranch,
  Globe,
  ImagePlus,
  Lock,
  Plus,
  ShieldAlert,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  type ConnectedProject,
  type ConnectedProjectMedia,
  type LibraryFolder,
} from "@/lib/workspace";
import { saveLocalImage } from "@/lib/local-media";
import { createPrefixedId } from "@/lib/id";
import { LocalImage } from "@/components/local-image";
import { ContextualTip } from "@/components/contextual-tip";
import { InfoPopover } from "@/components/info-popover";
import {
  CONNECT_REPO_INTRO_COPY,
  type ContextualTipId,
} from "@/lib/contextual-tips";
import { taxonomy } from "@/lib/taxonomy";
import type { SourceEvidence } from "@/lib/catalog";
import type { ImportedRepoPreview } from "@/lib/connect-repo-server";

export type ConnectLicensingCheck = {
  evidence?: SourceEvidence;
  archived?: boolean;
  fork?: boolean;
  requestedRepo?: string;
  error?: string;
  status?: number;
  retryAt?: string;
};

type ConnectStatus = {
  publicImportAvailable: boolean;
  privateTokenImportAvailable: boolean;
  privateOAuthConfigured: { github: boolean; gitlab: boolean };
  blockers: string[];
};

type ConnectProjectDialogProps = {
  open: boolean;
  editingProject?: ConnectedProject | null;
  folders: LibraryFolder[];
  onClose: () => void;
  onSave: (
    project: ConnectedProject,
    options: {
      boardPlacement: "new-board" | "active-board" | "none";
      addToLibrary: boolean;
      folderId: string | null;
      licensingCheck?: ConnectLicensingCheck;
    },
  ) => void;
  onDeleteConnected?: (project: ConnectedProject) => void;
  introTipDismissed?: boolean;
  onDismissTip?: (id: ContextualTipId) => void;
};

export function ConnectProjectDialog({
  open,
  editingProject,
  folders,
  onClose,
  onSave,
  onDeleteConnected,
  introTipDismissed = true,
  onDismissTip,
}: ConnectProjectDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState<ConnectStatus | null>(null);

  const [repoUrl, setRepoUrl] = useState("");
  const [forge, setForge] = useState<"github" | "gitlab">("github");
  const [privateMode, setPrivateMode] = useState(false);
  const [privateToken, setPrivateToken] = useState("");
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState("");

  const [imported, setImported] = useState<ImportedRepoPreview | null>(null);
  const [licensingCheck, setLicensingCheck] = useState<
    ConnectLicensingCheck | undefined
  >(undefined);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(taxonomy[0].name);
  const [headerUrl, setHeaderUrl] = useState("");
  const [headerLocalBlobId, setHeaderLocalBlobId] = useState<string | undefined>(
    undefined,
  );
  const [additionalImages, setAdditionalImages] = useState<ConnectedProjectMedia[]>(
    [],
  );
  const [extraUrlInput, setExtraUrlInput] = useState("");
  const [extraCaptionInput, setExtraCaptionInput] = useState("");
  const [boardPlacement, setBoardPlacement] = useState<
    "new-board" | "active-board" | "none"
  >("new-board");
  const [addToLibrary, setAddToLibrary] = useState(true);
  const [folderId, setFolderId] = useState<string>("");

  const [opensortsSharing, setOpensortsSharing] = useState<"private" | "shared">(
    "private",
  );
  const [includeSourceLinkWhenShared, setIncludeSourceLinkWhenShared] =
    useState(false);
  const [shareBusy, setShareBusy] = useState(false);
  const [shareMessage, setShareMessage] = useState("");
  const [sharedCardId, setSharedCardId] = useState<string | undefined>(undefined);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    fetch("/api/connect-repo")
      .then((r) => (r.ok ? (r.json() as Promise<ConnectStatus>) : null))
      .then((data) => {
        if (active && data) setStatus(data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setImportError("");
      setShareMessage("");
      setPrivateToken("");
      if (editingProject) {
        setImported({
          origin: editingProject.origin ?? "github",
          repo: editingProject.repo,
          name: editingProject.name,
          source: editingProject.source,
          homepage: editingProject.homepage,
          description: editingProject.upstreamSnapshot.description,
          license: editingProject.license ?? null,
          defaultBranch: editingProject.defaultBranch || "main",
          forgeVisibility: editingProject.forgeVisibility,
          candidateImages: editingProject.thumbnail
            ? [
                {
                  url: editingProject.thumbnail.url,
                  creditUrl: editingProject.thumbnail.creditUrl,
                  creditLabel:
                    editingProject.thumbnail.creditLabel ??
                    `Project cover · ${editingProject.repo}`,
                  kind: editingProject.thumbnail.kind ?? "header",
                },
              ]
            : [],
        });
        setRepoUrl(editingProject.source);
        setForge(editingProject.origin ?? "github");
        setName(editingProject.name);
        setDescription(
          editingProject.customDescription ?? editingProject.description,
        );
        setCategory(editingProject.category);
        setHeaderUrl(editingProject.thumbnail?.url ?? "");
        setHeaderLocalBlobId(editingProject.headerLocalBlobId);
        setAdditionalImages(editingProject.additionalImages ?? []);
        setOpensortsSharing(editingProject.opensortsSharing);
        setSharedCardId(editingProject.sharedCardId);
        setIncludeSourceLinkWhenShared(editingProject.forgeVisibility === "public");
        setBoardPlacement("active-board");
        setAddToLibrary(true);
        setFolderId("");
      } else {
        setImported(null);
        setLicensingCheck(undefined);
        setRepoUrl("");
        setForge("github");
        setPrivateMode(false);
        setName("");
        setDescription("");
        setCategory(taxonomy[0].name);
        setHeaderUrl("");
        setHeaderLocalBlobId(undefined);
        setAdditionalImages([]);
        setExtraUrlInput("");
        setExtraCaptionInput("");
        setOpensortsSharing("private");
        setSharedCardId(undefined);
        setIncludeSourceLinkWhenShared(false);
        setBoardPlacement("new-board");
        setAddToLibrary(true);
        setFolderId("");
      }
    });
    return () => {
      active = false;
    };
  }, [open, editingProject]);

  async function handleImport(event: FormEvent) {
    event.preventDefault();
    if (!repoUrl.trim() || importing) return;
    setImporting(true);
    setImportError("");
    try {
      const response = await fetch("/api/connect-repo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repoUrl: repoUrl.trim(),
          forge,
          ...(privateMode && privateToken.trim()
            ? { privateToken: privateToken.trim() }
            : {}),
        }),
      });
      const data = (await response.json()) as {
        project?: ImportedRepoPreview;
        licensingCheck?: ConnectLicensingCheck;
        error?: string;
      };
      // Discard token immediately from client state after the single read-only request
      setPrivateToken("");
      if (!response.ok || !data.project) {
        throw new Error(data.error || "Could not import this repository.");
      }
      const p = data.project;
      setImported(p);
      setLicensingCheck(data.licensingCheck);
      setName(p.name);
      setDescription(p.description);
      setHeaderUrl(p.candidateImages[0]?.url ?? "");
      setHeaderLocalBlobId(undefined);
      setAdditionalImages(
        p.candidateImages.slice(1, 5).map((img, i) => ({
          id: `img-${i}-${Date.now()}`,
          url: img.url,
          caption: img.creditLabel,
          kind: img.kind,
        })),
      );
      setOpensortsSharing("private");
      setIncludeSourceLinkWhenShared(p.forgeVisibility === "public");
    } catch (error) {
      setImportError(
        error instanceof Error ? error.message : "Repository import failed.",
      );
    } finally {
      setImporting(false);
    }
  }

  async function handleHeaderUpload(file: File | undefined) {
    if (!file) return;
    setImportError("");
    try {
      const blobId = await saveLocalImage(file);
      setHeaderLocalBlobId(blobId);
      setHeaderUrl("");
    } catch (error) {
      setImportError(
        error instanceof Error ? error.message : "Image upload failed.",
      );
    }
  }

  async function handleExtraUpload(file: File | undefined) {
    if (!file) return;
    setImportError("");
    try {
      const blobId = await saveLocalImage(file);
      setAdditionalImages((prev) =>
        [
          ...prev,
          {
            id: createPrefixedId("local", 8),
            localBlobId: blobId,
            caption: file.name.slice(0, 120),
            kind: "media" as const,
          },
        ].slice(0, 12),
      );
    } catch (error) {
      setImportError(
        error instanceof Error ? error.message : "Image upload failed.",
      );
    }
  }

  function addExtraUrl() {
    const clean = extraUrlInput.trim();
    if (!clean) return;
    if (!/^https:\/\//i.test(clean)) {
      setImportError("Additional image URLs must start with https://");
      return;
    }
    setAdditionalImages((prev) =>
      [
        ...prev,
        {
          id: createPrefixedId("url", 8),
          url: clean,
          ...(extraCaptionInput.trim()
            ? { caption: extraCaptionInput.trim().slice(0, 120) }
            : {}),
          kind: "media" as const,
        },
      ].slice(0, 12),
    );
    setExtraUrlInput("");
    setExtraCaptionInput("");
  }

  async function handleToggleShare(target: "private" | "shared") {
    if (!imported) return;
    setShareMessage("");
    const canonicalId =
      editingProject?.id ??
      `connected:${imported.origin}:${imported.repo.toLowerCase()}`;

    if (target === "private") {
      if (sharedCardId) {
        setShareBusy(true);
        try {
          const resp = await fetch(
            `/api/shared-projects?id=${encodeURIComponent(sharedCardId)}`,
            { method: "DELETE" },
          );
          if (!resp.ok && resp.status !== 404) {
            const d = (await resp.json().catch(() => ({}))) as { error?: string };
            throw new Error(d.error || "Could not remove shared card.");
          }
          setSharedCardId(undefined);
          setOpensortsSharing("private");
          setShareMessage("Card unshared. Your project is private to you.");
        } catch (err) {
          setShareMessage(
            err instanceof Error ? err.message : "Could not unshare right now.",
          );
        } finally {
          setShareBusy(false);
        }
      } else {
        setOpensortsSharing("private");
      }
      return;
    }

    // Explicit public sharing requires a verified publicly accessible repo
    if (imported.forgeVisibility === "private") {
      setShareMessage(
        "Private repositories cannot be published as public OpenSorts cards. Only a verified publicly accessible repository can be published.",
      );
      return;
    }
    if (headerLocalBlobId && !headerUrl.trim()) {
      setShareMessage(
        "Browser-local uploaded images stay private and cannot be publicly shared. Pick or enter an HTTPS image URL, or clear the local cover before sharing.",
      );
      return;
    }
    setShareBusy(true);
    try {
      const resp = await fetch("/api/shared-projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: canonicalId,
          name: name.trim() || imported.name,
          description: description.trim() || imported.description,
          category,
          origin: imported.origin,
          repo: imported.repo,
          forgeVisibility: imported.forgeVisibility,
          includeSourceLink:
            imported.forgeVisibility === "public" || includeSourceLinkWhenShared,
          homepage: imported.homepage,
          coverUrl: headerUrl.trim() || undefined,
          coverCredit: headerUrl.trim()
            ? `Owner-provided cover · ${imported.repo}`
            : undefined,
          additionalImageUrls: additionalImages
            .map((img) => img.url)
            .filter((u): u is string => Boolean(u)),
          license: imported.license,
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        card?: { id: string };
        error?: string;
      };
      if (!resp.ok || !data.card) {
        throw new Error(
          data.error ||
            "Explicit public sharing requires signing in on a deployment with the shared database enabled.",
        );
      }
      setSharedCardId(data.card.id);
      setOpensortsSharing("shared");
      setShareMessage(
        "Shared public OpenSorts card published. Your repository visibility on GitHub/GitLab was not changed.",
      );
    } catch (err) {
      setOpensortsSharing("private");
      setShareMessage(
        err instanceof Error
          ? err.message
          : "Could not publish shared card right now.",
      );
    } finally {
      setShareBusy(false);
    }
  }

  function handleSaveProject() {
    if (!imported) return;
    const id =
      editingProject?.id ??
      `connected:${imported.origin}:${imported.repo.toLowerCase()}`;
    const cleanName = name.trim().slice(0, 100) || imported.name;
    const cleanDesc = description.trim().slice(0, 1400) || imported.description;
    const cleanHeaderUrl = headerUrl.trim();
    const project: ConnectedProject = {
      id,
      name: cleanName,
      title: cleanName,
      description: cleanDesc,
      customDescription: cleanDesc,
      category,
      categoryIds: [
        taxonomy.find((c) => c.name === category)?.id ?? taxonomy[0].id,
      ],
      art: "notes",
      repo: imported.repo,
      source: imported.source,
      origin: imported.origin,
      ...(imported.homepage ? { homepage: imported.homepage } : {}),
      keywords: [cleanName.toLowerCase(), imported.origin],
      possibilities: [
        `Connected owner repository (${imported.forgeVisibility} on ${imported.origin === "gitlab" ? "GitLab" : "GitHub"}).`,
      ],
      requirements:
        imported.forgeVisibility === "private"
          ? "Private upstream repository. OpenSorts stores only the metadata you edited here; no private source files or credentials are stored."
          : "Connected repository. Review upstream license and setup files at source.",
      license: licensingCheck?.evidence?.license ?? imported.license,
      ...(licensingCheck?.evidence ? { evidence: licensingCheck.evidence } : {}),
      ...(licensingCheck?.archived ? { archived: true } : {}),
      ...(licensingCheck?.fork ? { fork: true } : {}),
      ...(licensingCheck?.requestedRepo
        ? { requestedRepo: licensingCheck.requestedRepo }
        : {}),
      defaultBranch: imported.defaultBranch,
      connected: true,
      forgeVisibility: imported.forgeVisibility,
      opensortsSharing,
      ...(sharedCardId ? { sharedCardId } : {}),
      ...(cleanHeaderUrl
        ? {
            thumbnail: {
              url: cleanHeaderUrl,
              creditUrl: imported.source,
              creditLabel: `Project cover · ${imported.repo}`,
              kind: "header",
            },
          }
        : {}),
      ...(headerLocalBlobId ? { headerLocalBlobId } : {}),
      ...(additionalImages.length ? { additionalImages } : {}),
      upstreamSnapshot: {
        repo: imported.repo,
        source: imported.source,
        description: imported.description,
        importedAt:
          editingProject?.upstreamSnapshot.importedAt ??
          new Date().toISOString(),
      },
    };
    onSave(project, {
      boardPlacement,
      addToLibrary,
      folderId: folderId || null,
      licensingCheck,
    });
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className="info-dialog connect-dialog"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      aria-labelledby="connect-project-title"
      data-testid="connect-project-dialog"
    >
      <button
        type="button"
        className="dialog-close"
        aria-label="Close connect project dialog"
        onClick={onClose}
      >
        <X size={20} aria-hidden="true" />
      </button>

      <span className="eyebrow">
        Connect Repository
      </span>
      <div className="heading-with-info">
        <h2 id="connect-project-title">
          {editingProject
            ? `Edit ${editingProject.name}`
            : "Connect Repository"}
        </h2>
        <InfoPopover
          label="About connecting a repository"
          content={CONNECT_REPO_INTRO_COPY}
          align="left"
          testId="connect-repo-info"
        />
      </div>
      {onDismissTip && (
        <ContextualTip
          id="connect-repo"
          dismissed={introTipDismissed}
          onDismiss={onDismissTip}
        />
      )}

      {!editingProject && (
        <form className="connect-import-form" onSubmit={handleImport}>
          <div className="connect-url-row">
            <select
              aria-label="Repository host"
              value={forge}
              onChange={(e) => setForge(e.target.value as "github" | "gitlab")}
            >
              <option value="github">GitHub</option>
              <option value="gitlab">GitLab</option>
            </select>
            <input
              type="text"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/you/your-project or owner/repo"
              aria-label="Repository URL or owner/repo"
              required
            />
            <button
              type="submit"
              className="primary-button compact-btn"
              disabled={importing || !repoUrl.trim()}
            >
              <GitBranch size={15} aria-hidden="true" />
              {importing ? "Importing…" : "Fetch repo"}
            </button>
          </div>

          <label className="check-label">
            <input
              type="checkbox"
              checked={privateMode}
              onChange={(e) => setPrivateMode(e.target.checked)}
            />
            <span>
              This is a <strong>private repository</strong> (authorized
              read-only metadata import)
            </span>
          </label>

          {privateMode && (
            <div className="private-auth-box">
              <div className="private-auth-head">
                <Lock size={15} aria-hidden="true" />
                <strong>Read-only private repo authorization</strong>
              </div>
              <p>
                Use a fine-grained read-only token scoped only to{" "}
                <strong>Metadata: Read-only</strong> on this repository. The
                token is used once to read repo metadata and is{" "}
                <strong>immediately discarded</strong>—never saved in browser
                storage, cloud sync, or exports.
              </p>
              <input
                type="password"
                autoComplete="off"
                value={privateToken}
                onChange={(e) => setPrivateToken(e.target.value)}
                placeholder={
                  forge === "github"
                    ? "GitHub fine-grained read-only token (ephemeral, never stored)"
                    : "GitLab read_api token (ephemeral, never stored)"
                }
                aria-label="Read-only repository token"
              />
              {status && status.blockers.length > 0 && (
                <small className="auth-blocker-note">
                  {forge === "github"
                    ? status.blockers[0]
                    : (status.blockers[1] ?? status.blockers[0])}
                </small>
              )}
            </div>
          )}
        </form>
      )}

      {importError && (
        <p className="inspection-error" role="alert">
          {importError}
        </p>
      )}

      {imported && (
        <div className="connect-editor">
          {/* Visibility Separation Banner */}
          <div className="visibility-grid">
            <div className="visibility-card">
              <span>Upstream forge visibility (read-only)</span>
              <strong
                className={
                  imported.forgeVisibility === "private"
                    ? "vis-private"
                    : "vis-public"
                }
              >
                {imported.forgeVisibility === "private" ? (
                  <Lock size={14} aria-hidden="true" />
                ) : (
                  <Globe size={14} aria-hidden="true" />
                )}
                {imported.forgeVisibility === "private"
                  ? `Private on ${imported.origin === "gitlab" ? "GitLab" : "GitHub"}`
                  : `Public on ${imported.origin === "gitlab" ? "GitLab" : "GitHub"}`}
              </strong>
              <small>
                Controlled on {imported.origin === "gitlab" ? "GitLab" : "GitHub"}
                . OpenSorts never alters your forge visibility.
              </small>
            </div>

            <div className="visibility-card">
              <span>OpenSorts sharing (separate from forge)</span>
              <div className="sharing-toggle-row">
                <button
                  type="button"
                  className={
                    opensortsSharing === "private"
                      ? "primary-button compact-btn"
                      : "outline-button compact-btn"
                  }
                  disabled={shareBusy}
                  onClick={() => void handleToggleShare("private")}
                >
                  <Lock size={13} aria-hidden="true" />
                  Private to me
                </button>
                <button
                  type="button"
                  className={
                    opensortsSharing === "shared"
                      ? "primary-button compact-btn"
                      : "outline-button compact-btn"
                  }
                  disabled={shareBusy}
                  onClick={() => void handleToggleShare("shared")}
                >
                  <Globe size={13} aria-hidden="true" />
                  {shareBusy ? "Updating…" : "Share public card"}
                </button>
              </div>
              {imported.forgeVisibility === "private" && (
                <label className="check-label compact-check">
                  <input
                    type="checkbox"
                    checked={includeSourceLinkWhenShared}
                    onChange={(e) =>
                      setIncludeSourceLinkWhenShared(e.target.checked)
                    }
                  />
                  <span>Include private repo URL if publicly shared</span>
                </label>
              )}
              <small>
                Public sharing exposes only your edited title, description,
                approved HTTPS images, and category—never private files, tokens,
                local uploads, or board notes.
              </small>
              {shareMessage && (
                <p className="share-status-note" role="status">
                  {shareMessage}
                </p>
              )}
            </div>
          </div>

          {imported.note && (
            <div className="detail-warning">
              <ShieldAlert size={18} aria-hidden="true" />
              <p>{imported.note}</p>
            </div>
          )}

          {/* Editable Title, Category & Description */}
          <div className="connect-fields">
            <label>
              Display name
              <input
                type="text"
                value={name}
                maxLength={100}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label>
              Category
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {taxonomy.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="full-span">
              Description (editable — original upstream metadata kept in provenance)
              <textarea
                rows={3}
                maxLength={1400}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
          </div>

          {/* Header Image Replacement & Candidate Picker */}
          <div className="connect-media-section">
            <h3>Header / cover image</h3>
            <div className="header-preview-row">
              <div className="header-preview-box">
                {headerLocalBlobId ? (
                  <LocalImage blobId={headerLocalBlobId} alt={`${name} cover`} />
                ) : headerUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={headerUrl} alt={`${name} cover`} />
                ) : (
                  <span>No cover image selected</span>
                )}
              </div>
              <div className="header-preview-controls">
                <input
                  type="url"
                  value={headerUrl}
                  onChange={(e) => {
                    setHeaderUrl(e.target.value);
                    if (e.target.value.trim()) setHeaderLocalBlobId(undefined);
                  }}
                  placeholder="https://… (public HTTPS cover URL)"
                  aria-label="Header image URL"
                />
                <div className="header-upload-row">
                  <label className="outline-button compact-btn upload-label">
                    <Upload size={14} aria-hidden="true" />
                    Replace with local image
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      hidden
                      onChange={(e) =>
                        void handleHeaderUpload(e.target.files?.[0])
                      }
                    />
                  </label>
                  {(headerUrl || headerLocalBlobId) && (
                    <button
                      type="button"
                      className="ghost-button compact-btn"
                      onClick={() => {
                        setHeaderUrl("");
                        setHeaderLocalBlobId(undefined);
                      }}
                    >
                      Clear cover
                    </button>
                  )}
                </div>
                {headerLocalBlobId && (
                  <small>
                    Stored privately in this browser only (IndexedDB) — not
                    synced to cloud or shared publicly.
                  </small>
                )}
              </div>
            </div>

            {imported.candidateImages.length > 0 && (
              <div className="candidate-image-strip">
                <span>Detected repo images:</span>
                <div className="candidate-thumbs">
                  {imported.candidateImages.map((cand) => (
                    <button
                      type="button"
                      key={cand.url}
                      className={`candidate-thumb-btn ${headerUrl === cand.url ? "is-chosen" : ""}`}
                      onClick={() => {
                        setHeaderUrl(cand.url);
                        setHeaderLocalBlobId(undefined);
                      }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={cand.url} alt={cand.creditLabel} />
                      {headerUrl === cand.url && (
                        <Check size={14} aria-hidden="true" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Additional Images */}
          <div className="connect-media-section">
            <h3>Additional images ({additionalImages.length})</h3>
            <div className="extra-image-add-row">
              <input
                type="url"
                value={extraUrlInput}
                onChange={(e) => setExtraUrlInput(e.target.value)}
                placeholder="Add HTTPS screenshot or diagram URL…"
                aria-label="Additional image URL"
              />
              <input
                type="text"
                value={extraCaptionInput}
                onChange={(e) => setExtraCaptionInput(e.target.value)}
                placeholder="Optional caption…"
                aria-label="Additional image caption"
              />
              <button
                type="button"
                className="outline-button compact-btn"
                onClick={addExtraUrl}
                disabled={!extraUrlInput.trim()}
              >
                <Plus size={14} aria-hidden="true" />
                Add URL
              </button>
              <label className="outline-button compact-btn upload-label">
                <ImagePlus size={14} aria-hidden="true" />
                Upload image
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  hidden
                  onChange={(e) => void handleExtraUpload(e.target.files?.[0])}
                />
              </label>
            </div>

            {additionalImages.length > 0 && (
              <div className="additional-images-grid">
                {additionalImages.map((img) => (
                  <div key={img.id} className="additional-image-item">
                    {img.localBlobId ? (
                      <LocalImage
                        blobId={img.localBlobId}
                        alt={img.caption || "Additional project image"}
                      />
                    ) : img.url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={img.url}
                        alt={img.caption || "Additional project image"}
                      />
                    ) : null}
                    <div className="additional-image-meta">
                      <small>
                        {img.caption ||
                          (img.localBlobId ? "Browser-local image" : "HTTPS image")}
                      </small>
                      <button
                        type="button"
                        className="icon-button tiny-icon"
                        aria-label="Remove additional image"
                        onClick={() =>
                          setAdditionalImages((prev) =>
                            prev.filter((item) => item.id !== img.id),
                          )
                        }
                      >
                        <Trash2 size={13} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Filing Options */}
          <div className="connect-filing">
            <label className="folder-select-inline">
              Board placement:
              <select
                aria-label="Board placement"
                data-testid="connect-board-placement"
                value={boardPlacement}
                onChange={(e) =>
                  setBoardPlacement(
                    e.target.value as "new-board" | "active-board" | "none",
                  )
                }
              >
                <option value="new-board">
                  Create a new Source Board for this project
                </option>
                <option value="active-board">Add to current Active Board</option>
                <option value="none">Don’t attach to a board yet</option>
              </select>
            </label>
            <label className="check-label">
              <input
                type="checkbox"
                checked={addToLibrary}
                onChange={(e) => setAddToLibrary(e.target.checked)}
              />
              <span>File in Saved Library</span>
            </label>
            {addToLibrary && folders.length > 0 && (
              <label className="folder-select-inline">
                Folder:
                <select
                  value={folderId}
                  onChange={(e) => setFolderId(e.target.value)}
                >
                  <option value="">Saved Library root (no folder)</option>
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <div className="detail-actions">
            <button
              type="button"
              className="primary-button"
              data-testid="save-connected-project-btn"
              onClick={handleSaveProject}
            >
              {editingProject ? "Save project changes" : "Add connected project"}
            </button>
            <a
              className="outline-button"
              href={imported.source}
              target="_blank"
              rel="noopener noreferrer"
            >
              Visit repository
              <ExternalLink size={14} aria-hidden="true" />
            </a>
            {editingProject && onDeleteConnected && (
              <button
                type="button"
                className="ghost-button danger-text"
                onClick={() => {
                  onDeleteConnected(editingProject);
                  onClose();
                }}
              >
                <Trash2 size={15} aria-hidden="true" />
                Remove connected project
              </button>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
