"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { Info } from "lucide-react";

const HOVER_DELAY_MS = 950;
const CLOSE_GRACE_MS = 180;

type InfoPopoverProps = {
  label: string;
  content: ReactNode;
  align?: "left" | "right" | "center";
  direction?: "down" | "up";
  testId?: string;
  className?: string;
};

/**
 * Shared accessible info icon trigger with ~1s hover reveal plus immediate tap/click
 * and keyboard focus support. Never wraps another interactive control.
 */
export function InfoPopover({
  label,
  content,
  align = "right",
  direction = "down",
  testId,
  className = "",
}: InfoPopoverProps) {
  const id = useId();
  const wrapRef = useRef<HTMLSpanElement>(null);
  const hoverTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);

  const clearTimers = useCallback(() => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        clearTimers();
        setPinned(false);
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        clearTimers();
        setPinned(false);
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, clearTimers]);

  function handleMouseEnter() {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (open) return;
    hoverTimerRef.current = window.setTimeout(() => {
      setOpen(true);
      hoverTimerRef.current = null;
    }, HOVER_DELAY_MS);
  }

  function handleMouseLeave() {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    if (pinned) return;
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
      closeTimerRef.current = null;
    }, CLOSE_GRACE_MS);
  }

  return (
    <span
      ref={wrapRef}
      className={`info-popover-wrap ${className}`.trim()}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <button
        type="button"
        className={`info-popover-trigger ${open ? "is-open" : ""}`}
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        data-testid={testId}
        onClick={(e) => {
          e.stopPropagation();
          clearTimers();
          setPinned((prev) => {
            const next = !prev || !open;
            setOpen(next);
            return next;
          });
        }}
        onFocus={(e) => {
          // Reveal cleanly for keyboard navigation without hijacking pointer click
          if (e.currentTarget.matches(":focus-visible")) {
            clearTimers();
            setOpen(true);
          }
        }}
        onBlur={(e) => {
          if (
            !pinned &&
            wrapRef.current &&
            !wrapRef.current.contains(e.relatedTarget as Node | null)
          ) {
            clearTimers();
            setOpen(false);
          }
        }}
      >
        <Info size={15} aria-hidden="true" />
      </button>
      {open && (
        <span
          id={id}
          role="dialog"
          aria-label={label}
          className={`info-popover-panel align-${align} dir-${direction}`}
          data-testid={testId ? `${testId}-panel` : undefined}
          onClick={(e) => e.stopPropagation()}
        >
          {content}
        </span>
      )}
    </span>
  );
}

type DelayedTooltipProps = {
  label: string;
  align?: "left" | "right" | "center";
  children: (props: {
    "aria-describedby": string | undefined;
  }) => ReactNode;
  className?: string;
};

/**
 * Shared accessible tooltip wrapper for icon-only buttons (~1s hover + immediate keyboard focus).
 */
export function DelayedTooltip({
  label,
  align = "center",
  children,
  className = "",
}: DelayedTooltipProps) {
  const id = useId();
  const timerRef = useRef<number | null>(null);
  const [visible, setVisible] = useState(false);

  const clear = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => () => clear(), [clear]);

  const handleDismiss = useCallback(() => {
    clear();
    setVisible(false);
  }, [clear]);

  const handleMouseEnter = useCallback(() => {
    clear();
    timerRef.current = window.setTimeout(() => {
      setVisible(true);
      timerRef.current = null;
    }, HOVER_DELAY_MS);
  }, [clear]);

  const handleFocus = useCallback(
    (e: FocusEvent<HTMLSpanElement>) => {
      if (e.target instanceof HTMLElement && e.target.matches(":focus-visible")) {
        clear();
        setVisible(true);
      }
    },
    [clear],
  );

  const handleKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLSpanElement>) => {
      if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
        handleDismiss();
      }
    },
    [handleDismiss],
  );

  return (
    <span
      className={`delayed-tooltip-wrap ${className}`.trim()}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleDismiss}
      onPointerDown={handleDismiss}
      onClick={handleDismiss}
      onKeyDown={handleKeyDown}
      onFocus={handleFocus}
      onBlur={handleDismiss}
    >
      {children({
        "aria-describedby": visible ? id : undefined,
      })}
      {visible && (
        <span
          id={id}
          role="tooltip"
          className={`delayed-tooltip-bubble align-${align}`}
        >
          {label}
        </span>
      )}
    </span>
  );
}
