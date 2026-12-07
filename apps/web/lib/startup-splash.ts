export const splashSessionKey = "open-sorts.splash.v1";
export const onboardingStorageKey = "open-sorts.onboarding.v3";

export const splashTiming = {
  /** Thin outer white outline fade-in window (ms). */
  outerStartMs: 150,
  outerDurationMs: 770,
  /** Thick inner white clockwise trace window (ms). */
  innerStartMs: 960,
  innerDurationMs: 1600,
  /** Green star overshoot-and-settle window (ms), right after inner trace finishes. */
  sparkStartMs: 2620,
  sparkDurationMs: 720,
  /** Moment the splash begins fading out (ms), after wordmark settles at ~5.34s. */
  fadeStartMs: 5680,
  /** Total duration until the splash unmounts cleanly (ms). */
  totalMs: 6580,
  /** Gradual final interface reveal transition duration (ms). */
  fadeMs: 900,
} as const;

export const splashWordmark = "OpenSorts";

export const splashLetterTravelMs = 1480;

const splashEntrances = [
  { x: "-30vw", y: "-110vh", rotation: -24 },
  { x: "16vw", y: "-110vh", rotation: 29 },
  { x: "40vw", y: "-110vh", rotation: -19 },
  { x: "110vw", y: "-33vh", rotation: 26 },
  { x: "110vw", y: "16vh", rotation: -33 },
  { x: "32vw", y: "110vh", rotation: 20 },
  { x: "-23vw", y: "110vh", rotation: -26 },
  { x: "-110vw", y: "22vh", rotation: 22 },
  { x: "-110vw", y: "-31vh", rotation: -32 },
] as const;

export function createSplashWordmark(random = Math.random) {
  const arrivals = splashEntrances
    .map((entrance, order) => ({
      ...entrance,
      delay: 3180 + order * 85,
      shuffle: random(),
    }))
    .sort((a, b) => a.shuffle - b.shuffle);
  return Array.from(splashWordmark, (char, index) => ({
    ...arrivals[index],
    char,
  }));
}

export type InitialIntroPhase =
  | "splash-to-guide"
  | "guide"
  | "splash-to-app"
  | "done";

export type InitialIntroResolution = {
  phase: InitialIntroPhase;
  replay: boolean;
  concealMainGui: boolean;
};

/**
 * Mirrors the synchronous pre-paint <head> cover decision so the main GUI
 * never flashes before the splash or explicit guide replay mounts.
 */
export function shouldCoverOnInitialLoad({
  replay,
  reducedMotion,
}: {
  replay: boolean;
  reducedMotion: boolean;
  onboardingDone: boolean;
}): boolean {
  return replay || !reducedMotion;
}

/**
 * Resolves the startup sequence for a full page load or explicit ?intro=replay:
 * - Explicit ?intro=replay (or "Replay quick guide"): plays splash then opens
 *   the visual quick guide without erasing saved history, boards, or library data.
 * - Normal page load (first visit or returning):
 *   - Normal motion: plays the approved splash then fades straight into the app
 *     (features are taught contextually as people encounter them, with no
 *     mandatory blocking walkthrough modal on first load).
 *   - Reduced motion: lands directly on the app with zero delay or flash.
 */
export function resolveInitialIntroFlow({
  replay,
  reducedMotion,
}: {
  replay: boolean;
  reducedMotion: boolean;
  onboardingDone: boolean;
}): InitialIntroResolution {
  if (replay) {
    return { phase: "splash-to-guide", replay: true, concealMainGui: true };
  }
  if (reducedMotion) {
    return { phase: "done", replay: false, concealMainGui: false };
  }
  return { phase: "splash-to-app", replay: false, concealMainGui: false };
}
