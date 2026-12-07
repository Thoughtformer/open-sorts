"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, Link2, Plus, Search, X } from "lucide-react";
import type { Project } from "@/lib/catalog";
import {
  externalDiscoveryDirectories,
  extractCanonicalRepoLeads,
  fetchUserSuppliedAwesomeList,
  leadToInspectableProject,
  type AwesomeListFetchResult,
  type ExtractedRepoLead,
} from "@/lib/community-leads";

export function CommunityLeadsDialog({
  open,
  onClose,
  onAddLeadToBoard,
  onInspectLead,
}: {
  open: boolean;
  onClose: () => void;
  onAddLeadToBoard: (project: Project) => void;
  onInspectLead: (project: Project) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [awesomeInput, setAwesomeInput] = useState("");
  const [pasteInput, setPasteInput] = useState("");
  const [loadingList, setLoadingList] = useState(false);
  const [awesomeResult, setAwesomeResult] = useState<AwesomeListFetchResult | null>(null);
  const [pastedLeads, setPastedLeads] = useState<{
    leads: ExtractedRepoLead[];
    dedupedCount: number;
    suppressedCount: number;
  } | null>(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [open]);

  async function handleLoadAwesomeList(event: React.FormEvent) {
    event.preventDefault();
    if (!awesomeInput.trim() || loadingList) return;
    setLoadingList(true);
    setAwesomeResult(null);
    try {
      const res = await fetchUserSuppliedAwesomeList(awesomeInput.trim());
      setAwesomeResult(res);
    } finally {
      setLoadingList(false);
    }
  }

  function handleExtractPasted(event: React.FormEvent) {
    event.preventDefault();
    if (!pasteInput.trim()) return;
    const extracted = extractCanonicalRepoLeads(pasteInput, { maxLeads: 40 });
    setPastedLeads({
      leads: extracted.leads,
      dedupedCount: extracted.dedupedCount,
      suppressedCount: extracted.suppressedCount,
    });
  }

  const redditDirs = externalDiscoveryDirectories.filter(
    (d) => d.category === "reddit-megathreads",
  );
  const awesomeDirs = externalDiscoveryDirectories.filter(
    (d) => d.category === "awesome-lists",
  );
  const otherDirs = externalDiscoveryDirectories.filter(
    (d) =>
      d.category !== "reddit-megathreads" && d.category !== "awesome-lists",
  );

  return (
    <dialog
      ref={dialogRef}
      className="info-dialog community-leads-dialog"
      data-testid="community-leads-dialog"
      aria-labelledby="community-leads-title"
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
        aria-label="Close community lists dialog"
        onClick={onClose}
      >
        <X size={20} aria-hidden="true" />
      </button>

      <span className="eyebrow">
        Link-out &amp; user-supplied URLs · Zero scraping
      </span>
      <h2 id="community-leads-title">Community lists, Awesome lists &amp; megathreads</h2>
      <p className="community-leads-lead">
        OpenSorts never scrapes Reddit, X, or restricted directories. Open community
        threads directly in a new tab, or paste a public GitHub Awesome list URL or
        copied links below to extract canonical GitHub and GitLab repositories only
        (no third-party comments or list prose stored).
      </p>

      <div className="community-leads-section">
        <h3>1. Load a user-supplied GitHub Awesome list</h3>
        <form className="community-leads-form" onSubmit={handleLoadAwesomeList}>
          <input
            type="text"
            value={awesomeInput}
            onChange={(e) => setAwesomeInput(e.target.value)}
            placeholder="e.g. sindresorhus/awesome or https://github.com/awesome-selfhosted/awesome-selfhosted"
            aria-label="Public GitHub Awesome list URL or owner/repo"
          />
          <button
            type="submit"
            className="primary-button compact-btn"
            disabled={loadingList || !awesomeInput.trim()}
          >
            <Search size={15} aria-hidden="true" />
            {loadingList ? "Checking…" : "Check list & links"}
          </button>
        </form>
        {awesomeResult && !awesomeResult.ok && (
          <p className="community-leads-error" role="alert">
            {awesomeResult.error}
          </p>
        )}
        {awesomeResult && awesomeResult.ok && (
          <div className="community-leads-results">
            <p className="community-leads-meta">
              <strong>{awesomeResult.listRepo}</strong> ({awesomeResult.branch}) · Collection license:{" "}
              <code>{awesomeResult.collectionLicense.spdx}</code> ·{" "}
              {awesomeResult.extraction.leads.length} canonical repo links extracted
              {awesomeResult.extraction.dedupedCount > 0
                ? `, ${awesomeResult.extraction.dedupedCount} duplicates merged`
                : ""}
              {awesomeResult.extraction.suppressedCount > 0
                ? `, ${awesomeResult.extraction.suppressedCount} low-signal links skipped`
                : ""}
              .
            </p>
            <p className="community-leads-policy">
              {awesomeResult.collectionLicense.note}
            </p>
            {awesomeResult.extraction.leads.length > 0 && (
              <ul className="community-leads-list">
                {awesomeResult.extraction.leads.slice(0, 20).map((lead) => {
                  const project = leadToInspectableProject(lead, {
                    label: `Awesome list: ${awesomeResult.listRepo} (${awesomeResult.collectionLicense.spdx})`,
                    url: awesomeResult.listUrl,
                    licenseNote: awesomeResult.collectionLicense.note,
                  });
                  return (
                    <li key={lead.id} className="community-lead-row">
                      <a href={lead.source} target="_blank" rel="noreferrer">
                        {lead.repo}
                      </a>
                      <div className="community-lead-actions">
                        <button
                          type="button"
                          className="ghost-button compact-btn"
                          onClick={() => {
                            onInspectLead(project);
                            onClose();
                          }}
                        >
                          Inspect
                        </button>
                        <button
                          type="button"
                          className="outline-button compact-btn"
                          onClick={() => onAddLeadToBoard(project)}
                        >
                          <Plus size={14} aria-hidden="true" />
                          Board
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      <div className="community-leads-section">
        <h3>2. Extract repo links from a Reddit megathread or pasted notes</h3>
        <form className="community-leads-paste-form" onSubmit={handleExtractPasted}>
          <textarea
            rows={3}
            value={pasteInput}
            onChange={(e) => setPasteInput(e.target.value)}
            placeholder="Paste text or links copied from r/opensource, r/selfhosted, Show HN, or any directory — OpenSorts keeps only canonical GitHub/GitLab repo links."
            aria-label="Paste text containing GitHub or GitLab repository links"
          />
          <button
            type="submit"
            className="outline-button compact-btn"
            disabled={!pasteInput.trim()}
          >
            <Link2 size={15} aria-hidden="true" />
            Extract repo links locally
          </button>
        </form>
        {pastedLeads && (
          <div className="community-leads-results">
            <p className="community-leads-meta">
              Found {pastedLeads.leads.length} canonical repository link
              {pastedLeads.leads.length === 1 ? "" : "s"}
              {pastedLeads.dedupedCount > 0
                ? ` (${pastedLeads.dedupedCount} duplicate${pastedLeads.dedupedCount === 1 ? "" : "s"} collapsed)`
                : ""}
              {pastedLeads.suppressedCount > 0
                ? ` · ${pastedLeads.suppressedCount} low-signal link${pastedLeads.suppressedCount === 1 ? "" : "s"} skipped`
                : ""}
              . Surrounding pasted prose was discarded.
            </p>
            {pastedLeads.leads.length > 0 && (
              <ul className="community-leads-list">
                {pastedLeads.leads.slice(0, 20).map((lead) => {
                  const project = leadToInspectableProject(lead, {
                    label: "User-pasted community link",
                    url: lead.source,
                    licenseNote:
                      "Extracted locally from user-supplied text; inspect upstream repository LICENSE before reuse.",
                  });
                  return (
                    <li key={lead.id} className="community-lead-row">
                      <a href={lead.source} target="_blank" rel="noreferrer">
                        {lead.repo}
                      </a>
                      <div className="community-lead-actions">
                        <button
                          type="button"
                          className="ghost-button compact-btn"
                          onClick={() => {
                            onInspectLead(project);
                            onClose();
                          }}
                        >
                          Inspect
                        </button>
                        <button
                          type="button"
                          className="outline-button compact-btn"
                          onClick={() => onAddLeadToBoard(project)}
                        >
                          <Plus size={14} aria-hidden="true" />
                          Board
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      <div className="community-leads-section">
        <h3>3. Browse external community directories (link-out only)</h3>
        <div className="community-directory-groups">
          {[
            { heading: "Reddit megathreads (link-out only)", items: redditDirs },
            { heading: "GitHub Awesome lists", items: awesomeDirs },
            { heading: "Other audited OSS directories", items: otherDirs },
          ].map((group) => (
            <div key={group.heading} className="community-directory-group">
              <h4>{group.heading}</h4>
              <ul>
                {group.items.map((dir) => (
                  <li key={dir.id}>
                    <a href={dir.url} target="_blank" rel="noreferrer">
                      {dir.name}
                      <ExternalLink size={13} aria-hidden="true" />
                    </a>
                    <span>{dir.summary}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </dialog>
  );
}
