"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  Cloud,
  Compass,
  Download,
  ExternalLink,
  FileArchive,
  FileText,
  Flag,
  Folder,
  FolderKanban,
  FolderPlus,
  GitBranch,
  Globe,
  Grid2x2,
  Laptop,
  Layers3,
  List,
  Lock,
  MousePointer2,
  Plus,
  Search,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Target,
  ThumbsUp,
} from "lucide-react";
import {
  gettingStartedSteps,
  type OnboardingStepId,
} from "@/lib/onboarding-steps";
import { SortMark } from "@/components/sort-mark";

export type GuidedWalkthroughProps = {
  open: boolean;
  /** True while crossfading straight out of StartupSplash. */
  crossfading?: boolean;
  /** Incrementing nonce resets the active step cleanly to Step 1 without clearing data. */
  runId: number;
  onComplete: () => void;
  onSkip: () => void;
};

function Cursor({ className }: { className: string }) {
  return (
    <span className={`og-cursor ${className}`} aria-hidden="true">
      <span className="og-click-ring" />
      <MousePointer2 size={18} strokeWidth={2.1} />
    </span>
  );
}

function StepDemoStage({ stepId }: { stepId: OnboardingStepId }) {
  switch (stepId) {
    case "welcome":
      return (
        <div className="og-stage og-stage-welcome">
          <div className="og-brand-row">
            <SortMark className="og-brand-mark" />
            <div>
              <strong>OpenSorts</strong>
              <span>Local-first open-source workspace</span>
            </div>
          </div>
          <div className="og-pillars">
            <div className="og-pillar og-p1">
              <Compass size={15} />
              <strong>Explore</strong>
              <span>Browse free tools</span>
            </div>
            <div className="og-pillar og-p2">
              <Layers3 size={15} />
              <strong>Source board</strong>
              <span>Plan your idea</span>
            </div>
            <div className="og-pillar og-p3">
              <Download size={15} />
              <strong>Export Markdown</strong>
              <span>Download project brief</span>
            </div>
          </div>
          <Cursor className="og-cur-welcome" />
        </div>
      );

    case "explore-shelves":
      return (
        <div className="og-stage og-stage-shelves">
          <div className="og-mini-bar">
            <span className="og-mini-kicker">Make Art · Top 5 vetted</span>
            <span className="og-mini-badge">Real covers first</span>
          </div>
          <div className="og-card-row">
            <div className="og-mini-card og-card-target">
              <div className="og-thumb og-thumb-art">
                <span className="og-thumb-chip">Screenshot</span>
                <span className="og-thumb-upvote">
                  <ThumbsUp size={11} />
                </span>
              </div>
              <div className="og-mini-card-body">
                <strong>Pixelorama</strong>
                <span className="og-mini-pill">MIT · Vetted</span>
                <span className="og-local-boost">Upvoted (local)</span>
              </div>
            </div>
            <div className="og-mini-card">
              <div className="og-thumb og-thumb-paint">
                <span className="og-thumb-chip">Screenshot</span>
              </div>
              <div className="og-mini-card-body">
                <strong>Krita</strong>
                <span className="og-mini-pill">GPL-3.0 · Vetted</span>
              </div>
            </div>
            <div className="og-mini-card og-hide-xs">
              <div className="og-thumb og-thumb-3d">
                <span className="og-thumb-chip">Screenshot</span>
              </div>
              <div className="og-mini-card-body">
                <strong>Blender</strong>
                <span className="og-mini-pill">Cross-listed</span>
              </div>
            </div>
          </div>
          <Cursor className="og-cur-shelves" />
        </div>
      );

    case "topics-carousel":
      return (
        <div className="og-stage og-stage-topics">
          <div className="og-topics-header">
            <span className="og-mini-kicker">Topics carousel</span>
            <span className="og-all-topics-btn">All topics</span>
          </div>
          <div className="og-topics-viewport">
            <div className="og-topics-track">
              <span className="og-bubble">Everything</span>
              <span className="og-bubble is-hl">Make Art</span>
              <span className="og-bubble">Make Music</span>
              <span className="og-bubble">Build a Game</span>
              <span className="og-bubble">Physical Things</span>
              <span className="og-bubble">Tell a Story</span>
              <span className="og-bubble">Odd Sorts</span>
            </div>
            <span className="og-scroll-arrow">
              <ChevronRight size={14} />
            </span>
          </div>
          <div className="og-topics-sheet">
            <strong>All topics · Subcategories</strong>
            <div className="og-sub-pills">
              <span>Pixel Art</span>
              <span>Vector &amp; UI</span>
              <span>3D &amp; CAD</span>
              <span>Photo Editing</span>
            </div>
          </div>
          <Cursor className="og-cur-topics" />
        </div>
      );

    case "search-filters":
      return (
        <div className="og-stage og-stage-search">
          <div className="og-search-row">
            <div className="og-search-input">
              <Search size={13} />
              <span className="og-typed-text">pixel art sprite editor</span>
            </div>
            <span className="og-filter-btn">
              <SlidersHorizontal size={12} /> Filters
            </span>
          </div>
          <div className="og-filter-drawer">
            <span className="og-chip is-on">MIT / Permissive</span>
            <span className="og-chip og-chip-toggle">Newcomer-friendly</span>
            <span className="og-chip">Desktop + Web</span>
            <span className="og-chip og-chip-forge">
              <GitBranch size={11} /> Sign in to search GitHub and GitLab
            </span>
          </div>
          <Cursor className="og-cur-search" />
        </div>
      );

    case "source-details":
      return (
        <div className="og-stage og-stage-details">
          <div className="og-detail-sheet">
            <div className="og-detail-head">
              <strong>Pixelorama</strong>
              <span className="og-mini-pill">MIT · Commit-pinned</span>
            </div>
            <div className="og-source-bar">
              <span className="og-visit-btn">
                Visit project source <ExternalLink size={12} />
              </span>
              <span className="og-url-text">github.com/Orama-Interactive/Pixelorama</span>
            </div>
            <div className="og-evidence-row">
              <span>README excerpt &amp; license evidence</span>
              <span className="og-open-toast">Opens original maker repo ↗</span>
            </div>
          </div>
          <Cursor className="og-cur-details" />
        </div>
      );

    case "saved-library":
      return (
        <div className="og-stage og-stage-library">
          <div className="og-lib-toolbar">
            <span className="og-seg-pill">
              <Grid2x2 size={11} /> Grid
              <span className="og-seg-dim">
                <List size={11} /> File list
              </span>
            </span>
            <span className="og-mini-btn">
              <FolderPlus size={12} /> + Add folder
            </span>
          </div>
          <div className="og-lib-canvas">
            <div className="og-lib-item og-lib-target">
              <Bookmark size={12} />
              <strong>Pixelorama</strong>
            </div>
            <div className="og-lib-item og-lib-dragged">
              <Bookmark size={12} />
              <strong>Aseprite Ref</strong>
            </div>
            <div className="og-lib-folder-result">
              <Folder size={13} />
              <strong>Pixel Tools</strong>
              <span>2 projects</span>
            </div>
          </div>
          <Cursor className="og-cur-library" />
        </div>
      );

    case "create-board":
      return (
        <div className="og-stage og-stage-create">
          <div className="og-entry-grid">
            <div className="og-entry-card og-entry-disc">
              <span className="og-mini-kicker">1. From Discovery</span>
              <strong>Explore detail sheet</strong>
              <span className="og-mini-action-btn og-btn-disc">
                <Plus size={12} /> Start new board
              </span>
            </div>
            <div className="og-entry-card og-entry-upload">
              <span className="og-mini-kicker">2. From Upload</span>
              <strong>Your GitHub / GitLab repo</strong>
              <span className="og-mini-action-btn og-btn-upload">
                <GitBranch size={12} /> Connect an existing project
              </span>
            </div>
          </div>
          <div className="og-created-pill">
            <Check size={12} /> New named Source Board opened in place
          </div>
          <Cursor className="og-cur-create" />
        </div>
      );

    case "source-board":
      return (
        <div className="og-stage og-stage-board">
          <div className="og-board-cols">
            <div className="og-board-main">
              <span className="og-mini-kicker">Source Board</span>
              <strong className="og-board-name-a">Pixelorama board</strong>
              <strong className="og-board-name-b">My Synth App</strong>
              <span className="og-board-note-a">Notes: Sprite sheet pipeline…</span>
              <span className="og-board-note-b">Notes: WebAudio synth voice…</span>
            </div>
            <div className="og-board-side">
              <div className="og-change-board-box">
                <span className="og-mini-kicker">Change board</span>
                <div className="og-select-mock">
                  <span className="og-sel-a">Pixelorama board</span>
                  <span className="og-sel-b">My Synth App</span>
                  <ChevronDown size={12} />
                </div>
              </div>
              <div className="og-active-board-box">
                <div className="og-ab-toggle">
                  <ChevronDown size={12} className="og-ab-chev" />
                  <strong>Active Board</strong>
                  <span className="og-ab-count">2</span>
                </div>
                <div className="og-ab-list">
                  <span>Pixelorama</span>
                  <span>Godot</span>
                </div>
              </div>
            </div>
          </div>
          <Cursor className="og-cur-board" />
        </div>
      );

    case "planning-flow":
      return (
        <div className="og-stage og-stage-planning">
          <div className="og-plan-grid">
            <div className="og-plan-box">
              <div className="og-plan-head">
                <Target size={12} /> <strong>Goals</strong>
                <span className="og-plan-add">+ Add Goal</span>
              </div>
              <div className="og-progress-track">
                <span className="og-progress-fill" />
              </div>
              <div className="og-check-row is-done">
                <span className="og-checkbox is-checked">
                  <Check size={10} />
                </span>
                <span>Export tilemap palette</span>
              </div>
              <div className="og-check-row og-check-target">
                <span className="og-checkbox og-cb-anim">
                  <Check size={10} />
                </span>
                <span>Test keyboard shortcuts</span>
              </div>
            </div>
            <div className="og-plan-box">
              <div className="og-plan-head">
                <Flag size={12} /> <strong>Milestones &amp; Research</strong>
              </div>
              <div className="og-note-chip">
                <Sparkles size={11} /> Notes, guidelines &amp; parameters
              </div>
              <div className="og-research-optin">
                <span className="og-checkbox og-cb-research">
                  <Check size={10} />
                </span>
                <span>Opt-in: Ask receiving agent to start research</span>
              </div>
            </div>
          </div>
          <Cursor className="og-cur-planning" />
        </div>
      );

    case "creative-projects":
      return (
        <div className="og-stage og-stage-projects">
          <div className="og-cp-row">
            <div className="og-cp-card">
              <div className="og-cp-head">
                <FolderKanban size={13} />
                <strong>Indie Sprite Studio</strong>
              </div>
              <span className="og-mini-pill">2 sources · Resaves in place</span>
              <span className="og-cp-reopen">Reopen on board</span>
            </div>
            <div className="og-cp-privacy">
              <div className="og-vis-line">
                <Lock size={12} />
                <span>Private repo stays private on GitHub</span>
              </div>
              <div className="og-vis-line og-vis-toggle">
                <Globe size={12} />
                <span>Public card requires verified public repo</span>
              </div>
              <span className="og-vis-limit">
                Local image uploads &amp; notes stay private
              </span>
            </div>
          </div>
          <Cursor className="og-cur-projects" />
        </div>
      );

    case "export-portable":
      return (
        <div className="og-stage og-stage-export">
          <div className="og-export-bar">
            <span className="og-export-btn og-export-md">
              <FileText size={12} /> Export Markdown
            </span>
            <span className="og-export-btn">
              <FileArchive size={12} /> Download ZIP
            </span>
            <span className="og-export-btn og-hide-xs">Export JSON</span>
          </div>
          <div className="og-export-preview">
            <div className="og-md-head">
              <strong>indie-sprite-studio.md</strong>
              <span className="og-dl-done">
                <Check size={11} /> Ready
              </span>
            </div>
            <code># Indie Sprite Studio · ## Guidelines · ## Goals · ## Sources</code>
          </div>
          <Cursor className="og-cur-export" />
        </div>
      );

    case "signin-sync":
      return (
        <div className="og-stage og-stage-sync">
          <div className="og-sync-devices">
            <div className="og-device">
              <Smartphone size={18} />
              <span>Phone</span>
            </div>
            <div className="og-sync-bridge">
              <Cloud size={15} />
              <span className="og-sync-pulse" />
            </div>
            <div className="og-device">
              <Laptop size={18} />
              <span>Desktop</span>
            </div>
          </div>
          <div className="og-sync-footer">
            <span className="og-sync-btn">Sync across devices</span>
            <span className="og-sync-status">
              <Check size={11} /> Local-first · Synced &amp; account-scoped
            </span>
          </div>
          <Cursor className="og-cur-sync" />
        </div>
      );
  }
}

