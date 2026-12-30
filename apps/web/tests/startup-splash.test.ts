import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  defaultLandingView,
  introSeenStorageKey,
  onboardingStorageKey,
  resolveInitialIntroFlow,
  shouldCoverOnInitialLoad,
  splashTiming,
  createSplashWordmark,
  splashLetterTravelMs,
} from "../lib/startup-splash.ts";
import {
  contextualTutorialStepIds,
  gettingStartedStepIds,
  gettingStartedSteps,
  onboardingSteps,
} from "../lib/onboarding-steps.ts";
import {
  dismissActiveTutorialTip,
  enqueueTutorialTip,
  markTutorialSeen,
  readTutorialSeen,
  resetTutorialSeen,
  tutorialSeenStorageKey,
  type StorageLike,
} from "../lib/tutorial-tips.ts";

function createMemoryStorage(): StorageLike {
  const data = new Map<string, string>();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => {
      data.set(k, v);
    },
    removeItem: (k) => {
      data.delete(k);
    },
  };
}

function createBrokenStorage(): StorageLike {
  return {
    getItem() {
      throw new Error("Storage blocked");
    },
    setItem() {
      throw new Error("Storage blocked");
    },
    removeItem() {
      throw new Error("Storage blocked");
    },
  };
}

test("the live site lands on Explore rather than the source board", () => {
  assert.equal(defaultLandingView, "explore");
});

test("first visit plays splash then Getting Started, returning visits skip both, and ?intro=replay still works", () => {
  assert.equal(introSeenStorageKey, "opensorts-intro-seen");
  assert.equal(onboardingStorageKey, "open-sorts.onboarding.v3");

  // First visit, normal motion: covered -> splash -> 3-card Getting Started
  assert.equal(
    shouldCoverOnInitialLoad({ replay: false, reducedMotion: false, onboardingDone: false }),
    true,
  );
  assert.deepEqual(
    resolveInitialIntroFlow({ replay: false, reducedMotion: false, onboardingDone: false }),
    { phase: "splash-to-guide", replay: false, concealMainGui: true },
  );

  // First visit, reduced motion: no cover, skip splash animation, open Getting Started directly
  assert.equal(
    shouldCoverOnInitialLoad({ replay: false, reducedMotion: true, onboardingDone: false }),
    false,
  );
  assert.deepEqual(
    resolveInitialIntroFlow({ replay: false, reducedMotion: true, onboardingDone: false }),
    { phase: "guide", replay: false, concealMainGui: false },
  );

  // Returning visit (opensorts-intro-seen set), normal or reduced motion: straight to app
  assert.equal(
    shouldCoverOnInitialLoad({ replay: false, reducedMotion: false, onboardingDone: true }),
    false,
  );
  assert.deepEqual(
    resolveInitialIntroFlow({ replay: false, reducedMotion: false, onboardingDone: true }),
    { phase: "done", replay: false, concealMainGui: false },
  );
  assert.deepEqual(
    resolveInitialIntroFlow({ replay: false, reducedMotion: true, onboardingDone: true }),
    { phase: "done", replay: false, concealMainGui: false },
  );

  // Explicit ?intro=replay replays splash + Getting Started on demand
  assert.equal(
    shouldCoverOnInitialLoad({ replay: true, reducedMotion: true, onboardingDone: true }),
    true,
  );
  assert.deepEqual(
    resolveInitialIntroFlow({ replay: true, reducedMotion: false, onboardingDone: true }),
    { phase: "splash-to-guide", replay: true, concealMainGui: true },
  );

  assert.equal(
    shouldCoverOnInitialLoad({
      replay: false,
      reducedMotion: false,
      onboardingDone: false,
      openSharedProject: true,
    }),
    false,
  );
  assert.deepEqual(
    resolveInitialIntroFlow({
      replay: false,
      reducedMotion: false,
      onboardingDone: false,
      openSharedProject: true,
    }),
    { phase: "done", replay: false, concealMainGui: false },
  );
});

