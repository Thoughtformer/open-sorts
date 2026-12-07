"use client";

import { useState } from "react";
import { Check, Copy, Download, FileArchive, FileJson, X } from "lucide-react";
import { InfoPopover } from "@/components/info-popover";
import type { ContextualTipId } from "@/lib/contextual-tips";

type ExportHandoffDialogProps = {
  open: boolean;
  title: string;
  briefMarkdown: string;
  resumeMarkdown: string;
  packingZip: boolean;
  showJsonOption?: boolean;
  jsonLabel?: string;
  tipDismissed?: boolean;
  onDismissTip?: (id: ContextualTipId) => void;
  onClose: () => void;
  onDownloadMarkdown: () => void;
  onDownloadZip: () => void;
  onDownloadJson?: () => void;
};

export const EXPORT_HANDOFF_INFO_TEXT =
  "This creates a portable handoff, please ensure that you preview, and or edit before sharing.";

export function ExportHandoffDialog({
  open,
  title,
  briefMarkdown,
  resumeMarkdown,
  packingZip,
  showJsonOption = true,
  jsonLabel = "Backup JSON",
  onClose,
  onDownloadMarkdown,
  onDownloadZip,
  onDownloadJson,
}: ExportHandoffDialogProps) {
  const [mode, setMode] = useState<"full" | "resume">("full");
  const [copiedMode, setCopiedMode] = useState<null | "full" | "resume">(null);

  if (!open) return null;

  const activeText = mode === "resume" ? resumeMarkdown : briefMarkdown;

  async function handleCopy(kind: "full" | "resume") {
    const text = kind === "resume" ? resumeMarkdown : briefMarkdown;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        document.body.removeChild(area);
      }
      setCopiedMode(kind);
      window.setTimeout(() => setCopiedMode(null), 2200);
    } catch {
      setCopiedMode(null);
    }
  }

  const displayTitle =
    title && !/^export source board$/i.test(title.trim())
      ? title
      : "Export Source Board";

  return (
    <div
      className="inline-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="inline-modal-card export-handoff-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-handoff-title"
        data-testid="export-handoff-dialog"
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            onClose();
          }
        }}
      >
        <div className="export-handoff-head">
          <div className="export-handoff-title-row">
            <h2 id="export-handoff-title">{displayTitle}</h2>
            <InfoPopover
              label="About exporting your source board"
              content={EXPORT_HANDOFF_INFO_TEXT}
              align="left"
              testId="export-handoff-info"
            />
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Close export preview"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div
          className="explore-mode-toggle"
          role="group"
          aria-label="Export preview format"
          data-testid="export-mode-toggle"
        >
          <button
            type="button"
            className={`mode-pill ${mode === "full" ? "is-active" : ""}`}
            aria-pressed={mode === "full"}
            data-testid="export-mode-full"
            onClick={() => setMode("full")}
          >
            Full brief
          </button>
          <button
            type="button"
            className={`mode-pill ${mode === "resume" ? "is-active" : ""}`}
            aria-pressed={mode === "resume"}
            data-testid="export-mode-resume"
            onClick={() => setMode("resume")}
          >
            Resume brief
          </button>
        </div>

        <pre
          className="export-preview-pre"
          data-testid="export-brief-preview"
          tabIndex={0}
          aria-label="Markdown brief preview"
        >
          {activeText}
        </pre>

        <div
          className="workspace-export-actions export-handoff-actions"
          data-testid="export-controls-bar"
        >
          <button
            type="button"
            className="primary-button compact-btn"
            data-testid="export-copy-resume-btn"
            onClick={() => {
              setMode("resume");
              void handleCopy("resume");
            }}
          >
            {copiedMode === "resume" ? (
              <Check size={15} aria-hidden="true" />
            ) : (
              <Copy size={15} aria-hidden="true" />
            )}
            {copiedMode === "resume" ? "Copied resume" : "Copy resume brief"}
          </button>
          <button
            type="button"
            className="outline-button compact-btn"
            data-testid="export-copy-brief-btn"
            onClick={() => {
              setMode("full");
              void handleCopy("full");
            }}
          >
            {copiedMode === "full" ? (
              <Check size={15} aria-hidden="true" />
            ) : (
              <Copy size={15} aria-hidden="true" />
            )}
            {copiedMode === "full" ? "Copied full" : "Copy full brief"}
          </button>
          <button
            type="button"
            className="outline-button compact-btn"
            data-testid="export-download-md-btn"
            onClick={onDownloadMarkdown}
          >
            <Download size={15} aria-hidden="true" />
            Markdown (.md)
          </button>
          <button
            type="button"
            className="outline-button compact-btn"
            data-testid="export-download-zip-btn"
            disabled={packingZip}
            onClick={onDownloadZip}
          >
            <FileArchive size={15} aria-hidden="true" />
            {packingZip ? "Preparing ZIP…" : "ZIP bundle"}
          </button>
          {showJsonOption && onDownloadJson && (
            <button
              type="button"
              className="ghost-button compact-btn"
              data-testid="export-download-json-btn"
              onClick={onDownloadJson}
            >
              <FileJson size={15} aria-hidden="true" />
              {jsonLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
