import { test } from "node:test";
import assert from "node:assert/strict";
import {
  SOURCE_ROLE_LABELS,
  addBoardNote,
  allProjects,
  createSeparateIdea,
  deleteCreativeProject,
  initialState,
  matchesPrivateSearch,
  mergeWorkspaceStatesDetailed,
  readState,
  saveCreativeProject,
  setSavedProjectNote,
  toggleRelatedCreativeProject,
  updateBoardDetails,
} from "../lib/workspace.ts";
import { curatedCatalog, findCatalogProjectBySource, findCuratedProjects } from "../lib/catalog.ts";
import { verifiedProjectVisuals } from "../lib/verified-visuals.ts";
import {
  buildCreativeProjectBrief,
  buildCreativeProjectResumeBrief,
  buildWorkspaceBrief,
  buildWorkspaceResumeBrief,
} from "../lib/workspace-handoff.ts";
import {
  CONTEXTUAL_TIPS,
  CONTEXTUAL_TIP_ORDER,
  SOURCE_BOARD_INTRO_COPY,
  parseDismissedTips,
  serializeDismissedTips,
} from "../lib/contextual-tips.ts";
import {
  buildSubmissionAttribution,
  sanitizeProfileSettings,
  validateSafeHttpsImageUrl,
} from "../lib/profile-settings.ts";
import {
  buildRepoShareTargets,
  exploreProjectHref,
  isPrivateOrLanOrigin,
  X_MAX_CHARS,
  X_SAFE_MAX_LITERAL_CHARS,
} from "../lib/share-links.ts";
import { onboardingSteps } from "../lib/onboarding-steps.ts";

test("savedNotes round-trip through storage, stay backward-compatible with legacy boards, and merge cleanly across devices", () => {
  // Legacy state without savedNotes never triggers recovery
  const legacyRaw = JSON.stringify({
    version: 2,
    selected: ["wled"],
    saved: ["wled"],
    messages: [],
    projects: [],
  });
  const legacyRestored = readState(legacyRaw);
  assert.equal(legacyRestored.recovered, false);
  assert.equal(legacyRestored.state.savedNotes, undefined);

  // Add optional why-note and role tag
  const base = setSavedProjectNote(
    { ...initialState, saved: ["wled", "immich"] },
    "wled",
    { why: "Ambient desk strip animations on ESP32", role: "starting-point" },
    "2026-11-29T01:00:00.000Z",
  );
  const restored = readState(JSON.stringify(base));
  assert.equal(restored.recovered, false);
  assert.equal(
    restored.state.savedNotes?.wled?.why,
    "Ambient desk strip animations on ESP32",
  );
  assert.equal(restored.state.savedNotes?.wled?.role, "starting-point");

  // 3-way merge: Device A updates wled note, Device B adds immich note -> both preserved
  const local = setSavedProjectNote(
    base,
    "wled",
    { why: "Ambient desk strip animations + sunrise fade", role: "starting-point" },
    "2026-11-29T02:00:00.000Z",
  );
  const cloud = setSavedProjectNote(
    base,
    "immich",
    { why: "Inspiration for fast mobile photo timeline", role: "inspiration" },
    "2026-11-29T02:05:00.000Z",
  );
  const merged = mergeWorkspaceStatesDetailed(local, cloud, base);
  assert.equal(merged.ok, true);
  assert.equal(
    merged.state.savedNotes?.wled?.why,
    "Ambient desk strip animations + sunrise fade",
  );
  assert.equal(
    merged.state.savedNotes?.immich?.why,
    "Inspiration for fast mobile photo timeline",
  );
  assert.equal(merged.state.savedNotes?.immich?.role, "inspiration");

  // Deleting a note on one device is honored against baseline
  const clearedCloud = setSavedProjectNote(
    base,
    "wled",
    { why: "", role: null },
    "2026-11-29T02:10:00.000Z",
  );
  const mergedDelete = mergeWorkspaceStatesDetailed(base, clearedCloud, base);
  assert.equal(mergedDelete.state.savedNotes?.wled, undefined);
});

