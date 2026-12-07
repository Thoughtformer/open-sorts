"use client";

import { useEffect, useRef } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Lock,
  RefreshCw,
  Scale,
  ShieldAlert,
  X,
} from "lucide-react";
import type { Project } from "@/lib/catalog";
import {
  buildLicenseReportEntry,
  type BoardLicensingReport,
  type LicenseReportEntry,
} from "@/lib/licensing-report";
import {
  LICENSING_DETAILS_INTRO_COPY,
  type ContextualTipId,
} from "@/lib/contextual-tips";
import { ContextualTip } from "./contextual-tip";
import { InfoPopover } from "./info-popover";

type LicensingDetailsDialogProps = {
  open: boolean;
  boardTitle?: string;
  selectedProjects: Project[];
  report?: BoardLicensingReport;
  onClose: () => void;
  onRetryProject: (project: Project) => void;
  advancedShortlistSlot?: React.ReactNode;
  introTipDismissed?: boolean;
  onDismissTip?: (id: ContextualTipId) => void;
};

function statusLabel(entry: LicenseReportEntry) {
  switch (entry.status) {
    case "checking":
      return "Checking in background…";
    case "verified":
      return entry.privateScoped ? "Private metadata" : "Pinned & checked";
    case "auth-required":
      return "Sign-in required to pin";
    case "rate-limited":
      return "Quota paused · retry later";
    case "unsupported-host":
      return "GitHub-only pinning";
    case "failed":
      return "Check failed";
    case "unknown":
    default:
      return "Unknown / review needed";
  }
}