export function GuidedWalkthrough({
  open,
  crossfading = false,
  runId,
  onComplete,
  onSkip,
}: GuidedWalkthroughProps) {
  const [index, setIndex] = useState(0);
  const [prevResetKey, setPrevResetKey] = useState(`${open}-${runId}`);
  const windowRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const total = gettingStartedSteps.length;
  const step = gettingStartedSteps[index] ?? gettingStartedSteps[0];
  const isFirst = index === 0;
  const isLast = index === total - 1;

  // Reset cleanly to Step 1 whenever opened or replayed without clearing saved data.
  const resetKey = `${open}-${runId}`;
  if (prevResetKey !== resetKey) {
    setPrevResetKey(resetKey);
    if (open && index !== 0) {
      setIndex(0);
    }
  }

  // Reset mobile scroll body to top whenever the step changes so the demo starts in view.
  useEffect(() => {
    if (open && bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
  }, [open, index, runId]);

  // Clear any pre-hydration cover as soon as the opaque onboarding overlay mounts.
  useLayoutEffect(() => {
    if (open) {
      delete document.documentElement.dataset.introCover;
      delete document.documentElement.dataset.splashPending;
    }
  }, [open]);

  // Move focus into the persistent onboarding window once interactive (not while splash is still above it).
  useEffect(() => {
    if (open && !crossfading) {
      windowRef.current?.focus();
    }
  }, [open, crossfading]);

  // Keyboard navigation + focus trap while open and active.
  useEffect(() => {
    if (!open || crossfading) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onSkip();
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        setIndex((i) => Math.min(total - 1, i + 1));
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setIndex((i) => Math.max(0, i - 1));
        return;
      }
      if (event.key === "Tab" && windowRef.current) {
        const focusables = Array.from(
          windowRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, crossfading, onSkip, total]);

  if (!open) return null;

  return (
    <div
      className={`onboarding-overlay ${crossfading ? "is-crossfading" : "is-ready"}`}
      data-testid="onboarding-overlay"
      role="presentation"
    >
      <div
        ref={windowRef}
        className="onboarding-window"
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-title"
        aria-describedby="onboarding-summary"
        tabIndex={-1}
        data-testid="onboarding-window"
      >
        <header className="onboarding-header">
          <div className="onboarding-meta">
            <span className="eyebrow">
              {step.section}
            </span>
            <span
              className="onboarding-counter"
              data-testid="onboarding-step-counter"
            >
              Step {index + 1} of {total}
            </span>
          </div>
          <button
            type="button"
            className="ghost-button compact-btn onboarding-skip-top"
            onClick={onSkip}
            data-testid="onboarding-skip"
          >
            Skip
          </button>
        </header>

        {/* Segmented progress bar */}
        <div
          className="onboarding-progress"
          role="tablist"
          aria-label="Onboarding steps"
          data-testid="onboarding-progress"
        >
          {gettingStartedSteps.map((item, stepIndex) => {
            const active = stepIndex === index;
            const completed = stepIndex < index;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Step ${stepIndex + 1} of ${total}: ${item.title}`}
                className={`onboarding-segment ${active ? "is-active" : ""} ${completed ? "is-complete" : ""}`}
                onClick={() => setIndex(stepIndex)}
              />
            );
          })}
        </div>

        <div ref={bodyRef} className="onboarding-scroll-body">
          {/* Looping real-UI cursor animation stage — resets cleanly on every step change */}
          <div
            key={`${runId}-${step.id}`}
            className="onboarding-demo-frame"
            data-testid="onboarding-demo"
            data-step-id={step.id}
            aria-hidden="true"
          >
            <StepDemoStage stepId={step.id} />
            <div className="og-static-caption">{step.staticCaption}</div>
          </div>

          {/* Concise editorial copy */}
          <div className="onboarding-copy" aria-live="polite">
            <h2 id="onboarding-title">{step.title}</h2>
            <p id="onboarding-summary" className="onboarding-summary">
              {step.summary}
            </p>
            <p className="onboarding-detail">{step.detail}</p>
          </div>
        </div>

        <footer className="onboarding-footer">
          <div className="onboarding-footer-left">
            <button
              type="button"
              className="outline-button compact-btn"
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              disabled={isFirst}
              data-testid="onboarding-back"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Back
            </button>
          </div>

          <div className="onboarding-footer-right">
            <button
              type="button"
              className="ghost-button compact-btn"
              onClick={onSkip}
              data-testid="onboarding-skip-footer"
            >
              Skip guide
            </button>
            {isLast ? (
              <button
                type="button"
                className="primary-button"
                onClick={onComplete}
                data-testid="onboarding-finish"
              >
                Start using OpenSorts
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                className="primary-button"
                onClick={() => setIndex((i) => Math.min(total - 1, i + 1))}
                data-testid="onboarding-next"
              >
                Next
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}
