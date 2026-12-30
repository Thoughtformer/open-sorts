export const splashSessionKey = "open-sorts.splash.v1";
export const introSeenStorageKey = "opensorts-intro-seen";
export const onboardingStorageKey = "open-sorts.onboarding.v3";
/** First screen after splash/guide: the live site opens on Explore. */
export const defaultLandingView = "explore" as const;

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
 * never flashes before the first-visit splash or explicit replay mounts.
 */
export function shouldCoverOnInitialLoad({
  replay,
  reducedMotion,
  onboardingDone,
  openSharedProject = false,
}: {
  replay: boolean;
  reducedMotion: boolean;
  onboardingDone: boolean;
  openSharedProject?: boolean;
}): boolean {
  if (replay) return true;
  if (openSharedProject || onboardingDone || reducedMotion) return false;
  return true;
}

/**
 * Resolves the startup sequence for a full page load or explicit ?intro=replay:
 * - Explicit ?intro=replay: plays splash then opens Getting Started.
 * - Returning visit (`onboardingDone` / `opensorts-intro-seen` set): lands directly on app.
 * - First visit:
 *   - Normal motion: plays splash then opens the 3-card Getting Started guide.
 *   - Reduced motion: skips splash animation and opens Getting Started directly.
 */
export function resolveInitialIntroFlow({
  replay,
  reducedMotion,
  onboardingDone,
  openSharedProject = false,
}: {
  replay: boolean;
  reducedMotion: boolean;
  onboardingDone: boolean;
  openSharedProject?: boolean;
}): InitialIntroResolution {
  if (replay) {
    return { phase: "splash-to-guide", replay: true, concealMainGui: true };
  }
  if (openSharedProject) {
    return { phase: "done", replay: false, concealMainGui: false };
  }
  if (onboardingDone) {
    return { phase: "done", replay: false, concealMainGui: false };
  }
  if (reducedMotion) {
    return { phase: "guide", replay: false, concealMainGui: false };
  }
  return { phase: "splash-to-guide", replay: false, concealMainGui: true };
}