test("onboarding splits cleanly into 3 Getting Started cards and 9 contextual tips covering all 12 steps", () => {
  assert.deepEqual([...gettingStartedStepIds], [
    "welcome",
    "explore-shelves",
    "create-board",
  ]);
  assert.equal(gettingStartedSteps.length, 3);
  assert.deepEqual([...contextualTutorialStepIds], [
    "topics-carousel",
    "search-filters",
    "source-details",
    "saved-library",
    "source-board",
    "planning-flow",
    "creative-projects",
    "export-portable",
    "signin-sync",
  ]);
  assert.equal(gettingStartedStepIds.length + contextualTutorialStepIds.length, onboardingSteps.length);
  for (const step of onboardingSteps) {
    assert.ok(step.title.trim().length > 5);
    assert.ok(step.summary.trim().length > 20);
    assert.ok(step.detail.trim().length > 15);
    assert.ok(step.staticCaption.trim().length > 15);
  }
  const explore = gettingStartedSteps.find((step) => step.id === "explore-shelves");
  assert.ok(explore);
  assert.match(explore.detail, /opens on Explore/i);
  assert.doesNotMatch(explore.detail, /Click Explore in the left menu/);
});

test("contextual tips fire once each, queue without stacking, reset cleanly, and show nothing when storage fails", () => {
  assert.equal(tutorialSeenStorageKey, "opensorts-tutorial-seen-v1");

  const storage = createMemoryStorage();
  const initial = readTutorialSeen(storage);
  assert.equal(initial.available, true);
  assert.deepEqual(initial.seen, {});

  // Queue two tips: first becomes active, second waits in queue (never stacks)
  let q = enqueueTutorialTip({ active: null, queue: [] }, "search-filters", initial.seen, true);
  assert.deepEqual(q, { active: "search-filters", queue: [] });
  q = enqueueTutorialTip(q, "topics-carousel", initial.seen, true);
  assert.deepEqual(q, { active: "search-filters", queue: ["topics-carousel"] });
  // Duplicate trigger does not re-queue
  q = enqueueTutorialTip(q, "topics-carousel", initial.seen, true);
  assert.deepEqual(q, { active: "search-filters", queue: ["topics-carousel"] });

  // Dismissing marks seen and promotes next queued tip
  const afterFirst = markTutorialSeen("search-filters", storage);
  assert.equal(afterFirst.seen["search-filters"], true);
  q = dismissActiveTutorialTip(q);
  assert.deepEqual(q, { active: "topics-carousel", queue: [] });

  // Already-seen tip never fires a second time
  const retry = enqueueTutorialTip({ active: null, queue: [] }, "search-filters", afterFirst.seen, true);
  assert.deepEqual(retry, { active: null, queue: [] });

  // Reset clears opensorts-tutorial-seen-v1 so tips can replay
  assert.equal(resetTutorialSeen(storage), true);
  assert.deepEqual(readTutorialSeen(storage).seen, {});

  // Storage failure -> available: false -> shows no tips
  const broken = readTutorialSeen(createBrokenStorage());
  assert.equal(broken.available, false);
  const blocked = enqueueTutorialTip({ active: null, queue: [] }, "source-board", broken.seen, broken.available);
  assert.deepEqual(blocked, { active: null, queue: [] });
});

test("wordmark letters arrive from all four edges in shuffled order before the fade", () => {
  const ordered = createSplashWordmark(() => 0);
  let seed = 1;
  const shuffled = createSplashWordmark(
    () => (seed = (seed * 48271) % 2147483647) / 2147483647,
  );

  assert.equal(shuffled.map(({ char }) => char).join(""), "OpenSorts");
  assert.notDeepEqual(
    shuffled.map(({ delay }) => delay),
    ordered.map(({ delay }) => delay),
  );
  const edges = new Set(
    shuffled.flatMap(({ x, y }) =>
      [x, y].filter((offset) => Math.abs(parseInt(offset, 10)) === 110),
    ),
  );
  assert.deepEqual(edges, new Set(["-110vh", "110vh", "-110vw", "110vw"]));
  assert.ok(
    shuffled.every(
      ({ delay }) => delay + splashLetterTravelMs < splashTiming.fadeStartMs,
    ),
  );
  assert.equal(
    splashTiming.totalMs - splashTiming.fadeStartMs,
    splashTiming.fadeMs,
  );
});

test("splash beats sequence cleanly and reduced-motion rules disable splash and tutorial modal animations", () => {
  assert.ok(
    splashTiming.outerStartMs + splashTiming.outerDurationMs <=
      splashTiming.innerStartMs,
  );
  assert.ok(
    splashTiming.innerStartMs + splashTiming.innerDurationMs <=
      splashTiming.sparkStartMs,
  );

  const css = fs.readFileSync(
    path.resolve(import.meta.dirname, "../app/globals.css"),
    "utf8",
  );
  assert.match(
    css,
    /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?:not\(\.startup-splash\[data-replay="true"\]\)/,
  );
  assert.match(
    css,
    /\.tutorial-tip-backdrop,\s*\.tutorial-tip-dialog\s*\{\s*animation:\s*none\s*!important;/,
  );
});
