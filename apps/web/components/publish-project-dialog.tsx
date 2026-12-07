"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  CheckCircle2,
  ExternalLink,
  GitBranch,
  Globe,
  Lock,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";
import type { ConnectedProject, CreativeProject, LinkedOutcomeRepo } from "@/lib/workspace";
import { taxonomy } from "@/lib/taxonomy";
import type { ImportedRepoPreview } from "@/lib/connect-repo-server";
import {
  buildSubmissionAttribution,
  defaultProfileSettings,
  type UserProfileSettings,
} from "@/lib/profile-settings";

type PublishProjectDialogProps = {
  open: boolean;
  mode: "link-repo" | "publish";
  project: CreativeProject | null;
  connectedProject?: ConnectedProject | null;
  profile?: UserProfileSettings;
  onClose: () => void;
  onLinkedRepo: (projectId: string, repo: LinkedOutcomeRepo) => void;
  onPublishedChange: (
    projectId: string,
    published: { cardId: string; publishedAt: string } | null,
  ) => void;
};

function readManagedAccessToken(): string | null {
  try {
    const raw = localStorage.getItem("opensorts-managed-auth");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { access_token?: string };
    return typeof parsed?.access_token === "string" ? parsed.access_token : null;
  } catch {
    return null;
  }
}

