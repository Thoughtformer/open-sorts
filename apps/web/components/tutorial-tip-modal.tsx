"use client";

import { useEffect, useRef } from "react";
import { Lightbulb } from "lucide-react";
import {
  getOnboardingStep,
  type ContextualTutorialStepId,
} from "@/lib/onboarding-steps";

type TutorialTipModalProps = {
  stepId: ContextualTutorialStepId | null;
  onDismiss: (stepId: ContextualTutorialStepId) => void;
};

export function TutorialTipModal({ stepId, onDismiss }: TutorialTipModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!stepId) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    buttonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onDismiss(stepId);
      } else if (event.key === "Tab" && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (focusables.length === 1) {
          event.preventDefault();
          focusables[0].focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      const prev = previousFocusRef.current;
      if (prev && prev.isConnected) {
        prev.focus();
      }
    };
  }, [stepId, onDismiss]);

  if (!stepId) return null;
  const step = getOnboardingStep(stepId);

  return (
    <div
      className="tutorial-tip-backdrop"
      role="presentation"
      data-testid="tutorial-tip-backdrop"
    >
      <div
        ref={dialogRef}
        className="tutorial-tip-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tutorial-tip-title"
        aria-describedby="tutorial-tip-summary"
        data-testid={`tutorial-tip-modal-${stepId}`}
      >
        <div className="tutorial-tip-header">
          <span className="eyebrow">
            <Lightbulb size={13} aria-hidden="true" /> {step.section}
          </span>
        </div>
        <h2 id="tutorial-tip-title" className="tutorial-tip-title">
          {step.title}
        </h2>
        <p id="tutorial-tip-summary" className="tutorial-tip-summary">
          {step.summary}
        </p>
        <p className="tutorial-tip-detail">{step.detail}</p>
        <div className="tutorial-tip-actions">
          <button
            ref={buttonRef}
            type="button"
            className="primary-button"
            data-testid="tutorial-tip-got-it"
            onClick={() => onDismiss(stepId)}
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
