"use client";
import { formatPinnedLicenseEvidence } from "@/lib/workspace-handoff";
import { useState, type FormEvent } from "react";
import { Download, ExternalLink, Plus } from "lucide-react";
import type { Project } from "@/lib/catalog";
import type { ShortlistVerifyResult } from "@/lib/shortlist-brief";

type ShortlistBriefPanelProps = {
  onAddVerified?: (projects: Project[]) => void;
};

export function ShortlistBriefPanel({ onAddVerified }: ShortlistBriefPanelProps) {
  const [goal, setGoal] = useState("");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ShortlistVerifyResult | null>(null);
  const [status, setStatus] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!input.trim() || loading) return;
    setLoading(true);
    setError("");
    setStatus("");
    try {
      const response = await fetch("/api/inspect/shortlist", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ input, goal }),
      });
      const data = (await response.json()) as ShortlistVerifyResult & {
        error?: string;
      };
      if (!response.ok) {
        setError(data.error || "Shortlist verification couldn’t be completed.");
        return;
      }
      setResult(data);
      setStatus(
        `Checked ${data.summary.total} entries: ${data.summary.verified} verified, ${data.summary.failed} failed or unverified.`,
      );
    } catch {
      setError("Couldn’t reach the shortlist verifier. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function downloadBrief() {
    if (!result) return;
    const url = URL.createObjectURL(
      new Blob([result.markdown], { type: "text/markdown;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "opensorts-verified-shortlist-brief.md";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus("Downloaded verified Markdown shortlist brief.");
  }

  function addVerifiedToWorkspace() {
    if (!result || !onAddVerified) return;
    const verifiedProjects = result.rows
      .filter((row): row is Extract<typeof row, { status: "verified" }> => row.status === "verified")
      .map((row) => row.project);
    if (!verifiedProjects.length) return;
    onAddVerified(verifiedProjects);
    setStatus(
      `Added ${verifiedProjects.length} verified project${verifiedProjects.length === 1 ? "" : "s"} to your workspace.`,
    );
  }

  const verifiedCount = result?.summary.verified ?? 0;

  return (
    <details
      className="shortlist-panel"
      data-testid="shortlist-brief"
      onToggle={(event) => {
        if (event.currentTarget.open) {
          event.currentTarget.scrollIntoView({
            behavior: "smooth",
            block: "nearest",
          });
        }
      }}
    >
      <summary className="shortlist-summary">
        Check a GitHub URL shortlist &amp; export pinned evidence
      </summary>
      <div className="shortlist-body">
        <p className="shortlist-intro">
          Paste one public <code>https://github.com/owner/repo</code> URL (or{" "}
          <code>owner/repo</code>) per line. OpenSorts records commit-pinned license
          files and excerpts, canonical moves, archived/fork flags, and every failed row
          without silent drops. <strong>Evidence only:</strong> review full license texts,
          dependencies, and separate model/media rights manually. Unauthenticated GitHub
          quota supports roughly 15–20 public repositories per hour per IP.
        </p>
        <form className="shortlist-form" onSubmit={submit}>
          <label htmlFor="shortlist-goal">
            <span>Goal note (optional)</span>
            <input
              id="shortlist-goal"
              value={goal}
              onChange={(event) => setGoal(event.target.value)}
              placeholder="e.g. Compare browser Markdown parsers before starting"
              maxLength={600}
            />
          </label>
          <label htmlFor="shortlist-urls">
            <span>Public GitHub URLs (one per line, up to 20)</span>
            <textarea
              id="shortlist-urls"
              rows={5}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={"https://github.com/markedjs/marked\nhttps://github.com/ggerganov/ggml\nhttps://github.com/rust-lang/rust"}
              required
            />
          </label>
          <div className="shortlist-actions">
            <button
              id="shortlist-submit"
              type="submit"
              className="primary-button"
              disabled={loading || !input.trim()}
            >
              {loading ? "Verifying shortlist…" : "Verify shortlist"}
            </button>
            {result && (
              <button
                id="shortlist-download"
                type="button"
                className="outline-button"
                onClick={downloadBrief}
              >
                <Download size={15} aria-hidden="true" />
                Download verified Markdown brief
              </button>
            )}
            {result && verifiedCount > 0 && onAddVerified && (
              <button
                id="shortlist-add-workspace"
                type="button"
                className="outline-button"
                onClick={addVerifiedToWorkspace}
              >
                <Plus size={15} aria-hidden="true" />
                Add {verifiedCount} verified to workspace
              </button>
            )}
          </div>
        </form>

        {error && (
          <p className="shortlist-error" role="alert">
            {error}
          </p>
        )}
        {status && (
          <p className="shortlist-status" role="status">
            {status}
          </p>
        )}

        {result && (
          <div className="shortlist-results" data-testid="shortlist-results">
            <p className="shortlist-summary-line">
              <strong>{result.summary.verified} verified</strong> ·{" "}
              <strong>{result.summary.failed} failed</strong> ·{" "}
              {result.summary.total} total lines checked
            </p>
            <ul className="shortlist-row-list">
              {result.rows.map((row) => {
                const license = row.status === "verified" ? formatPinnedLicenseEvidence(row.project, row.project.source) : null;
                return (
                <li
                  key={`${row.line}:${row.input}`}
                  className={`shortlist-row shortlist-row-${row.status}`}
                >
                  <div className="shortlist-row-head">
                    <span>
                      <strong>Line {row.line}:</strong>{" "}
                      {row.status === "verified" ? (
                        <a
                          href={row.project.source}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {row.project.repo}
                          <ExternalLink size={12} aria-hidden="true" />
                        </a>
                      ) : (
                        <code>{row.input}</code>
                      )}
                    </span>
                    <span className="shortlist-row-badge">
                      {row.status === "verified"
                        ? "Verified"
                        : row.httpStatus
                          ? `HTTP ${row.httpStatus}`
                          : "Failed"}
                    </span>
                  </div>
                  {row.status === "verified" ? (
                    <p className="shortlist-row-detail">
                      Pinned <code>{row.project.evidence?.revision.slice(0, 10)}</code>
                      {" · "}
                      {license?.label}
                      {row.renamedFrom ? ` · Moved from ${row.renamedFrom}` : ""}
                      {row.project.archived ? " · Archived" : ""}
                      {row.project.fork ? " · Fork" : ""}
                    </p>
                  ) : (
                    <p className="shortlist-row-detail">
                      {row.reason}
                      {row.retryAt ? ` Retry after ${row.retryAt}.` : ""}
                    </p>
                  )}
                  {license?.licenseUrl && (
                    <p className="shortlist-row-detail">
                      <a href={license.licenseUrl} target="_blank" rel="noopener noreferrer">Pinned license file</a>
                      {license.licenseExcerpt ? `: ${license.licenseExcerpt}` : ""}
                    </p>
                  )}
                </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </details>
  );
}
