"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { createSplashWordmark, splashLetterTravelMs, splashTiming } from "@/lib/startup-splash";

type StartupSplashProps = {
  onComplete: () => void;
  onFadeStart?: () => void;
  replay?: boolean;
};

export function StartupSplash({
  onComplete,
  onFadeStart,
  replay = false,
}: StartupSplashProps) {
  const [fading, setFading] = useState(false);
  const [letters] = useState(() => createSplashWordmark());
  const onCompleteRef = useRef(onComplete);
  const onFadeStartRef = useRef(onFadeStart);
  const folioPathRef = useRef<SVGPathElement | null>(null);
  const tipCoreRef = useRef<SVGCircleElement | null>(null);
  const tipHaloRef = useRef<SVGCircleElement | null>(null);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    onFadeStartRef.current = onFadeStart;
  }, [onFadeStart]);

  useLayoutEffect(() => {
    delete document.documentElement.dataset.introCover;
    delete document.documentElement.dataset.splashPending;
  }, []);

  // Synchronized rAF driver for the thick clockwise inner white stroke & moving tip.
  // Keeps the undrawn portion 100% hidden and pins the luminous tip pixel-exact on the path.
  useEffect(() => {
    const pathEl = folioPathRef.current;
    if (!pathEl) return;
    const totalLen = pathEl.getTotalLength();
    pathEl.style.strokeDasharray = `${totalLen} ${totalLen + 8}`;
    pathEl.style.strokeDashoffset = `${totalLen}`;
    pathEl.style.opacity = "0";

    const setTip = (x: number, y: number, opacity: number) => {
      const sx = x.toFixed(2);
      const sy = y.toFixed(2);
      const sop = opacity.toFixed(3);
      if (tipCoreRef.current) {
        tipCoreRef.current.setAttribute("cx", sx);
        tipCoreRef.current.setAttribute("cy", sy);
        tipCoreRef.current.style.opacity = sop;
      }
      if (tipHaloRef.current) {
        tipHaloRef.current.setAttribute("cx", sx);
        tipHaloRef.current.setAttribute("cy", sy);
        tipHaloRef.current.style.opacity = (opacity * 0.45).toFixed(3);
      }
    };

    const startPoint = pathEl.getPointAtLength(0);
    setTip(startPoint.x, startPoint.y, 0);

    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const traceElapsed = elapsed - splashTiming.innerStartMs;
      if (traceElapsed < 0) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const rawT = Math.min(1, traceElapsed / splashTiming.innerDurationMs);
      // Smooth sine ease-in-out so the clockwise sweep is steady and clearly readable from start to finish
      const eased = 0.5 - 0.5 * Math.cos(Math.PI * rawT);
      const drawnLen = totalLen * eased;

      pathEl.style.opacity = "1";
      pathEl.style.strokeDashoffset = `${Math.max(0, totalLen - drawnLen)}`;

      const pt = pathEl.getPointAtLength(drawnLen);
      const tipFadeIn = Math.min(1, rawT / 0.08);
      const tipFadeOut = rawT > 0.9 ? Math.max(0, (1 - rawT) / 0.1) : 1;
      setTip(pt.x, pt.y, Math.min(tipFadeIn, tipFadeOut));

      if (rawT < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        pathEl.style.strokeDashoffset = "0";
        setTip(pt.x, pt.y, 0);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setFading(true);
      onFadeStartRef.current?.();
    }, splashTiming.fadeStartMs);
    const doneTimer = window.setTimeout(
      () => onCompleteRef.current(),
      splashTiming.totalMs,
    );

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (["Shift", "Control", "Alt", "Meta", "CapsLock", "Tab"].includes(event.key)) return;
      event.preventDefault();
      onCompleteRef.current();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <div
      className={`startup-splash ${fading ? "is-fading" : ""}`}
      role="region"
      aria-label="OpenSorts startup introduction"
      data-testid="startup-splash"
      data-replay={replay ? "true" : undefined}
      onClick={onComplete}
    >
      <button
        type="button"
        className="splash-skip"
        onClick={onComplete}
        aria-label="Skip startup animation"
      >
        Skip
      </button>

      <div className="splash-stage">
        {/* Animated Compass-Folio emblem */}
        <div className="splash-emblem" aria-hidden="true">
          <svg
            className="splash-logo-svg"
            viewBox="0 0 40 40"
            fill="none"
          >
            <rect
              className="splash-bg"
              width="40"
              height="40"
              rx="11"
              fill="#080808"
            />
            {/* Beat 1 — Thin outer white outline fades visibly in from solid black */}
            <rect
              className="splash-ring"
              x="1"
              y="1"
              width="38"
              height="38"
              rx="10"
              stroke="#fff"
              strokeWidth="1.25"
            />
            {/* Beat 2 — Thicker inner white stroke draws slowly & smoothly clockwise with a moving tip */}
            <path
              ref={folioPathRef}
              className="splash-folio"
              d="M29 21V26.5C29 28.433 27.433 30 25.5 30H13.5C11.567 30 10 28.433 10 26.5V14.5C10 12.567 11.567 11 13.5 11H19.5"
              stroke="#f2efe8"
              strokeWidth="3.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle
              ref={tipHaloRef}
              className="splash-folio-tip-halo"
              cx="29"
              cy="21"
              r="3.8"
              fill="#ffffff"
            />
            <circle
              ref={tipCoreRef}
              className="splash-folio-tip"
              cx="29"
              cy="21"
              r="2.1"
              fill="#ffffff"
            />
            {/* Nested sorted project card settles softly inside the folio */}
            <rect
              className="splash-card"
              x="14.5"
              y="15.5"
              width="10"
              height="10"
              rx="2.6"
              fill="var(--accent, #e58d58)"
            />
            {/* Beat 3 — Green star spark bursts clearly past resting size, then settles */}
            <path
              className="splash-spark"
              d="M28.5 7L30.2 10.8L34 12.5L30.2 14.2L28.5 18L26.8 14.2L23 12.5L26.8 10.8L28.5 7Z"
              fill="#63e6a3"
            />
          </svg>
        </div>

        {/* Letters of OpenSorts visibly sorting into the final editorial wordmark */}
        <div className="splash-wordmark" aria-hidden="true">
          {letters.map((letter, index) => {
            const style = {
              "--dx": letter.x,
              "--dy": letter.y,
              "--rot": `${letter.rotation}deg`,
              "--delay": `${letter.delay}ms`,
              "--travel": `${splashLetterTravelMs}ms`,
            } as CSSProperties;
            return (
              <span
                key={`${letter.char}-${index}`}
                className={`splash-letter ${index >= 4 ? "is-accent" : ""}`}
                style={style}
              >
                {letter.char}
              </span>
            );
          })}
        </div>

        <span className="sr-only">
          OpenSorts — Discover, collect, and organize open-source projects.
        </span>
      </div>
    </div>
  );
}
