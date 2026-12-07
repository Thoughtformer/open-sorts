import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  onboardingStorageKey,
  resolveInitialIntroFlow,
  shouldCoverOnInitialLoad,
  splashTiming,
  createSplashWordmark,
  splashLetterTravelMs,
} from "../lib/startup-splash.ts";
import { onboardingSteps } from "../lib/onboarding-steps.ts";

test("initial cover and intro flow land straight into the app without blocking first-visit guide, while keeping explicit replay", () => {
  // First visit, normal motion: start covered, play splash, fade straight into app (no blocking modal)
  assert.equal(
    shouldCoverOnInitialLoad({
      replay: false,
      reducedMotion: false,
      onboardingDone: false,
    }),
    true,
  );
  assert.deepEqual(
    resolveInitialIntroFlow({
      replay: false,
      reducedMotion: false,
      onboardingDone: false,
    }),
    { phase: "splash-to-app", replay: false, concealMainGui: false },
  );

  // First visit, reduced motion: land directly in the app with zero delay or blocking modal
  assert.equal(
    shouldCoverOnInitialLoad({
      replay: false,
      reducedMotion: true,
      onboardingDone: false,
    }),
    false,
  );
  assert.deepEqual(
    resolveInitialIntroFlow({
      replay: false,
      reducedMotion: true,
      onboardingDone: false,
    }),
    { phase: "done", replay: false, concealMainGui: false },
  );

  // Subsequent full visit / reload, normal motion: play splash then fade straight to GUI
  assert.equal(
    shouldCoverOnInitialLoad({
      replay: false,
      reducedMotion: false,
      onboardingDone: true,
    }),
    true,
  );
  assert.deepEqual(
    resolveInitialIntroFlow({
      replay: false,
      reducedMotion: false,
      onboardingDone: true,
    }),
    { phase: "splash-to-app", replay: false, concealMainGui: false },
  );

  // Subsequent full visit / reload, reduced motion: go straight to GUI with zero delay/flash
  assert.equal(
    shouldCoverOnInitialLoad({
      replay: false,
      reducedMotion: true,
      onboardingDone: true,
    }),
    false,
  );
  assert.deepEqual(
    resolveInitialIntroFlow({
      replay: false,
      reducedMotion: true,
      onboardingDone: true,
    }),
    { phase: "done", replay: false, concealMainGui: false },
  );

  // Explicit ?intro=replay plays splash + full guide on demand
  assert.equal(
    shouldCoverOnInitialLoad({
      replay: true,
      reducedMotion: true,
      onboardingDone: true,
    }),
    true,
  );
  assert.deepEqual(
    resolveInitialIntroFlow({
      replay: true,
      reducedMotion: false,
      onboardingDone: true,
    }),
    { phase: "splash-to-guide", replay: true, concealMainGui: true },
  );

  assert.equal(onboardingStorageKey, "open-sorts.onboarding.v3");
});

test("onboarding guide covers what/why and every shipped OpenSorts feature in its own concise step", () => {
  const ids = onboardingSteps.map((s) => s.id);
  assert.deepEqual(ids, [
    "welcome",
    "explore-shelves",
    "topics-carousel",
    "search-filters",
    "source-details",
    "saved-library",
    "create-board",
    "source-board",
    "planning-flow",
    "creative-projects",
    "export-portable",
    "signin-sync",
  ]);
  for (const step of onboardingSteps) {
    assert.ok(step.title.trim().length > 5);
    assert.ok(step.summary.trim().length > 20);
    assert.ok(step.detail.trim().length > 15);
    assert.ok(step.staticCaption.trim().length > 15);
  }
  const cp = onboardingSteps.find((s) => s.id === "creative-projects")!;
  assert.match(cp.detail, /never changes GitHub or GitLab visibility/i);
  assert.match(cp.detail, /verified public repo/i);
  assert.match(cp.detail, /local uploads stay private/i);
  // Plain-language phrases & term definitions for non-technical beginners; no "What it is — and why" framing
  const welcome = onboardingSteps[0];
  assert.doesNotMatch(welcome.title, /what .*is|and why/i);
  const allText = onboardingSteps.map((s) => `${s.summary} ${s.detail}`).join(" ");
  assert.match(allText, /project link/i);
  assert.match(allText, /save for later/i);
  assert.match(allText, /download a project brief/i);
  // Seamless onboarding backdrop: no radial-gradient on .onboarding-overlay
  const css = fs.readFileSync(
    path.resolve(import.meta.dirname, "../app/globals.css"),
    "utf8",
  );
  const overlayRule = css.match(/\.onboarding-overlay\s*\{[^}]*\}/)?.[0] ?? "";
  assert.doesNotMatch(overlayRule, /radial-gradient/);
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

test("splash beats sequence cleanly (outer fade -> clockwise inner trace -> star overshoot -> letters) and reduced-motion rules preserve replay + static guide demos", () => {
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
    /\.startup-splash:not\(\[data-replay="true"\]\)\s*\{\s*display:\s*none\s*!important;/,
  );
  assert.match(css, /\.og-cursor\s*\{\s*display:\s*none\s*!important;/);
});
