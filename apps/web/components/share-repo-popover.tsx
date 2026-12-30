"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, Download, Link2, Mail, Share2 } from "lucide-react";
import { DelayedTooltip } from "@/components/info-popover";
import { buildRepoShareTargets } from "@/lib/share-links";

type ShareRepoPopoverProps = {
  name: string;
  repo: string;
  source: string;
  description?: string;
  coverUrl?: string;
  align?: "left" | "right";
  compact?: boolean;
  onStatus?: (message: string) => void;
};

function BrandXIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function BrandInstagramIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

function BrandDiscordIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  );
}

async function copyText(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
    const area = document.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export function ShareRepoPopover({
  name,
  repo,
  source,
  description,
  coverUrl,
  align = "right",
  compact = false,
  onStatus,
}: ShareRepoPopoverProps) {
  const menuId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const targets = buildRepoShareTargets({
    name,
    repo,
    source,
    description,
    coverUrl,
    appOrigin: typeof window === "undefined" ? undefined : window.location.origin,
  });

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
        setFeedback("");
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        setFeedback("");
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!targets) return null;

  const canNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  async function handleCopyShare(
    key: "link" | "instagram" | "discord",
    text: string,
    message: string,
  ) {
    const ok = await copyText(text);
    const finalMsg = ok
      ? message
      : "Clipboard unavailable — copy the OpenSorts link manually.";
    setCopiedKey(ok ? key : null);
    setFeedback(finalMsg);
    onStatus?.(finalMsg);
    window.setTimeout(() => setCopiedKey(null), 2200);
  }

  async function handleNativeShare() {
    if (!targets || !canNativeShare) return;
    try {
      await navigator.share(targets.nativeSharePayload);
      setOpen(false);
    } catch {
      // User cancelled native share sheet; leave popover quietly.
    }
  }

  return (
    <div ref={wrapRef} className="share-popover-wrap">
      <DelayedTooltip label={`Share ${name} link`} align={align}>
        {(tipProps) => (
          <button
            type="button"
            className={`icon-button share-repo-trigger ${compact ? "tiny-icon" : ""}`}
            aria-label={`Share ${name} repository link`}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-controls={open ? menuId : undefined}
            data-testid="share-repo-btn"
            onClick={(e) => {
              e.stopPropagation();
              setOpen((v) => !v);
              setFeedback("");
            }}
            {...tipProps}
          >
            <Share2 size={compact ? 15 : 16} aria-hidden="true" />
          </button>
        )}
      </DelayedTooltip>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={`Share ${name}`}
          className={`share-popover-menu align-${align}`}
          data-testid="share-repo-menu"
          onClick={(e) => e.stopPropagation()}
        >
          {!targets.isLanOrigin && (
            // Share card is a same-origin PNG route, not a Next image asset.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              className="share-menu-preview"
              src={targets.shareImageUrl}
              alt=""
              width={240}
              height={126}
            />
          )}
          <a
            role="menuitem"
            href={targets.xUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="share-menu-item"
            data-testid="share-x-link"
            onClick={() => setOpen(false)}
          >
            <BrandXIcon />
            <span>Share on X</span>
          </a>
          <button
            type="button"
            role="menuitem"
            className="share-menu-item"
            onClick={() =>
              void handleCopyShare(
                "instagram",
                targets.instagramCopyText,
                "Copied for Instagram — paste into a message, bio, or story link.",
              )
            }
          >
            {copiedKey === "instagram" ? (
              <Check size={15} aria-hidden="true" />
            ) : (
              <BrandInstagramIcon />
            )}
            <span>Instagram (copy link)</span>
          </button>
          <button
            type="button"
            role="menuitem"
            className="share-menu-item"
            onClick={() =>
              void handleCopyShare(
                "discord",
                targets.discordCopyText,
                "Copied for Discord — paste into any channel or DM.",
              )
            }
          >
            {copiedKey === "discord" ? (
              <Check size={15} aria-hidden="true" />
            ) : (
              <BrandDiscordIcon />
            )}
            <span>Discord (copy post)</span>
          </button>
          <a
            role="menuitem"
            href={targets.mailtoUrl}
            className="share-menu-item"
            onClick={() => setOpen(false)}
          >
            <Mail size={15} aria-hidden="true" />
            <span>Email</span>
          </a>
          <button
            type="button"
            role="menuitem"
            className="share-menu-item"
            data-testid="share-copy-link-btn"
            onClick={() =>
              void handleCopyShare(
                "link",
                targets.shareUrl,
                targets.isLanOrigin
                  ? `Copied repo link for ${name}.`
                  : `Copied OpenSorts link for ${name}.`,
              )
            }
          >
            {copiedKey === "link" ? (
              <Check size={15} aria-hidden="true" />
            ) : (
              <Link2 size={15} aria-hidden="true" />
            )}
            <span>{copiedKey === "link" ? "Copied link" : "Copy Link"}</span>
          </button>
          <a
            role="menuitem"
            href={targets.shareImageUrl}
            download={targets.shareImageFilename}
            className="share-menu-item"
            data-testid="share-download-png-btn"
          >
            <Download size={15} aria-hidden="true" />
            <span>Download share image</span>
          </a>
          {canNativeShare && (
            <button
              type="button"
              role="menuitem"
              className="share-menu-item"
              onClick={() => void handleNativeShare()}
            >
              <Share2 size={15} aria-hidden="true" />
              <span>Device share…</span>
            </button>
          )}
          {feedback && (
            <p className="share-menu-feedback" role="status">
              {feedback}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