export function PublishProjectDialog({
  open,
  mode,
  project,
  connectedProject,
  profile = defaultProfileSettings,
  onClose,
  onLinkedRepo,
  onPublishedChange,
}: PublishProjectDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [activeTab, setActiveTab] = useState<"link-repo" | "publish">(mode);

  // Link GitHub repo state
  const [repoInput, setRepoInput] = useState("");
  const [linking, setLinking] = useState(false);
  const [linkError, setLinkError] = useState("");
  const [linkSuccess, setLinkSuccess] = useState("");

  // Publish public card state
  const [pubName, setPubName] = useState("");
  const [pubDesc, setPubDesc] = useState("");
  const [pubCategory, setPubCategory] = useState(taxonomy[0].name);
  const [pubCoverUrl, setPubCoverUrl] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState("");
  const [publishNotice, setPublishNotice] = useState("");

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [open]);

  const projectId = project?.id ?? null;

  useEffect(() => {
    if (!open || !project) return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setActiveTab(mode);
      setLinkError("");
      setLinkSuccess("");
      setPublishError("");
      setPublishNotice("");
      setRepoInput(
        project.linkedOutcomeRepo?.source ??
          (connectedProject?.origin === "github" ? connectedProject.source : ""),
      );
      setPubName(project.title);
      const defaultDesc =
        project.linkedOutcomeRepo?.description ||
        connectedProject?.customDescription ||
        connectedProject?.description ||
        "";
      setPubDesc(defaultDesc);
      setPubCategory(connectedProject?.category ?? taxonomy[0].name);
      setPubCoverUrl(connectedProject?.thumbnail?.url ?? "");
    });
    return () => {
      active = false;
    };
    // Reset dialog form only when opening or switching target project/mode, not after in-place repo link updates
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode, projectId]);

  if (!project) return null;

  // Determine if this Creative Project has an associated, verified publicly accessible repository
  const publicRepoInfo: {
    origin: "github" | "gitlab";
    repo: string;
    source: string;
    homepage?: string;
    license?: string | null;
  } | null = (() => {
    if (
      project.linkedOutcomeRepo &&
      project.linkedOutcomeRepo.forgeVisibility === "public" &&
      project.linkedOutcomeRepo.verifiedPublic
    ) {
      return {
        origin: "github",
        repo: project.linkedOutcomeRepo.repo,
        source: project.linkedOutcomeRepo.source,
        homepage: project.linkedOutcomeRepo.homepage,
        license: project.linkedOutcomeRepo.license,
      };
    }
    if (connectedProject && connectedProject.forgeVisibility === "public") {
      return {
        origin: connectedProject.origin ?? "github",
        repo: connectedProject.repo,
        source: connectedProject.source,
        homepage: connectedProject.homepage,
        license: connectedProject.license,
      };
    }
    return null;
  })();

  async function handleVerifyAndLinkRepo(event: FormEvent) {
    event.preventDefault();
    if (!project || !repoInput.trim() || linking) return;
    setLinking(true);
    setLinkError("");
    setLinkSuccess("");
    try {
      const resp = await fetch("/api/connect-repo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          repoUrl: repoInput.trim(),
          forge: "github",
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        project?: ImportedRepoPreview;
        error?: string;
      };
      if (!resp.ok || !data.project) {
        throw new Error(
          data.error ||
            "Could not verify this GitHub repo. Make sure the link is a valid public GitHub repository.",
        );
      }
      if (data.project.origin !== "github") {
        throw new Error("Please enter a GitHub project link (https://github.com/owner/repo).");
      }
      const linked: LinkedOutcomeRepo = {
        origin: "github",
        repo: data.project.repo,
        source: data.project.source,
        name: data.project.name,
        ...(data.project.description ? { description: data.project.description } : {}),
        ...(data.project.homepage ? { homepage: data.project.homepage } : {}),
        forgeVisibility: data.project.forgeVisibility,
        license: data.project.license,
        verifiedPublic: data.project.forgeVisibility === "public",
        linkedAt: new Date().toISOString(),
      };
      onLinkedRepo(project.id, linked);
      if (!pubDesc.trim() && data.project.description) {
        setPubDesc(data.project.description);
      }
      if (!pubCoverUrl.trim() && data.project.candidateImages[0]?.url) {
        setPubCoverUrl(data.project.candidateImages[0].url);
      }
      setLinkSuccess(
        `Linked ${linked.repo} to “${project.title}” without creating a duplicate project. Your brainstorm notes, dates, goals, milestones, and sources were preserved.`,
      );
    } catch (err) {
      setLinkError(
        err instanceof Error ? err.message : "Could not link this repository right now.",
      );
    } finally {
      setLinking(false);
    }
  }

  async function handlePublish() {
    if (!project || !publicRepoInfo || publishing) return;
    const cleanName = pubName.trim();
    const cleanDesc = pubDesc.trim();
    if (!cleanName || !cleanDesc) {
      setPublishError("Add a public title and short description before publishing.");
      return;
    }
    setPublishing(true);
    setPublishError("");
    setPublishNotice("");
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      const token = readManagedAccessToken();
      if (token) headers.Authorization = `Bearer ${token}`;

      const attribution = buildSubmissionAttribution(profile, publicRepoInfo.repo);
      const cardId = project.publishedCardId || project.id;
      const resp = await fetch("/api/shared-projects", {
        method: "POST",
        headers,
        body: JSON.stringify({
          id: cardId,
          name: cleanName,
          description: cleanDesc,
          category: pubCategory,
          origin: publicRepoInfo.origin,
          repo: publicRepoInfo.repo,
          forgeVisibility: "public",
          homepage: publicRepoInfo.homepage,
          coverUrl: pubCoverUrl.trim() || undefined,
          coverCredit: pubCoverUrl.trim()
            ? `Creator-provided cover · ${publicRepoInfo.repo}`
            : undefined,
          license: publicRepoInfo.license ?? null,
          authorAttribution:
            attribution.profileVisibility === "public"
              ? {
                  profileVisibility: "public",
                  displayName: attribution.displayName,
                  ...(attribution.avatarUrl ? { avatarUrl: attribution.avatarUrl } : {}),
                  ...(attribution.bio ? { bio: attribution.bio } : {}),
                }
              : { profileVisibility: "private" },
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        card?: { id: string; sharedAt: string };
        error?: string;
      };
      if (!resp.ok || !data.card) {
        throw new Error(
          data.error ||
            "Publishing requires signing in on a deployment with the shared database enabled.",
        );
      }
      onPublishedChange(project.id, {
        cardId: data.card.id,
        publishedAt: data.card.sharedAt,
      });
      setPublishNotice(
        "Published your public OpenSorts project card. You can unpublish it anytime.",
      );
    } catch (err) {
      setPublishError(
        err instanceof Error ? err.message : "Could not publish this card right now.",
      );
    } finally {
      setPublishing(false);
    }
  }

  async function handleUnpublish() {
    if (!project?.publishedCardId || publishing) return;
    setPublishing(true);
    setPublishError("");
    setPublishNotice("");
    try {
      const headers: Record<string, string> = {};
      const token = readManagedAccessToken();
      if (token) headers.Authorization = `Bearer ${token}`;
      const resp = await fetch(
        `/api/shared-projects?id=${encodeURIComponent(project.publishedCardId)}`,
        { method: "DELETE", headers },
      );
      const data = (await resp.json().catch(() => ({}))) as { error?: string };
      if (!resp.ok && resp.status !== 404) {
        throw new Error(data.error || "Could not unpublish this card right now.");
      }
      onPublishedChange(project.id, null);
      setPublishNotice(
        "Unpublished your OpenSorts card. Your Creative Project and GitHub repository were not deleted or changed.",
      );
    } catch (err) {
      setPublishError(
        err instanceof Error ? err.message : "Could not unpublish right now.",
      );
    } finally {
      setPublishing(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="info-dialog publish-dialog"
      data-testid="publish-project-dialog"
      aria-labelledby="publish-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <button
        type="button"
        className="dialog-close"
        aria-label="Close project link and publishing dialog"
        onClick={onClose}
      >
        <X size={20} aria-hidden="true" />
      </button>

      <span className="eyebrow">
        Project journey &amp; publishing
      </span>
      <h2 id="publish-dialog-title">{project.title}</h2>

      <div className="publish-tabs" role="tablist" aria-label="Project repo and publishing">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "link-repo"}
          className={activeTab === "link-repo" ? "primary-button compact-btn" : "outline-button compact-btn"}
          onClick={() => setActiveTab("link-repo")}
        >
          <GitBranch size={14} aria-hidden="true" />
          Link your GitHub repo
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "publish"}
          className={activeTab === "publish" ? "primary-button compact-btn" : "outline-button compact-btn"}
          onClick={() => setActiveTab("publish")}
        >
          <Globe size={14} aria-hidden="true" />
          {project.publishedCardId ? "Manage published card" : "Publish public card"}
        </button>
      </div>

      {activeTab === "link-repo" ? (
        <div className="publish-tab-body" data-testid="link-repo-panel">
          <p className="publish-lead">
            Once you create a GitHub repo (your project’s online folder of files)
            for this idea, paste its link below. OpenSorts links it to this same
            Creative Project without making a duplicate and keeps all your notes,
            dates, goals, milestones, and sources.
          </p>

          <form className="connect-import-form" onSubmit={handleVerifyAndLinkRepo}>
            <div className="connect-url-row">
              <input
                type="text"
                value={repoInput}
                onChange={(e) => setRepoInput(e.target.value)}
                placeholder="https://github.com/you/your-project or owner/repo"
                aria-label="Your GitHub repository link"
                data-testid="outcome-repo-input"
                required
              />
              <button
                type="submit"
                className="primary-button compact-btn"
                data-testid="verify-link-repo-btn"
                disabled={linking || !repoInput.trim()}
              >
                <GitBranch size={15} aria-hidden="true" />
                {linking ? "Verifying…" : "Verify & link repo"}
              </button>
            </div>
          </form>

          {linkError && (
            <p className="inspection-error" role="alert">
              {linkError}
            </p>
          )}
          {linkSuccess && (
            <div className="publish-success-box" role="status" data-testid="link-repo-success">
              <CheckCircle2 size={16} aria-hidden="true" />
              <p>{linkSuccess}</p>
            </div>
          )}

          {project.linkedOutcomeRepo && (
            <div className="linked-repo-summary">
              <strong>Currently linked GitHub repo</strong>
              <a
                href={project.linkedOutcomeRepo.source}
                target="_blank"
                rel="noopener noreferrer"
              >
                {project.linkedOutcomeRepo.repo}
                <ExternalLink size={13} aria-hidden="true" />
              </a>
              <small>
                Linked on {new Date(project.linkedOutcomeRepo.linkedAt).toLocaleDateString()} ·{" "}
                {project.linkedOutcomeRepo.verifiedPublic
                  ? "Verified public on GitHub"
                  : "Private repository"}
              </small>
            </div>
          )}
        </div>
      ) : (
        <div className="publish-tab-body" data-testid="publish-card-panel">
          {!publicRepoInfo ? (
            <div className="detail-warning" data-testid="publish-blocked-notice">
              <ShieldAlert size={18} aria-hidden="true" />
              <div>
                <strong>A verified public repository is required before publishing.</strong>
                <p>
                  Link your public GitHub repo first so people visiting your
                  OpenSorts card can open the real project link. Private repos
                  cannot be published as public cards.
                </p>
                <button
                  type="button"
                  className="outline-button compact-btn"
                  onClick={() => setActiveTab("link-repo")}
                >
                  <GitBranch size={14} aria-hidden="true" />
                  Link your GitHub repo
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="publish-lead">
                Publishing shares a public card on OpenSorts so other people can
                find your project, upvote it (once per signed-in account), and
                leave reviews. Publishing never changes your repository’s
                visibility on GitHub or GitLab.
              </p>

              <div className="connect-fields">
                <label>
                  Public title
                  <input
                    type="text"
                    value={pubName}
                    maxLength={100}
                    onChange={(e) => setPubName(e.target.value)}
                  />
                </label>
                <label>
                  Category
                  <select
                    value={pubCategory}
                    onChange={(e) => setPubCategory(e.target.value)}
                  >
                    {taxonomy.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="full-span">
                  Public description
                  <textarea
                    rows={3}
                    maxLength={1200}
                    value={pubDesc}
                    onChange={(e) => setPubDesc(e.target.value)}
                    placeholder="Explain what your project helps people do in plain language…"
                  />
                </label>
                <label className="full-span">
                  Public cover image URL (optional HTTPS link)
                  <input
                    type="url"
                    value={pubCoverUrl}
                    onChange={(e) => setPubCoverUrl(e.target.value)}
                    placeholder="https://… (local browser uploads stay private and cannot be published)"
                  />
                </label>
              </div>

              {/* Explicit Preview of Public vs Private Fields */}
              <div className="publish-preview-grid" data-testid="publish-fields-preview">
                <div className="publish-preview-card is-public">
                  <span className="preview-kicker">
                    <Globe size={13} aria-hidden="true" />
                    Public fields preview (visible to everyone)
                  </span>
                  <ul>
                    <li>
                      <strong>Title:</strong> {pubName.trim() || "(required)"}
                    </li>
                    <li>
                      <strong>Description:</strong>{" "}
                      {pubDesc.trim() || "(required)"}
                    </li>
                    <li>
                      <strong>Category:</strong> {pubCategory}
                    </li>
                    <li>
                      <strong>Project link:</strong> {publicRepoInfo.source}
                    </li>
                    <li>
                      <strong>License metadata:</strong>{" "}
                      {publicRepoInfo.license || "Not declared"}
                    </li>
                    <li>
                      <strong>Cover image:</strong>{" "}
                      {pubCoverUrl.trim() ? "Included (public HTTPS URL)" : "None"}
                    </li>
                    <li data-testid="publish-attribution-preview">
                      <strong>Attribution:</strong>{" "}
                      {buildSubmissionAttribution(profile, publicRepoInfo.repo).label}
                    </li>
                  </ul>
                </div>

                <div className="publish-preview-card is-private">
                  <span className="preview-kicker">
                    <Lock size={13} aria-hidden="true" />
                    Always kept private (never published)
                  </span>
                  <ul>
                    <li>Brainstorm notes &amp; timestamps</li>
                    <li>Guidelines, goals, milestones &amp; requested research</li>
                    <li>Private source boards &amp; private licensing reports</li>
                    <li>Browser-local image uploads &amp; credentials/tokens</li>
                  </ul>
                </div>
              </div>

              {publishError && (
                <p className="inspection-error" role="alert">
                  {publishError}
                </p>
              )}
              {publishNotice && (
                <div className="publish-success-box" role="status">
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <p>{publishNotice}</p>
                </div>
              )}

              <div className="detail-actions">
                <button
                  type="button"
                  className="primary-button"
                  data-testid="confirm-publish-card-btn"
                  disabled={publishing || !pubName.trim() || !pubDesc.trim()}
                  onClick={() => void handlePublish()}
                >
                  <Globe size={15} aria-hidden="true" />
                  {publishing
                    ? "Saving…"
                    : project.publishedCardId
                      ? "Update published card"
                      : "Publish public card"}
                </button>
                {project.publishedCardId && (
                  <button
                    type="button"
                    className="outline-button danger-text"
                    data-testid="unpublish-card-btn"
                    disabled={publishing}
                    onClick={() => void handleUnpublish()}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    Unpublish card
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </dialog>
  );
}