test("partial-memory private search finds saved sources and projects from rough words without remembering exact repo names", () => {
  assert.equal(
    matchesPrivateSearch("sunrise desk", [
      "WLED",
      "Ambient desk strip animations + sunrise fade",
      SOURCE_ROLE_LABELS["starting-point"],
    ]),
    true,
  );
  assert.equal(
    matchesPrivateSearch("starting point", [
      "WLED",
      SOURCE_ROLE_LABELS["starting-point"],
    ]),
    true,
  );
  assert.equal(
    matchesPrivateSearch("offline hiking trail", [
      "Weekend gear organizer",
      "Keep GPX trails working completely offline during hiking trips",
    ]),
    true,
  );
  assert.equal(
    matchesPrivateSearch("kubernetes cluster", [
      "Weekend gear organizer",
      "Keep GPX trails working completely offline during hiking trips",
    ]),
    false,
  );
});

test("portable agent brief handles sparse notes, mature plans, multi-source boards, and optional research cleanly", () => {
  // 1) Sparse note + 1 source with why-note & role, zero goals/milestones/guidelines
  let sparse = addBoardNote(
    { ...initialState, selected: ["wled"], saved: ["wled"] },
    "Build a calm morning wake-up light controller that works offline on my phone.",
    "2026-11-29T03:00:00.000Z",
  );
  sparse = setSavedProjectNote(sparse, "wled", {
    why: "Already supports ESP32 LED strips and JSON presets",
    role: "starting-point",
  });
  const sparseBrief = buildWorkspaceBrief(sparse, allProjects(sparse));
  assert.match(sparseBrief, /calm morning wake-up light controller/);
  assert.match(sparseBrief, /- Role: Starting point/);
  assert.match(
    sparseBrief,
    /- Why included: Already supports ESP32 LED strips and JSON presets/,
  );
  assert.match(sparseBrief, /## Open decisions & current scope/);
  assert.match(sparseBrief, /Goals and milestones are not formalized yet/);
  assert.match(sparseBrief, /Technical constraints, stack preferences/);
  // No empty boilerplate sections
  assert.doesNotMatch(sparseBrief, /## Goals\n/);
  assert.doesNotMatch(sparseBrief, /## Milestones\n/);
  assert.doesNotMatch(sparseBrief, /## Requested Research\n/);

  // 2) Mature multi-source plan + optional research exported from Creative Project
  let mature = addBoardNote(
    { ...initialState, selected: ["wled", "homeassistant"], saved: ["wled", "homeassistant"] },
    "Combine local LED presets with quiet bedtime room automation.",
    "2026-11-29T03:10:00.000Z",
  );
  mature = setSavedProjectNote(mature, "homeassistant", {
    why: "Reference for local-only room schedules",
    role: "design-reference",
  });
  mature = updateBoardDetails(mature, {
    title: "Quiet Room Light",
    guidelines: "Local LAN only; zero cloud telemetry.",
    goals: [
      { id: "g1", text: "Fade warm amber over 20 minutes", done: false, createdAt: "2026-11-29T03:12:00.000Z" },
    ],
    requestedResearch: [
      { id: "r1", prompt: "Compare WLED UDP sync vs MQTT latency on local Wi-Fi.", createdAt: "2026-11-29T03:13:00.000Z" },
    ],
    instructAgentToBegin: true,
  });
  const saved = saveCreativeProject(mature);
  const matureBrief = buildCreativeProjectBrief(
    saved.project,
    allProjects(saved.state),
    saved.state.savedNotes,
  );
  assert.match(matureBrief, /# OpenSorts source board export — Quiet Room Light/);
  assert.match(matureBrief, /- Role: Design reference/);
  assert.match(matureBrief, /- Why included: Reference for local-only room schedules/);
  assert.match(matureBrief, /Multiple source projects are listed/);
  assert.match(matureBrief, /## Requested Research/);
  assert.match(matureBrief, /Compare WLED UDP sync vs MQTT latency/);
  assert.doesNotMatch(matureBrief, /Goals and milestones are not formalized yet/);
});

test("contextual tips serialize, parse, and validate all 10 per-feature tip definitions", () => {
  const keys = Object.keys(CONTEXTUAL_TIPS);
  assert.deepEqual(keys.sort(), [
    "board-intro",
    "board-jot",
    "board-plan",
    "connect-repo",
    "explore-intro",
    "explore-save",
    "export-open",
    "licensing-details",
    "saved-intro",
    "sync-open",
  ]);
  const raw = serializeDismissedTips(["explore-save", "board-jot", "explore-save"]);
  const parsed = parseDismissedTips(raw);
  assert.deepEqual([...parsed].sort(), ["board-jot", "explore-save"]);
  // Corrupt or unknown values are ignored safely
  assert.equal(parseDismissedTips("{not-json").size, 0);
  assert.deepEqual(
    [...parseDismissedTips(JSON.stringify(["unknown-tip", "export-open"]))],
    ["export-open"],
  );
});

test("Copy resume brief builds from existing export fields, keeps why & next action optional, and surfaces absent context as open questions", () => {
  // Case A: Sparse draft with NO why-note, NO goals/milestones (no next action), NO constraints
  const sparse = addBoardNote(
    { ...initialState, selected: ["wled"] },
    "Paused halfway through checking ESP32 Wi-Fi reconnect behavior.",
    "2026-11-29T04:00:00.000Z",
  );
  const sparseResume = buildWorkspaceResumeBrief(sparse, allProjects(sparse));
  assert.match(sparseResume, /# Resume brief — OpenSorts board/);
  assert.match(sparseResume, /## Recorded current state/);
  assert.match(sparseResume, /Paused halfway through checking ESP32 Wi-Fi reconnect behavior/);
  assert.match(sparseResume, /## One next action/);
  assert.match(sparseResume, /Open — no next action recorded yet/);
  assert.match(sparseResume, /## Selected sources/);
  assert.match(sparseResume, /\*\*WLED\*\*/);
  assert.match(sparseResume, /## Open questions \(not decided yet\)/);
  assert.match(sparseResume, /Next concrete action is not recorded/);
  assert.match(sparseResume, /Technical constraints, stack, and non-goals are open/);
  assert.match(sparseResume, /Treat any screenshots or visual links as optional references, not authorization to copy a design/);
  assert.doesNotMatch(sparseResume, /## Constraints & preferences/);

  // Case B: Paused Creative Project WITH a known unchecked milestone + constraints + optional why-note
  let paused = addBoardNote(
    { ...initialState, selected: ["wled"] },
    "Basic amber sunrise preset works on bench strip.",
    "2026-11-29T04:05:00.000Z",
  );
  paused = setSavedProjectNote(paused, "wled", {
    why: "Use JSON preset API without flashing custom firmware",
    role: "starting-point",
  });
  paused = updateBoardDetails(paused, {
    title: "Bench Sunrise Strip",
    guidelines: "Local LAN only; no cloud dependencies.",
    milestones: [
      { id: "m1", text: "Wire bench ESP32", done: true, createdAt: "2026-11-29T04:01:00.000Z" },
      { id: "m2", text: "Test 15-minute amber ramp timer", note: "Verify fade smoothness", done: false, createdAt: "2026-11-29T04:06:00.000Z" },
    ],
  });
  const saved = saveCreativeProject(paused);
  const resume = buildCreativeProjectResumeBrief(
    saved.project,
    allProjects(saved.state),
    saved.state.savedNotes,
  );
  assert.match(resume, /# Resume brief — Bench Sunrise Strip/);
  assert.match(resume, /Snapshot: .*rev 1/);
  assert.match(resume, /Recorded progress: Milestones 1\/2/);
  assert.match(resume, /- Test 15-minute amber ramp timer — Verify fade smoothness/);
  assert.match(resume, /## Constraints & preferences/);
  assert.match(resume, /Local LAN only; no cloud dependencies/);
  assert.match(resume, /role: Starting point; why: Use JSON preset API without flashing custom firmware/);
  assert.doesNotMatch(resume, /Next concrete action is not recorded/);
});

test("Save as separate idea captures a tangent without switching boards, links bidirectionally, and exports related titles without leaking private notes", () => {
  let state = addBoardNote(
    { ...initialState, selected: ["wled"] },
    "Main idea: ambient sunrise lamp for bedroom.",
    "2026-11-29T05:00:00.000Z",
  );
  state = updateBoardDetails(state, { title: "Sunrise Lamp" });
  const savedMain = saveCreativeProject(state);
  assert.equal(savedMain.limitExceeded, undefined);

  // Capture tangent while staying on Sunrise Lamp!
  const tangent = createSeparateIdea(savedMain.state, {
    title: "Solar Battery Backup",
    note: "Secret tangent note: test LiFePO4 battery pack for camping lantern.",
    linkToCurrent: true,
  });
  assert.equal(tangent.limitExceeded, undefined);
  assert.equal(tangent.linkedBack, true);
  // Active board stays on Sunrise Lamp untouched
  assert.equal(tangent.state.board?.linkedProjectId, savedMain.project.id);
  assert.equal(tangent.state.board?.title, "Sunrise Lamp");
  assert.deepEqual(tangent.state.selected, ["wled"]);
  assert.ok(tangent.state.board?.relatedProjectIds?.includes(tangent.project.id));
  assert.ok(tangent.project.relatedProjectIds?.includes(savedMain.project.id));

  // Round-trip through readState preserves relatedProjectIds cleanly
  const restored = readState(JSON.stringify(tangent.state));
  assert.equal(restored.recovered, false);
  assert.deepEqual(
    restored.state.board?.relatedProjectIds,
    [tangent.project.id],
  );

  // Export brief includes ONLY related title — NEVER leaks private note from tangent board!
  const mainBrief = buildWorkspaceBrief(restored.state, allProjects(restored.state));
  assert.match(mainBrief, /## Related ideas \(titles only — private notes kept separate\)/);
  assert.match(mainBrief, /- Solar Battery Backup/);
  assert.doesNotMatch(mainBrief, /Secret tangent note/);
  assert.doesNotMatch(mainBrief, /LiFePO4/);

  const mainResume = buildWorkspaceResumeBrief(
    restored.state,
    allProjects(restored.state),
  );
  assert.match(mainResume, /## Related ideas \(titles only\)/);
  assert.match(mainResume, /- Solar Battery Backup/);
  assert.doesNotMatch(mainResume, /Secret tangent note/);

  // Toggle unlink + relink works cleanly, and deleting tangent prunes dead link
  const unlinked = toggleRelatedCreativeProject(
    restored.state,
    savedMain.project.id,
    tangent.project.id,
  );
  assert.equal(unlinked.board?.relatedProjectIds, undefined);

  const relinked = toggleRelatedCreativeProject(
    unlinked,
    savedMain.project.id,
    tangent.project.id,
  );
  assert.deepEqual(relinked.board?.relatedProjectIds, [tangent.project.id]);

  const afterDelete = deleteCreativeProject(relinked, tangent.project.id);
  assert.equal(afterDelete.board?.relatedProjectIds, undefined);
  assert.equal(afterDelete.creativeProjects?.length, 1);
  assert.equal(afterDelete.creativeProjects?.[0]?.relatedProjectIds, undefined);
});

test("expanded keyword bank handles unseen colors, ambiguity, typo normalization, stemming, and honest unsupported console gaps", () => {
  // Unseen colors generalize to genuine color tools
  for (const color of ["chartreuse", "crimson", "lavender"]) {
    const names = findCuratedProjects(color).slice(0, 3).map((p) => p.name);
    assert.ok(names.includes("Gpick") || names.includes("pastel"), `Expected color tool for ${color}, got ${names}`);
  }

  // Printing vs 3D Printing vs Screen Printing disambiguation
  const printTop = findCuratedProjects("Printing").slice(0, 3).map((p) => p.name);
  assert.equal(printTop[0], "CUPS (OpenPrinting)");
  const print3dTop = findCuratedProjects("3D Printing").slice(0, 3).map((p) => p.name);
  assert.ok(print3dTop.includes("PrusaSlicer") && print3dTop.includes("OrcaSlicer"));
  const screenPrintTop = findCuratedProjects("Screen Printing").slice(0, 3).map((p) => p.name);
  assert.ok(screenPrintTop.includes("Inkscape"));

  // Space science vs unrelated disk space
  const spaceTop = findCuratedProjects("Space").slice(0, 3).map((p) => p.name);
  assert.ok(spaceTop.includes("Stellarium") || spaceTop.includes("Celestia"));

  // Typo & punctuation variants
  assert.ok(findCuratedProjects("Hamm Radio").some((p) => p.name === "CHIRP"));
  assert.ok(findCuratedProjects("Walkie Talkie(s)").some((p) => p.name === "CHIRP"));
  assert.ok(findCuratedProjects("D&D").some((p) => p.name === "MapTool"));

  // Holdout stem fix + competitor additions: "screen recorder" returns genuine screen recorders (not Inkscape)
  const screenRecAll = findCuratedProjects("screen recorder").map((p) => p.name);
  const screenRecTop = screenRecAll.slice(0, 3);
  assert.ok(
    screenRecTop.includes("OBS Studio") || screenRecTop.includes("ShareX") || screenRecTop.includes("ScreenToGif"),
    `Expected screen recorder in top 3, got ${screenRecTop.join(", ")}`,
  );
  assert.ok(screenRecAll.includes("ScreenToGif"), `Expected ScreenToGif via stemming, got ${screenRecAll.join(", ")}`);
  assert.ok(!screenRecTop.includes("Inkscape"), `Inkscape must not pollute "screen recorder" top 3`);

  // Honest unsupported console gaps return empty instead of unrelated padding
  assert.deepEqual(findCuratedProjects("PS5"), []);
  assert.deepEqual(findCuratedProjects("XBOX ONE"), []);
  assert.deepEqual(findCuratedProjects("XBOX ONE S"), []);

  // Individual contextual tip order covers all 10 topics (including first-visit intros & licensing details)
  assert.equal(CONTEXTUAL_TIP_ORDER.length, 10);
  assert.ok(CONTEXTUAL_TIP_ORDER.includes("board-intro"));
  assert.ok(CONTEXTUAL_TIP_ORDER.includes("explore-intro"));
  assert.ok(CONTEXTUAL_TIP_ORDER.includes("saved-intro"));
  assert.ok(CONTEXTUAL_TIP_ORDER.includes("connect-repo"));
  assert.ok(CONTEXTUAL_TIP_ORDER.includes("licensing-details"));
  assert.equal(
    CONTEXTUAL_TIPS["board-intro"].body,
    "Save and organize open-source projects. Create your own ideas. Take notes. Export for your agent when you're ready to start working on a project idea.",
  );
  const boardStep = onboardingSteps.find((s) => s.id === "source-board");
  assert.equal(boardStep?.summary, SOURCE_BOARD_INTRO_COPY);
});

test("verified first-screen project visuals retain clean https URLs, upstream attribution, and upgrade tiny/header placeholders", () => {
  const entries = Object.entries(verifiedProjectVisuals);
  assert.ok(entries.length >= 45);
  for (const [repo, visual] of entries) {
    assert.match(visual.url, /^https:\/\//, `${repo} url must be https`);
    assert.doesNotMatch(visual.url, /&amp;/, `${repo} url must not contain HTML entities`);
    assert.match(visual.creditUrl, /^https:\/\//, `${repo} must retain upstream creditUrl`);
    assert.ok(visual.creditLabel && visual.creditLabel.length > 5, `${repo} must have creditLabel`);
    assert.equal(visual.kind, "screenshot", `${repo} should be a verified screenshot`);
  }

  const byRepo = new Map(curatedCatalog.map((p) => [p.repo.toLowerCase(), p]));
  assert.match(byRepo.get("yomidevs/yomitan")?.thumbnail?.url ?? "", /ss-terms\.png$/);
  assert.match(byRepo.get("futsch1/medtimer")?.thumbnail?.url ?? "", /phoneScreenshots\/1\.png$/);
  assert.match(byRepo.get("gathin23/cleanyourtv")?.thumbnail?.url ?? "", /screenshot\.jpg$/);
  assert.match(byRepo.get("hargata/lubelog")?.thumbnail?.url ?? "", /dashboard\.webp$/);
  assert.match(byRepo.get("farmos/farmos")?.thumbnail?.url ?? "", /screenshot\.png$/);
  assert.match(byRepo.get("organicmaps/organicmaps")?.thumbnail?.url ?? "", /organicmaps\.app\/images\/screenshots\/.+\.jpg$/);
  assert.doesNotMatch(byRepo.get("polyhaven.com")?.thumbnail?.url ?? "", /&amp;/);
  // Stable cover + optional lightweight real workflow demo on SageMath
  const sage = byRepo.get("sagemath/sage");
  assert.match(sage?.thumbnail?.url ?? "", /graphics-region_plot\.png$/);
  assert.match(sage?.thumbnail?.demoUrl ?? "", /interact_ani_sage\.gif$/);
});

test("competitor-benchmarked ranking suppresses generic-noun bleed and surfaces verified workflow additions", () => {
  // Multi-word queries must not admit off-topic matches solely on generic head nouns
  const obd = findCuratedProjects("OBD2 scanner").map((p) => p.name);
  assert.ok(obd.includes("AndrOBD"));
  assert.ok(!obd.includes("NAPS2"), `Document scanner NAPS2 must not bleed into OBD2 scanner: ${obd.join(", ")}`);

  const pw = findCuratedProjects("password manager").map((p) => p.name);
  assert.ok(pw.includes("Vaultwarden") && pw.includes("KeePassXC"));
  assert.ok(!pw.includes("tmux") && !pw.includes("Zellij"), `Terminal multiplexers must not bleed into password manager: ${pw.join(", ")}`);

  const habits = findCuratedProjects("habit tracker").map((p) => p.name);
  assert.ok(habits.includes("BeaverHabits") && habits.includes("Loop Habit Tracker"));
  assert.ok(!habits.includes("LubeLogger") && !habits.includes("Traccar"), `Unrelated trackers must not bleed into habit tracker: ${habits.join(", ")}`);

  const ebooks = findCuratedProjects("ebook reader").slice(0, 3).map((p) => p.name);
  assert.ok(ebooks.includes("KOReader") && ebooks.includes("Foliate") && ebooks.includes("Calibre"));
  assert.ok(!ebooks.includes("NVDA"), `Screen reader NVDA must not bleed into ebook reader`);

  const invoice = findCuratedProjects("invoice generator").slice(0, 3).map((p) => p.name);
  assert.ok(invoice.includes("InvoiceShelf") && invoice.includes("invoice (CLI)"));
  assert.ok(!invoice.includes("Gpick") && !invoice.includes("Boxes.py"), `Unrelated generators must not pollute invoice generator`);

  // Android TV launcher ranks actual launchers ahead of screensavers
  const tvTop = findCuratedProjects("Android TV launcher").slice(0, 3).map((p) => p.name);
  assert.ok(tvTop.includes("CleanYourTV") && tvTop.includes("Aerial TV") && tvTop.includes("FLauncher"));

  // Competitor additions: woodworking, podcast, photo backup, board game collection
  const wood = findCuratedProjects("woodworking").slice(0, 3).map((p) => p.name);
  assert.ok(wood.includes("FreeCAD Woodworking") && wood.includes("OpenCutList"));

  const pod = findCuratedProjects("podcast").slice(0, 3).map((p) => p.name);
  assert.ok(pod.includes("AntennaPod") && pod.includes("PodFetch"));

  const photoBackup = findCuratedProjects("photo backup").slice(0, 3).map((p) => p.name);
  assert.ok(photoBackup.includes("Immich"), `Immich must rank in top 3 for photo backup, got ${photoBackup.join(", ")}`);

  const boardGames = findCuratedProjects("board game collection").slice(0, 3).map((p) => p.name);
  assert.ok(boardGames.includes("Tellico"), `Tellico should rank in top 3 for board game collection`);
});

test("profile settings validate safe HTTPS image URLs and enforce private-by-default public submission attribution", () => {
  assert.equal(validateSafeHttpsImageUrl("https://example.com/avatar.png"), "https://example.com/avatar.png");
  assert.equal(validateSafeHttpsImageUrl(""), "");
  assert.equal(validateSafeHttpsImageUrl("http://example.com/a.png"), null);
  assert.equal(validateSafeHttpsImageUrl("https://localhost/a.png"), null);
  assert.equal(validateSafeHttpsImageUrl("https://192.168.1.5/a.png"), null);
  assert.equal(validateSafeHttpsImageUrl("javascript:alert(1)"), null);

  const privateProfile = sanitizeProfileSettings({
    displayName: "Ada Maker",
    bio: "Local hardware builder",
    avatarUrl: "https://example.com/ada.png",
    backgroundUrl: "https://example.com/bg.jpg",
    about: "Detailed private about text",
    visibility: "private",
  });
  const privAttr = buildSubmissionAttribution(privateProfile, "ada/widget");
  assert.equal(privAttr.profileVisibility, "private");
  assert.equal(privAttr.displayName, undefined);
  assert.equal(privAttr.avatarUrl, undefined);
  assert.equal(privAttr.bio, undefined);
  assert.match(privAttr.label, /Private profile/);

  const publicProfile = sanitizeProfileSettings({
    ...privateProfile,
    visibility: "public",
  });
  const pubAttr = buildSubmissionAttribution(publicProfile, "ada/widget");
  assert.equal(pubAttr.profileVisibility, "public");
  assert.equal(pubAttr.displayName, "Ada Maker");
  assert.equal(pubAttr.avatarUrl, "https://example.com/ada.png");
  assert.equal(pubAttr.bio, "Local hardware builder");
});

test("repo share link builder validates canonical HTTPS URLs and creates honest X, email, Discord, and Instagram payloads", () => {
  const targets = buildRepoShareTargets({
    name: "QGIS",
    repo: "qgis/QGIS",
    source: "https://github.com/qgis/QGIS",
    description: "Desktop GIS mapping and geospatial analysis.",
    appOrigin: "https://opensorts.example",
    coverUrl: "https://raw.githubusercontent.com/qgis/QGIS/main/screenshot.png",
  });
  assert.ok(targets);
  assert.equal(targets.canonicalUrl, "https://github.com/qgis/QGIS");
  assert.match(targets.xUrl, /^https:\/\/x\.com\/intent\/tweet\?/);
  assert.match(targets.mailtoUrl, /^mailto:\?subject=/);
  assert.equal(new URL(targets.shareUrl).pathname, "/share/github/qgis/QGIS");
  assert.equal(new URL(targets.shareUrl).search, "");
  assert.equal(
    new URL(`https://opensorts.pages.dev${exploreProjectHref(targets.canonicalUrl)}`).searchParams.get("project"),
    targets.canonicalUrl,
  );
  assert.equal(
    findCatalogProjectBySource("https://github.com/wled/WLED")?.repo.toLowerCase(),
    "wled/wled",
  );
  assert.equal(new URL(targets.shareImageUrl).pathname, "/share/github/qgis/QGIS.png");
  assert.ok(targets.discordCopyText.includes(targets.shareUrl));
  assert.ok(targets.instagramCopyText.includes(targets.shareUrl));

  assert.equal(
    buildRepoShareTargets({ name: "Bad", repo: "x/y", source: "javascript:alert(1)" }),
    null,
  );
});

test("LAN/local sharing uses the canonical public repo URL while hosted HTTPS origins share the OpenSorts /share link, staying safely under 280 chars without truncating links", () => {
  // Exact Dolphin Emulator catalog sample on multiple private LAN origins
  const lanOrigins = [
    "http://192.168.1.100:5173",
    "http://10.0.0.42:3000",
    "http://my-workstation-01.local:5173",
    "http://127.0.0.1:4294",
  ];
  for (const appOrigin of lanOrigins) {
    assert.equal(isPrivateOrLanOrigin(appOrigin), true, `Expected LAN origin: ${appOrigin}`);
    const dolphin = buildRepoShareTargets({
      name: "Dolphin Emulator",
      repo: "dolphin-emu/dolphin",
      source: "https://github.com/dolphin-emu/dolphin",
      description:
        "Mature open-source GameCube and Wii emulator with HD enhancements, netplay, and motion controller support.",
      appOrigin,
      coverUrl:
        "https://raw.githubusercontent.com/dolphin-emu/dolphin/master/Data/dolphin-emu.png",
    });
    assert.ok(dolphin);
    assert.equal(dolphin.isLanOrigin, true);

    // On LAN, outgoing share URLs use the canonical public repo URL (usable outside the LAN)
    assert.equal(dolphin.shareUrl, "https://github.com/dolphin-emu/dolphin");
    assert.equal(dolphin.xShareUrl, "https://github.com/dolphin-emu/dolphin");

    // X draft URL + text counted literally stays safely under 280 (no -13 / upgrade prompt)
    const parsedIntent = new URL(dolphin.xUrl);
    const intentText = parsedIntent.searchParams.get("text") ?? "";
    const intentUrl = intentText.split("\n")[0];
    const literalCombined = intentText;
    assert.equal(dolphin.xLiteralCharCount, literalCombined.length);
    assert.ok(
      literalCombined.length <= X_SAFE_MAX_LITERAL_CHARS && literalCombined.length < X_MAX_CHARS,
      `Dolphin X draft too long on ${appOrigin}: ${literalCombined.length} chars (${literalCombined})`,
    );

    // Long description omitted on LAN, canonical repo link intact & untruncated
    assert.ok(!intentText.includes("GameCube and Wii emulator"), "Long description should be omitted on LAN");
    assert.equal(
      intentUrl,
      "https://github.com/dolphin-emu/dolphin",
      "LAN X share should send the canonical original repo URL",
    );
    assert.equal(parsedIntent.searchParams.get("url"), null);

    // Separate optional branded PNG download URL preserved locally with verified cover
    assert.equal(new URL(dolphin.shareImageUrl).origin, appOrigin);
    assert.equal(new URL(dolphin.shareImageUrl).pathname, "/share/image");
    assert.equal(
      new URL(dolphin.shareImageUrl).searchParams.get("source"),
      "https://github.com/dolphin-emu/dolphin",
    );
    assert.equal(
      new URL(dolphin.shareImageUrl).searchParams.get("cover"),
      "https://raw.githubusercontent.com/dolphin-emu/dolphin/master/Data/dolphin-emu.png",
    );
    assert.equal(dolphin.shareImageFilename, "opensorts-dolphin-emulator.png");
  }

  // Hosted HTTPS OpenSorts origin shares the OpenSorts /share project link
  const hostedDolphin = buildRepoShareTargets({
    name: "Dolphin Emulator",
    repo: "dolphin-emu/dolphin",
    source: "https://github.com/dolphin-emu/dolphin",
    description:
      "Mature open-source GameCube and Wii emulator with HD enhancements, netplay, and motion controller support.",
    appOrigin: "https://opensorts.example",
    coverUrl:
      "https://raw.githubusercontent.com/dolphin-emu/dolphin/master/Data/dolphin-emu.png",
  });
  assert.ok(hostedDolphin);
  assert.equal(hostedDolphin.isLanOrigin, false);
  assert.equal(new URL(hostedDolphin.shareUrl).origin, "https://opensorts.example");
  assert.equal(new URL(hostedDolphin.shareUrl).pathname, "/share/github/dolphin-emu/dolphin");
  assert.equal(
    (new URL(hostedDolphin.xUrl).searchParams.get("text") ?? "").split("\n")[0],
    hostedDolphin.xShareUrl,
  );
  assert.equal(new URL(hostedDolphin.xUrl).searchParams.get("url"), null);
  assert.equal(new URL(hostedDolphin.xShareUrl).origin, "https://opensorts.example");
  assert.equal(new URL(hostedDolphin.xShareUrl).pathname, "/share/github/dolphin-emu/dolphin");
  assert.ok(hostedDolphin.xLiteralCharCount <= X_SAFE_MAX_LITERAL_CHARS);

  // Stress test: long project name + long GitLab subgroup URL + long verified cover (both LAN & hosted)
  for (const appOrigin of ["http://192.168.178.240:5173", "https://opensorts.example"]) {
    const longSample = buildRepoShareTargets({
      name: "Super Comprehensive Cross-Platform Open-Source Geospatial Telemetry & Cartographic Analysis Workbench Suite",
      repo: "very-long-organization-namespace/sub-group-platform/open-source-geospatial-telemetry-workbench-suite",
      source:
        "https://gitlab.com/very-long-organization-namespace/sub-group-platform/open-source-geospatial-telemetry-workbench-suite",
      description:
        "An unusually long project description that explains mapping pipelines, offline tiles, sensor ingestion, and vector rendering in great detail.",
      appOrigin,
      coverUrl:
        "https://gitlab.com/very-long-organization-namespace/sub-group-platform/open-source-geospatial-telemetry-workbench-suite/-/raw/main/docs/screenshots/overview-dashboard-highres.png",
    });
    assert.ok(longSample);
    const longIntent = new URL(longSample.xUrl);
    const longText = longIntent.searchParams.get("text") ?? "";
    const longUrl = longText.split("\n")[0];
    const longLiteral = longText;
    assert.equal(longSample.xLiteralCharCount, longLiteral.length);
    assert.ok(
      longLiteral.length <= X_SAFE_MAX_LITERAL_CHARS && longLiteral.length < X_MAX_CHARS,
      `Long sample exceeded safe X literal limit on ${appOrigin}: ${longLiteral.length} chars`,
    );
    const expectedHosted = `${appOrigin}/share/gitlab/very-long-organization-namespace/sub-group-platform/open-source-geospatial-telemetry-workbench-suite`;
    if (isPrivateOrLanOrigin(appOrigin)) {
      assert.equal(longUrl, longSample.canonicalUrl, "LAN long sample sends exact canonical repo URL");
      assert.equal(
        new URL(longSample.shareImageUrl).searchParams.get("cover"),
        "https://gitlab.com/very-long-organization-namespace/sub-group-platform/open-source-geospatial-telemetry-workbench-suite/-/raw/main/docs/screenshots/overview-dashboard-highres.png",
      );
    } else {
      assert.ok(
        longUrl === expectedHosted || longUrl === longSample.canonicalUrl,
        `Hosted long sample link must never be truncated; got ${longUrl}`,
      );
      assert.equal(
        new URL(longSample.shareImageUrl).pathname,
        "/share/gitlab/very-long-organization-namespace/sub-group-platform/open-source-geospatial-telemetry-workbench-suite.png",
      );
    }
  }
  assert.equal(isPrivateOrLanOrigin("https://opensorts.example"), false);
});