export function LicensingDetailsDialog({
  open,
  boardTitle,
  selectedProjects,
  report,
  onClose,
  onRetryProject,
  advancedShortlistSlot,
  introTipDismissed = true,
  onDismissTip,
}: LicensingDetailsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [open]);

  const entryById = new Map(
    (report?.entries ?? []).map((entry) => [entry.projectId, entry]),
  );

  // Merge recorded report entries with any selected sources not yet in report
  const mergedEntries: { entry: LicenseReportEntry; project?: Project }[] = [
    ...(report?.entries ?? []).map((entry) => ({
      entry,
      project: selectedProjects.find((p) => p.id === entry.projectId),
    })),
    ...selectedProjects
      .filter((p) => !entryById.has(p.id))
      .map((p) => ({
        entry: buildLicenseReportEntry(p, {
          status: p.evidence?.revision ? "verified" : "unknown",
        }),
        project: p,
      })),
  ];

  return (
    <dialog
      ref={dialogRef}
      className="info-dialog licensing-dialog"
      data-testid="licensing-details-dialog"
      aria-labelledby="licensing-dialog-title"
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
        aria-label="Close licensing details"
        onClick={onClose}
      >
        <X size={20} aria-hidden="true" />
      </button>

      <div className="heading-with-info licensing-dialog-head">
        <h2 id="licensing-dialog-title" className="dialog-green-heading">
          {boardTitle?.trim()
            ? `Licensing — ${boardTitle.trim()}`
            : "Board licensing"}
        </h2>
        <InfoPopover
          label="About licensing evidence"
          content={LICENSING_DETAILS_INTRO_COPY}
          align="left"
          className="is-green"
          testId="licensing-details-info"
        />
      </div>
      {onDismissTip && (
        <ContextualTip
          id="licensing-details"
          dismissed={introTipDismissed}
          onDismiss={onDismissTip}
        />
      )}

      {mergedEntries.length === 0 ? (
        <div className="licensing-empty">
          <Scale size={20} aria-hidden="true" />
          <p>
            No sources are attached to this board yet. Start a board from
            Explore or Connect an existing project to run an automatic licensing
            check.
          </p>
        </div>
      ) : (
        <div className="licensing-entries-list">
          {mergedEntries.map(({ entry, project }) => {
            const canRetry =
              Boolean(project) &&
              !entry.privateScoped &&
              entry.origin === "github" &&
              entry.status !== "checking";
            return (
              <article
                key={entry.projectId}
                className={`licensing-entry is-${entry.status}`}
                data-testid="licensing-report-entry"
                data-status={entry.status}
                data-private-scoped={entry.privateScoped ? "true" : "false"}
              >
                <div className="licensing-entry-head">
                  <div>
                    <h3>{entry.projectName}</h3>
                    <a
                      href={entry.source}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="licensing-source-link"
                    >
                      {entry.source.replace(/^https?:\/\//, "")}
                      <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  </div>
                  <div className="licensing-badges">
                    {entry.privateScoped && (
                      <span className="stamp-pill stamp-pill-private">
                        <Lock size={12} aria-hidden="true" />
                        Private · Account-scoped
                      </span>
                    )}
                    <span className={`stamp-pill licensing-status-pill is-${entry.status}`}>
                      {entry.status === "verified" ? (
                        <CheckCircle2 size={12} aria-hidden="true" />
                      ) : entry.status === "checking" || entry.status === "rate-limited" ? (
                        <Clock size={12} aria-hidden="true" />
                      ) : (
                        <AlertTriangle size={12} aria-hidden="true" />
                      )}
                      {statusLabel(entry)}
                    </span>
                    {canRetry && project && (
                      <button
                        type="button"
                        className="outline-button compact-btn"
                        data-testid="retry-licensing-btn"
                        onClick={() => onRetryProject(project)}
                      >
                        <RefreshCw size={13} aria-hidden="true" />
                        Retry check
                      </button>
                    )}
                  </div>
                </div>

                <p className="licensing-summary-text">{entry.plainEnglishSummary}</p>

                {(entry.error || entry.retryAt) && (
                  <div className="licensing-error-box" role="status">
                    <ShieldAlert size={15} aria-hidden="true" />
                    <div>
                      {entry.error && <p>{entry.error}</p>}
                      {entry.retryAt && (
                        <small>
                          Retry available after{" "}
                          {new Date(entry.retryAt).toLocaleTimeString()}.
                        </small>
                      )}
                    </div>
                  </div>
                )}

                <div className="licensing-scope-grid">
                  <div>
                    <strong>Code</strong>
                    <p>{entry.scopeBreakdown.code}</p>
                  </div>
                  <div>
                    <strong>Assets &amp; media</strong>
                    <p>{entry.scopeBreakdown.assets}</p>
                  </div>
                  <div>
                    <strong>Dependencies</strong>
                    <p>{entry.scopeBreakdown.dependencies}</p>
                  </div>
                  <div>
                    <strong>Models &amp; datasets</strong>
                    <p>{entry.scopeBreakdown.models}</p>
                  </div>
                </div>

                <div className="licensing-evidence-meta">
                  {entry.revision && (
                    <span>
                      Commit: <code>{entry.revision.slice(0, 12)}</code>
                    </span>
                  )}
                  {entry.licenseUrl && (
                    <a
                      href={entry.licenseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Pinned license file <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  )}
                  {entry.additionalLicenseUrls?.map((url, idx) => (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Additional license #{idx + 2}{" "}
                      <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  ))}
                  {entry.requestedRepo &&
                    entry.requestedRepo.toLowerCase() !== entry.repo.toLowerCase() && (
                      <span className="stamp-pill stamp-pill-warn">
                        Redirected from {entry.requestedRepo}
                      </span>
                    )}
                  {entry.archived && (
                    <span className="stamp-pill stamp-pill-warn">Archived</span>
                  )}
                  {entry.fork && (
                    <span className="stamp-pill stamp-pill-warn">Fork</span>
                  )}
                  {entry.checkedAt && (
                    <span>
                      Checked: {new Date(entry.checkedAt).toLocaleString()}
                    </span>
                  )}
                </div>

                {entry.licenseExcerpt && !entry.privateScoped && (
                  <details className="licensing-excerpt-details">
                    <summary>Pinned license excerpt</summary>
                    <pre>{entry.licenseExcerpt}</pre>
                  </details>
                )}
              </article>
            );
          })}
        </div>
      )}

      {advancedShortlistSlot && (
        <div className="licensing-advanced-slot">
          <span className="licensing-advanced-label">
            Advanced manual tool (demoted from main Source Board flow)
          </span>
          {advancedShortlistSlot}
        </div>
      )}
    </dialog>
  );
}
