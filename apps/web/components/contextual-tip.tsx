"use client";

import { Lightbulb } from "lucide-react";
import {
  CONTEXTUAL_TIPS,
  type ContextualTipId,
} from "@/lib/contextual-tips";

type ContextualTipProps = {
  id: ContextualTipId;
  dismissed: boolean;
  onDismiss: (id: ContextualTipId) => void;
  className?: string;
};

export function ContextualTip({
  id,
  dismissed,
  onDismiss,
  className = "",
}: ContextualTipProps) {
  if (dismissed) return null;
  const tip = CONTEXTUAL_TIPS[id];

  return (
    <div
      className={`first-use-tip ${className}`.trim()}
      role="region"
      aria-label={tip.title}
      data-testid={`contextual-tip-${id}`}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          onDismiss(id);
        }
      }}
    >
      <Lightbulb size={16} aria-hidden="true" />
      <p>
        <strong>{tip.title}:</strong> {tip.body}
      </p>
      <button
        type="button"
        className="outline-button compact-btn"
        data-testid={`dismiss-tip-${id}`}
        onClick={() => onDismiss(id)}
      >
        Got it
      </button>
    </div>
  );
}
