import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_CREATIVE_PROJECTS,
  MAX_SYNC_WORKSPACE_BYTES,
  addBoardNote,
  addMessage,
  allProjects,
  checkWorkspaceLimits,
  createBoardFromConnectedProject,
  createBoardFromDiscovery,
  createLibraryFolder,
  deleteCreativeProject,
  deleteLibraryFolder,
  groupLibraryItemsIntoFolder,
  hasUnsavedBoardChanges,
  initialState,
  linkOutcomeRepoToCreativeProject,
  mergeWorkspaceStates,
  mergeWorkspaceStatesDetailed,
  moveLibraryItemToFolder,
  normalizeLibraryLayout,
  prepareStateForCloudSync,
  readState,
  renameLibraryFolder,
  reopenCreativeProject,
  reorderLibraryFolders,
  reorderLibraryItems,
  saveCreativeProject,
  serializedWorkspaceBytes,
  setCreativeProjectPublishedState,
  setLibraryViewMode,
  switchCreativeProjectBoard,
  toggleLocalUpvote,
  updateBoardDetails,
  upsertBoardLicensingEntry,
  upsertConnectedProject,
  type ConnectedProject,
  type WorkspaceState,
} from "../lib/workspace.ts";
import { createLocalUuid, createPrefixedId } from "../lib/id.ts";
import { collectLikedProjects } from "../lib/workspace-extensions.ts";
import {
  buildLicenseReportEntry,
  formatBoardNoteLabel,
} from "../lib/licensing-report.ts";
import { catalog } from "../lib/catalog.ts";
import {
  buildCreativeProjectBrief,
  buildWorkspaceBrief,
} from "../lib/workspace-handoff.ts";
import {
  importForgeRepository,
  parseForgeRepoInput,
} from "../lib/connect-repo-server.ts";
import { sanitizeSharedCardPayload } from "../lib/shared-projects-server.ts";
import { buildCreativeProjectJourneyRecap } from "../lib/project-journey.ts";
import {
  createMemoryCommunityStore,
  getCommunityProjectDetails,
  publishCommunityProject,
  submitCommunityReview,
  toggleCommunityUpvote,
  unpublishCommunityProject,
} from "../lib/community-projects-server.ts";

test("board guidelines, goals, milestones, and opt-in Requested Research survive storage round-trip and export cleanly", () => {
  let state = addMessage(
    { ...initialState, selected: ["wled", "penpot"] },
    "Build a calm offline studio for LED scenes.",
  );
  state = updateBoardDetails(state, {
    title: "Calm LED Studio",
    guidelines: "Accessible dark/light contrast, zero bloat.",
    preferences: "Warm serif display headings with clean controls.",
    parameters: "Must work offline on mobile and desktop.",
    goals: [
      { id: "g1", text: "Support palette export", done: true, createdAt: "2026-11-27T00:00:00Z" },
      { id: "g2", text: "Add mobile touch controls", done: false, createdAt: "2026-11-27T00:00:00Z" },
    ],
    milestones: [
      { id: "m1", text: "M1: Local prototype", note: "This weekend", done: false, createdAt: "2026-11-27T00:00:00Z" },
    ],
    requestedResearch: [
      { id: "r1", prompt: "Compare WLED JSON API limits across ESP32 boards.", createdAt: "2026-11-27T00:00:00Z" },
    ],
    instructAgentToBegin: false,
  });

  const restored = readState(JSON.stringify(state));
  assert.equal(restored.recovered, false);
  assert.equal(restored.state.board?.title, "Calm LED Studio");
  assert.equal(restored.state.board?.goals?.length, 2);
  assert.equal(restored.state.board?.milestones?.length, 1);
  assert.equal(restored.state.board?.requestedResearch?.length, 1);

  const briefManual = buildWorkspaceBrief(restored.state, allProjects(restored.state));
  assert.match(briefManual, /# OpenSorts source board export — Calm LED Studio/);
  assert.match(briefManual, /### Guidelines/);
  assert.match(briefManual, /Progress: 1 of 2 completed/);
  assert.match(briefManual, /- \[x\] Support palette export/);
  assert.match(briefManual, /- \[ \] M1: Local prototype — This weekend/);
  assert.match(briefManual, /## Requested Research/);
  assert.match(briefManual, /user did not opt in to automatic agent initiation/);
  assert.match(briefManual, /Compare WLED JSON API limits/);

  const optedIn = updateBoardDetails(restored.state, { instructAgentToBegin: true });
  const briefAgent = buildWorkspaceBrief(optedIn, allProjects(optedIn));
  assert.match(
    briefAgent,
    /User opt-in instruction for receiving agent:.*begin or delegate these research requests/,
  );
});

test("Creative Projects save, resave in place without duplicating, reopen with dirty tracking, and export independently", () => {
  const state = updateBoardDetails(
    { ...initialState, selected: ["penpot"] },
    { title: "Vector Kit" },
  );
  const first = saveCreativeProject(state);
  assert.equal(first.updatedExisting, false);
  assert.equal(first.state.creativeProjects?.length, 1);
  assert.equal(hasUnsavedBoardChanges(first.state), false);

  // Edit and resave -> updates same ID in place (no duplicate!)
  const edited = updateBoardDetails(
    { ...first.state, selected: ["penpot", "blender"] },
    { guidelines: "Preserve SVG portability." },
  );
  assert.equal(hasUnsavedBoardChanges(edited), true);
  const resaved = saveCreativeProject(edited);
  assert.equal(resaved.updatedExisting, true);
  assert.equal(resaved.state.creativeProjects?.length, 1);
  assert.equal(resaved.project.id, first.project.id);
  assert.equal(resaved.project.revision, 2);
  assert.deepEqual(resaved.project.selected, ["penpot", "blender"]);

  // Save as new explicitly creates a second distinct project
  const forked = saveCreativeProject(resaved.state, {
    title: "Vector Kit v2",
    asNew: true,
  });
  assert.equal(forked.updatedExisting, false);
  assert.equal(forked.state.creativeProjects?.length, 2);

  // Reopen first project cleanly
  const reopened = reopenCreativeProject(forked.state, first.project.id);
  assert.equal(reopened.board?.linkedProjectId, first.project.id);
  assert.equal(reopened.board?.title, "Vector Kit");

  // Direct Creative Project export matches its selected sources
  const cpBrief = buildCreativeProjectBrief(
    resaved.project,
    allProjects(reopened),
  );
  assert.match(cpBrief, /> Penpot/);
  assert.match(cpBrief, /> Blender/);
  assert.match(cpBrief, /Preserve SVG portability/);

  // Deleting Creative Project leaves Saved Library untouched
  const afterDelete = deleteCreativeProject(
    { ...reopened, saved: ["penpot"] },
    first.project.id,
  );
  assert.deepEqual(afterDelete.saved, ["penpot"]);
  assert.equal(afterDelete.creativeProjects?.length, 1);
});

test("Saved Library supports grid/list modes, folders, reordering, drop-to-group, and safe folder deletion", () => {
  let state = { ...initialState, saved: ["wled", "penpot", "immich"] };
  state = setLibraryViewMode(state, "list");
  assert.equal(normalizeLibraryLayout(state).viewMode, "list");

  // + Add folder and move item into it
  const f1 = createLibraryFolder(state, "Design");
  assert.ok(f1.folderId);
  state = moveLibraryItemToFolder(f1.state, "penpot", f1.folderId);
  assert.deepEqual(
    normalizeLibraryLayout(state).folders.find((f) => f.id === f1.folderId)?.itemIds,
    ["penpot"],
  );
  assert.deepEqual(normalizeLibraryLayout(state).rootOrder, ["wled", "immich"]);

  // Drag one project onto another -> group into new named folder
  const grouped = groupLibraryItemsIntoFolder(state, "immich", "wled", "Home & Lights");
  assert.ok(grouped.folderId);
  state = grouped.state;
  assert.deepEqual(
    normalizeLibraryLayout(state).folders.find((f) => f.id === grouped.folderId)?.itemIds,
    ["wled", "immich"],
  );
  assert.deepEqual(normalizeLibraryLayout(state).rootOrder, []);

  // Reorder folders & items inside folder + rename folder
  state = reorderLibraryFolders(state, 1, 0);
  assert.equal(normalizeLibraryLayout(state).folderOrder[0], grouped.folderId);
  state = reorderLibraryItems(state, grouped.folderId!, 0, 1);
  assert.deepEqual(
    normalizeLibraryLayout(state).folders.find((f) => f.id === grouped.folderId)?.itemIds,
    ["immich", "wled"],
  );
  state = renameLibraryFolder(state, grouped.folderId!, "Smart Home");
  assert.equal(
    normalizeLibraryLayout(state).folders.find((f) => f.id === grouped.folderId)?.name,
    "Smart Home",
  );

  // Deleting a folder safely returns its saved projects to root
  state = deleteLibraryFolder(state, grouped.folderId!);
  assert.deepEqual(normalizeLibraryLayout(state).rootOrder, ["immich", "wled"]);
  assert.deepEqual(state.saved, ["wled", "penpot", "immich"]);

  // Round-trip through readState preserves layout
  const restored = readState(JSON.stringify(state));
  assert.equal(restored.recovered, false);
  assert.equal(restored.state.library?.viewMode, "list");
  assert.equal(restored.state.library?.folders.length, 1);
});

test("cross-device merge preserves diverged Creative Projects as conflict copies and cloud sync strips browser-local image blobs", () => {
  const base = saveCreativeProject(
    updateBoardDetails({ ...initialState, selected: ["wled"] }, { title: "Shared Board" }),
  ).state;

  const localEdit = saveCreativeProject(
    updateBoardDetails(base, { guidelines: "Phone guideline" }),
  ).state;
  const cloudEdit = saveCreativeProject(
    updateBoardDetails(base, { guidelines: "Desktop guideline" }),
  ).state;

  const merged = mergeWorkspaceStates(localEdit, cloudEdit);
  assert.equal(merged.creativeProjects?.length, 2);
  assert.ok(
    merged.creativeProjects?.some((cp) => cp.title.includes("(synced copy)")),
  );

  // Local IndexedDB image blobs are stripped before cloud sync
  const connected: ConnectedProject = {
    id: "connected:github:me/private-tool",
    name: "Private Tool",
    title: "Private Tool",
    description: "Owner summary",
    customDescription: "Owner summary",
    category: "Make Art & Design",
    art: "notes",
    repo: "me/private-tool",
    source: "https://github.com/me/private-tool",
    origin: "github",
    keywords: ["private"],
    possibilities: [],
    requirements: "Private repository.",
    license: null,
    connected: true,
    forgeVisibility: "private",
    opensortsSharing: "private",
    headerLocalBlobId: "local-img-12345678-abcd",
    additionalImages: [
      { id: "a1", localBlobId: "local-img-99999999-efgh", caption: "Local draft" },
      { id: "a2", url: "https://example.com/shot.png", caption: "Public diagram" },
    ],
    upstreamSnapshot: {
      repo: "me/private-tool",
      source: "https://github.com/me/private-tool",
      description: "Upstream desc",
      importedAt: "2026-11-27T00:00:00Z",
    },
  };
  const withConnected = upsertConnectedProject(initialState, connected, {
    addToBoard: true,
    addToLibrary: true,
  });
  const forCloud = prepareStateForCloudSync(withConnected);
  assert.equal(forCloud.connectedProjects?.[0].headerLocalBlobId, undefined);
  assert.equal(forCloud.connectedProjects?.[0].additionalImages?.length, 1);
  assert.equal(
    forCloud.connectedProjects?.[0].additionalImages?.[0].url,
    "https://example.com/shot.png",
  );

  // Markdown export honors private repo boundary (no private files or credentials)
  const brief = buildWorkspaceBrief(withConnected, allProjects(withConnected));
  assert.match(brief, /Upstream forge visibility: Private repository/);
  assert.match(brief, /OpenSorts sharing: Private to owner/);
  assert.doesNotMatch(brief, /local-img-/);
});

test("Connect Existing Project enforces forge validation, private repo read-only isolation, and strict public sharing allowlist", async () => {
  // Parser accepts valid GitHub & nested GitLab URLs and rejects unsafe hosts/credentials
  assert.equal(parseForgeRepoInput("https://github.com/user/demo")?.repo, "user/demo");
  assert.equal(
    parseForgeRepoInput("https://gitlab.com/org/sub/demo")?.origin,
    "gitlab",
  );
  assert.equal(parseForgeRepoInput("https://user:pass@github.com/a/b"), null);
  assert.equal(parseForgeRepoInput("http://github.com/a/b"), null);
  assert.equal(parseForgeRepoInput("https://evil.example/a/b"), null);

  // Private repo import uses token once and NEVER fetches raw README/images
  const requestedUrls: string[] = [];
  const privateImport = await importForgeRepository("https://github.com/owner/secret-app", {
    privateToken: "ghp_ephemeral_read_only_token",
    fetcher: (async (url: unknown, init?: RequestInit) => {
      requestedUrls.push(String(url));
      const auth = (init?.headers as Record<string, string>)?.Authorization;
      assert.equal(auth, "Bearer ghp_ephemeral_read_only_token");
      return new Response(
        JSON.stringify({
          name: "secret-app",
          full_name: "owner/secret-app",
          private: true,
          description: "Private internal prototype",
          default_branch: "main",
          license: null,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }) as typeof fetch,
  });
  assert.equal(privateImport.forgeVisibility, "private");
  assert.equal(privateImport.candidateImages.length, 0);
  assert.deepEqual(requestedUrls, ["https://api.github.com/repos/owner/secret-app"]);

  // Shared card allowlist blocks data:/blob: local uploads and strictly requires a public repo
  const blockedLocal = sanitizeSharedCardPayload({
    id: "connected:github:owner/public-app",
    name: "Public App",
    description: "Public card",
    category: "Make Art & Design",
    origin: "github",
    repo: "owner/public-app",
    forgeVisibility: "public",
    coverUrl: "blob:https://opensorts.local/1234",
  });
  assert.ok("error" in blockedLocal);

  const blockedPrivate = sanitizeSharedCardPayload({
    id: "connected:github:owner/secret-app",
    name: "Secret App",
    description: "Private repo cannot be published as a public OpenSorts card",
    category: "Make Art & Design",
    origin: "github",
    repo: "owner/secret-app",
    forgeVisibility: "private",
    privateToken: "should-never-appear",
  });
  assert.ok("error" in blockedPrivate);

  const allowedPublic = sanitizeSharedCardPayload({
    id: "cp-pub12345",
    name: "Public App",
    description: "Explicitly published card with verified public repo",
    category: "Make Art & Design",
    origin: "github",
    repo: "owner/public-app",
    forgeVisibility: "public",
    privateToken: "should-never-appear",
    messages: [{ text: "private brainstorm note should never appear" }],
  });
  assert.ok("card" in allowedPublic);
  assert.equal(allowedPublic.card.sourceUrl, "https://github.com/owner/public-app");
  assert.equal(allowedPublic.card.forgeVisibility, "public");
  assert.equal("privateToken" in allowedPublic.card, false);
  assert.equal("messages" in allowedPublic.card, false);
});

test("Change board only switches among existing boards created via Discovery or Upload/Connect and preserves A <-> B edits independently by project ID", () => {
  // Creation entry point 1: Discovery
  const boardA = createBoardFromDiscovery(initialState, catalog[0], "Board A (Discovery)");
  let state = addMessage(boardA.state, "Brainstorm note only for A");
  state = updateBoardDetails(state, {
    goals: [{ id: "ga1", text: "Goal A", done: true, createdAt: "2026-11-27T00:00:00Z" }],
    milestones: [{ id: "ma1", text: "Milestone A", done: false, createdAt: "2026-11-27T00:00:00Z" }],
    requestedResearch: [{ id: "ra1", prompt: "Research A", createdAt: "2026-11-27T00:00:00Z" }],
  });

  // Creation entry point 2: Upload / Connect existing private project
  const privateConnected: ConnectedProject = {
    id: "connected:github:owner/private-synth",
    name: "Private Synth",
    title: "Private Synth",
    description: "Owner private repo",
    customDescription: "Owner private repo",
    category: "Make Music & Audio",
    art: "audio",
    repo: "owner/private-synth",
    source: "https://github.com/owner/private-synth",
    origin: "github",
    keywords: ["synth"],
    possibilities: [],
    requirements: "Private repository.",
    license: null,
    connected: true,
    forgeVisibility: "private",
    opensortsSharing: "private",
    upstreamSnapshot: {
      repo: "owner/private-synth",
      source: "https://github.com/owner/private-synth",
      description: "Owner private repo",
      importedAt: "2026-11-27T00:00:00Z",
    },
  };
  const boardB = createBoardFromConnectedProject(state, privateConnected, {
    addToLibrary: true,
    boardTitle: "Board B (Connected Private)",
  });
  state = addMessage(boardB.state, "Brainstorm note only for B");
  state = updateBoardDetails(state, {
    goals: [{ id: "gb1", text: "Goal B", done: false, createdAt: "2026-11-27T00:00:00Z" }],
    milestones: [{ id: "mb1", text: "Milestone B", done: true, createdAt: "2026-11-27T00:00:00Z" }],
    requestedResearch: [{ id: "rb1", prompt: "Research B", createdAt: "2026-11-27T00:00:00Z" }],
  });

  // Selector must NOT create new boards on unknown IDs
  const invalidSwitch = switchCreativeProjectBoard(state, "new-board");
  assert.equal(invalidSwitch.switched, false);
  assert.equal(invalidSwitch.state.creativeProjects?.length, 2);

  // Switch B -> A: A's distinct sources, notes, goals, milestones, and research remain intact
  const toA = switchCreativeProjectBoard(state, boardA.creativeProject.id);
  assert.equal(toA.switched, true);
  assert.equal(toA.state.board?.linkedProjectId, boardA.creativeProject.id);
  assert.deepEqual(toA.state.selected, [catalog[0].id]);
  assert.ok(toA.state.messages.some((m) => m.text === "Brainstorm note only for A"));
  assert.ok(!toA.state.messages.some((m) => m.text === "Brainstorm note only for B"));
  assert.equal(toA.state.board?.goals?.[0].text, "Goal A");
  assert.equal(toA.state.board?.milestones?.[0].text, "Milestone A");
  assert.equal(toA.state.board?.requestedResearch?.[0].prompt, "Research A");

  // Edit A further, then switch A -> B -> A and verify BOTH boards kept every edit independently
  const editedA = updateBoardDetails(toA.state, {
    goals: [
      ...(toA.state.board?.goals ?? []),
      { id: "ga2", text: "Goal A2 after switch", done: false, createdAt: "2026-11-27T00:00:00Z" },
    ],
  });
  const backToB = switchCreativeProjectBoard(editedA, boardB.creativeProject.id);
  assert.equal(backToB.switched, true);
  assert.deepEqual(backToB.state.selected, [privateConnected.id]);
  assert.ok(backToB.state.messages.some((m) => m.text === "Brainstorm note only for B"));
  assert.equal(backToB.state.board?.goals?.[0].text, "Goal B");
  assert.equal(backToB.state.board?.milestones?.[0].text, "Milestone B");
  assert.equal(backToB.state.board?.requestedResearch?.[0].prompt, "Research B");

  const backToA = switchCreativeProjectBoard(backToB.state, boardA.creativeProject.id);
  assert.equal(backToA.state.board?.goals?.length, 2);
  assert.equal(backToA.state.board?.goals?.[1].text, "Goal A2 after switch");

  // Sync payload retains both boards by project ID & keeps private connected project account-scoped
  const synced = readState(JSON.stringify(prepareStateForCloudSync(backToA.state)));
  assert.equal(synced.recovered, false);
  assert.equal(synced.state.creativeProjects?.length, 2);
  assert.equal(
    synced.state.creativeProjects?.find((p) => p.id === boardB.creativeProject.id)
      ?.connectedProjectId,
    privateConnected.id,
  );
  assert.equal(
    synced.state.connectedProjects?.[0].opensortsSharing,
    "private",
  );
});


test("automatic licensing reports distinguish code, assets, dependencies, and models, record failures/retries, stay private for private repos, and export cleanly", () => {
  const revision = "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2";
  const publicProject = {
    ...catalog[0],
    repo: "owner/cc0-tool",
    source: "https://github.com/owner/cc0-tool",
    license: "CC0-1.0",
    evidence: {
      revision,
      checkedAt: "2026-11-28T02:00:00.000Z",
      license: "CC0-1.0",
      licensePath: "LICENSE",
      licenseExcerpt: "CC0 1.0 Universal Public Domain Dedication",
      readmePath: "README.md",
      readmeExcerpt: "Tool README",
    },
  };

  // Discovery creation immediately seeds verified report from existing pinned evidence
  const disc = createBoardFromDiscovery(initialState, publicProject, "CC0 Art Board");
  const entry = disc.creativeProject.licensingReport?.entries[0];
  assert.ok(entry);
  assert.equal(entry.status, "verified");
  assert.equal(entry.privateScoped, false);
  assert.match(entry.scopeBreakdown.code, /CC0-1\.0/);
  assert.match(entry.scopeBreakdown.assets, /Artwork, icons, fonts/i);
  assert.match(entry.scopeBreakdown.dependencies, /Third-party packages/i);
  assert.match(entry.scopeBreakdown.models, /AI\/ML weights/i);
  assert.equal(entry.revision, revision);

  // Rate-limited failure with retryAt updates cleanly by board ID
  const retryAt = "2026-11-28T03:00:00.000Z";
  const failedEntry = buildLicenseReportEntry(catalog[1], {
    status: "rate-limited",
    error: "GitHub rate limit reached.",
    retryAt,
  });
  const updated = upsertBoardLicensingEntry(
    disc.state,
    failedEntry,
    disc.creativeProject.id,
  );
  assert.equal(updated.board?.licensingReport?.entries.length, 2);
  assert.equal(updated.board?.licensingReport?.entries[1].status, "rate-limited");
  assert.equal(updated.board?.licensingReport?.entries[1].retryAt, retryAt);

  // Private connected repo keeps licensing report strictly account-scoped
  const privateRepo: ConnectedProject = {
    id: "connected:github:owner/secret-engine",
    name: "Secret Engine",
    title: "Secret Engine",
    description: "Private internal tool",
    customDescription: "Private internal tool",
    category: "Make Art & Design",
    art: "notes",
    repo: "owner/secret-engine",
    source: "https://github.com/owner/secret-engine",
    origin: "github",
    keywords: [],
    possibilities: [],
    requirements: "Private",
    license: null,
    connected: true,
    forgeVisibility: "private",
    opensortsSharing: "private",
    upstreamSnapshot: {
      repo: "owner/secret-engine",
      source: "https://github.com/owner/secret-engine",
      description: "Private internal tool",
      importedAt: "2026-11-28T02:00:00.000Z",
    },
  };
  const privBoard = createBoardFromConnectedProject(updated, privateRepo, {
    boardTitle: "Private Engine Board",
  });
  const privEntry = privBoard.creativeProject.licensingReport?.entries[0];
  assert.ok(privEntry);
  assert.equal(privEntry.privateScoped, true);
  assert.equal(privEntry.status, "unknown");
  assert.match(privEntry.plainEnglishSummary, /account-scoped/i);

  // Round-trip storage & Markdown export include full licensing report
  const restored = readState(JSON.stringify(updated));
  assert.equal(restored.recovered, false);
  const brief = buildWorkspaceBrief(restored.state, [publicProject, catalog[1]]);
  assert.match(brief, /## Licensing report/);
  assert.match(brief, /Code licensing:/);
  assert.match(brief, /Assets & media:/);
  assert.match(brief, /Dependencies:/);
  assert.match(brief, /Models & datasets:/);
  assert.match(brief, /Check failure: GitHub rate limit reached\./);
  assert.match(brief, /Retry after: 2026-11-28T03:00:00\.000Z/);

  const privBrief = buildCreativeProjectBrief(privBoard.creativeProject, [privateRepo]);
  assert.match(privBrief, /account-scoped report only/i);
});

test("board notes save cleanly without inline disclaimers, number sequentially, format independent Date/Time, and preserve legacy notes without inventing dates", () => {
  const iso = "2026-11-28T08:30:00.000Z";
  const withNew = addBoardNote(initialState, "First spark-green note", iso);
  assert.equal(withNew.messages.length, 1);
  assert.equal(withNew.messages[0].role, "user");
  assert.equal(withNew.messages[0].createdAt, iso);

  // Legacy note without createdAt survives round-trip without inventing a date
  const legacyRaw = JSON.stringify({
    version: 2,
    selected: [],
    saved: [],
    projects: [],
    messages: [
      { id: "old-1", role: "user", text: "Legacy note without timestamp" },
      withNew.messages[0],
    ],
  });
  const restored = readState(legacyRaw);
  assert.equal(restored.recovered, false);
  assert.equal(restored.state.messages[0].createdAt, undefined);
  assert.equal(restored.state.messages[1].createdAt, iso);

  // Label formatting: legacy note stays `Note 1` even when Date & Time are checked!
  assert.equal(
    formatBoardNoteLabel(1, restored.state.messages[0].createdAt, {
      showDate: true,
      showTime: true,
    }),
    "Note 1",
  );
  // Timestamped note obeys independent Date and Time toggles with no slashes
  assert.equal(
    formatBoardNoteLabel(2, iso, { showDate: false, showTime: false }, "en-US"),
    "Note 2",
  );
  const dateOnly = formatBoardNoteLabel(2, iso, { showDate: true, showTime: false }, "en-US");
  assert.match(dateOnly, /^Note 2: [A-Z][a-z]{2} \d{1,2}, 2026$/);
  assert.ok(!dateOnly.includes(" - "), "Date-only label omits separator");
  const timeOnly = formatBoardNoteLabel(2, iso, { showDate: false, showTime: true }, "en-US");
  assert.match(timeOnly, /^Note 2: \d{1,2}:\d{2}\s?[AP]M$/);
  assert.ok(!timeOnly.includes(" - "), "Time-only label omits separator");
  const both = formatBoardNoteLabel(2, iso, { showDate: true, showTime: true }, "en-US");
  assert.match(both, /^Note 2: [A-Z][a-z]{2} \d{1,2}, 2026 - \d{1,2}:\d{2}\s?[AP]M$/);
  assert.ok(!both.includes("/"), "Note heading must not contain slashes");
});


test("linking a created GitHub repo attaches in place without duplicating and builds a real-date chronological journey recap", () => {
  const created = createBoardFromDiscovery(initialState, catalog[0], "Pixel Studio");
  let state = addBoardNote(created.state, "Initial pixel brush idea", "2026-11-20T10:00:00.000Z");
  // Also inject a legacy undated note to prove no fake date is ever invented
  state = {
    ...state,
    messages: [
      { id: "legacy-undated", role: "user", text: "Earlier undated idea" },
      ...state.messages,
    ],
  };
  state = updateBoardDetails(state, {
    goals: [
      {
        id: "g-1",
        text: "Build palette picker",
        done: true,
        createdAt: "2026-11-21T12:00:00.000Z",
        completedAt: "2026-11-23T15:00:00.000Z",
      },
    ],
    milestones: [
      {
        id: "m-1",
        text: "First public prototype",
        done: true,
        createdAt: "2026-11-22T09:00:00.000Z",
        completedAt: "2026-11-25T18:00:00.000Z",
      },
    ],
  });
  state = saveCreativeProject(state, { asNew: false }).state;
  const projectId = created.creativeProject.id;

  // Link the eventual GitHub repo to the existing Creative Project
  state = linkOutcomeRepoToCreativeProject(state, projectId, {
    origin: "github",
    repo: "maker/pixel-studio",
    source: "https://github.com/maker/pixel-studio",
    name: "pixel-studio",
    description: "Open-source pixel brush studio",
    forgeVisibility: "public",
    license: "MIT",
    verifiedPublic: true,
    linkedAt: "2026-11-26T14:00:00.000Z",
  });

  // Zero duplicates created; original notes, dates, goals, milestones, and sources preserved
  assert.equal(state.creativeProjects?.length, 1);
  const cp = state.creativeProjects![0];
  assert.equal(cp.id, projectId);
  assert.deepEqual(cp.selected, [catalog[0].id]);
  assert.equal(cp.messages.length, 2);
  assert.equal(cp.linkedOutcomeRepo?.repo, "maker/pixel-studio");

  // Chronological recap uses ONLY real recorded timestamps and preserves undated count honestly
  const recap = buildCreativeProjectJourneyRecap(cp);
  assert.equal(recap.undatedNoteCount, 1);
  assert.ok(recap.events.length >= 6);
  for (let i = 1; i < recap.events.length; i++) {
    assert.ok(
      Date.parse(recap.events[i - 1].timestamp) <= Date.parse(recap.events[i].timestamp),
      "journey recap events must be strictly chronological",
    );
  }
  assert.ok(recap.events.some((e) => e.kind === "repo-linked" && e.url === "https://github.com/maker/pixel-studio"));

  // Markdown export includes chronological recap
  const md = buildCreativeProjectBrief(cp, allProjects(state));
  assert.match(md, /## Project journey recap/);
  assert.match(md, /Linked GitHub repo maker\/pixel-studio/);
  assert.match(md, /1 earlier undated brainstorm note/);
});

test("community publishing enforces verified public repo, ownership, 1-per-account upvote deduplication, reviews, and unpublishing cleanup", async () => {
  const store = createMemoryCommunityStore();
  const alwaysPublic = async (_origin: "github" | "gitlab", repo: string) => ({
    ok: true as const,
    canonicalRepo: repo,
    license: { spdx: "Apache-2.0", revision: "a".repeat(40), url: "https://example.com/LICENSE", checkedAt: new Date().toISOString() },
  });
  const notPublic = async () => ({
    ok: false as const,
    error: "Repository is not publicly accessible.",
  });

  const payload = {
    id: "cp-community-1",
    name: "Pixel Studio",
    description: "Browser pixel editor inspired by open-source tools",
    category: "Make Art & Design",
    origin: "github",
    repo: "maker/pixel-studio",
    forgeVisibility: "public",
    license: "MIT",
  };

  // Unauthenticated publish blocked (401)
  const unauth = await publishCommunityProject(store, null, payload, alwaysPublic);
  assert.equal(unauth.status, 401);

  // Unverified / private repo blocked (400)
  const unverified = await publishCommunityProject(store, "user-a", payload, notPublic);
  assert.equal(unverified.status, 400);

  // Owner publishes verified public repo successfully (200)
  const published = await publishCommunityProject(store, "user-a", payload, alwaysPublic);
  assert.equal(published.status, 200);
  assert.equal(published.card?.sourceUrl, "https://github.com/maker/pixel-studio");
  assert.equal(published.card?.license, "Apache-2.0");
  assert.equal(published.card?.licenseEvidence?.revision, "a".repeat(40));

  // Non-owner cannot overwrite or unpublish (403)
  const hijack = await publishCommunityProject(store, "user-b", payload, alwaysPublic);
  assert.equal(hijack.status, 403);
  const hijackDelete = await unpublishCommunityProject(store, "user-b", "cp-community-1");
  assert.equal(hijackDelete.status, 403);

  // Initial zero reviews state returns empty list
  const initialDetails = await getCommunityProjectDetails(store, "cp-community-1", "user-b");
  assert.equal(initialDetails.status, 200);
  assert.equal(initialDetails.reviews?.length, 0);
  assert.equal(initialDetails.card?.upvoteCount, 0);

  // Unauthenticated upvote & review rejected (401)
  assert.equal((await toggleCommunityUpvote(store, null, "cp-community-1")).status, 401);
  assert.equal(
    (await submitCommunityReview(store, null, "Anon", "cp-community-1", "Great tool!")).status,
    401,
  );

  // Upvote deduplication: 1 upvote per signed-in account (toggle removes rather than double-counting)
  const v1 = await toggleCommunityUpvote(store, "user-b", "cp-community-1");
  assert.deepEqual(v1, { status: 200, upvoted: true, upvoteCount: 1 });
  const v2 = await toggleCommunityUpvote(store, "user-c", "cp-community-1");
  assert.deepEqual(v2, { status: 200, upvoted: true, upvoteCount: 2 });
  // Same account clicking again toggles off cleanly (never creates 2 votes for user-b)
  const v1Off = await toggleCommunityUpvote(store, "user-b", "cp-community-1");
  assert.deepEqual(v1Off, { status: 200, upvoted: false, upvoteCount: 1 });
  const v1BackOn = await toggleCommunityUpvote(store, "user-b", "cp-community-1");
  assert.deepEqual(v1BackOn, { status: 200, upvoted: true, upvoteCount: 2 });

  // Signed-in review validation & persistence
  const tooShort = await submitCommunityReview(store, "user-b", "Alex", "cp-community-1", "ok");
  assert.equal(tooShort.status, 400);
  const posted = await submitCommunityReview(
    store,
    "user-b",
    "Alex",
    "cp-community-1",
    "Super clean workflow and the source link works out of the box.",
  );
  assert.equal(posted.status, 201);
  assert.equal(posted.review?.authorLabel, "Alex");

  const afterReview = await getCommunityProjectDetails(store, "cp-community-1", "user-b");
  assert.equal(afterReview.reviews?.length, 1);
  assert.equal(afterReview.card?.upvoteCount, 2);
  assert.equal(afterReview.card?.viewerUpvoted, true);

  // Owner unpublishing deletes card, votes, and reviews cleanly (404 afterwards)
  const unpub = await unpublishCommunityProject(store, "user-a", "cp-community-1");
  assert.equal(unpub.status, 200);
  assert.equal((await getCommunityProjectDetails(store, "cp-community-1", "user-b")).status, 404);
  assert.equal((await toggleCommunityUpvote(store, "user-b", "cp-community-1")).status, 404);

  // State helper records publish & unpublish cleanly without duplicating Creative Project
  const disc = createBoardFromDiscovery(initialState, catalog[0], "Pixel Studio");
  const stPub = setCreativeProjectPublishedState(disc.state, disc.creativeProject.id, {
    cardId: "cp-community-1",
    publishedAt: "2026-11-28T03:00:00.000Z",
  });
  assert.equal(stPub.creativeProjects?.[0].publishedCardId, "cp-community-1");
  const stUnpub = setCreativeProjectPublishedState(stPub, disc.creativeProject.id, null);
  assert.equal(stUnpub.creativeProjects?.[0].publishedCardId, undefined);
});

test("createLocalUuid & createPrefixedId work without crypto.randomUUID (non-loopback HTTP LAN insecure context)", () => {
  const originalCrypto = globalThis.crypto;
  const uuidV4Re =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

  try {
    // Simulate Chrome on http://192.168.x.x: getRandomValues exists, randomUUID is undefined
    Object.defineProperty(globalThis, "crypto", {
      configurable: true,
      value: {
        getRandomValues: (arr: Uint8Array) => originalCrypto.getRandomValues(arr),
      },
    });

    const a = createLocalUuid();
    const b = createLocalUuid();
    assert.match(a, uuidV4Re);
    assert.match(b, uuidV4Re);
    assert.notEqual(a, b);
    assert.match(createPrefixedId("goal", 10), /^goal-[0-9a-f-]{10}$/);
    assert.match(createPrefixedId("res", 10), /^res-[0-9a-f-]{10}$/);

    // Verify workspace mutations work end-to-end without crypto.randomUUID
    const withNote = addBoardNote(initialState, "LAN preview note works");
    assert.equal(withNote.messages.length, 1);
    assert.match(withNote.messages[0].id, uuidV4Re);

    const created = createBoardFromDiscovery(withNote, catalog[0], "LAN Board");
    assert.ok(created.creativeProject.id.startsWith("cp-"));
    const saved = saveCreativeProject(created.state, { title: "LAN Board Saved" });
    assert.ok(saved.project.id.startsWith("cp-"));

    // Also verify fallback when crypto is unavailable completely
    Object.defineProperty(globalThis, "crypto", {
      configurable: true,
      value: undefined,
    });
    const c = createLocalUuid();
    assert.match(c, uuidV4Re);
  } finally {
    Object.defineProperty(globalThis, "crypto", {
      configurable: true,
      value: originalCrypto,
    });
  }
});

test("Liked by me filter includes unbookmarked projects outside current search and removes undone thumbs-ups", () => {
  const unbookmarkedA = catalog[0];
  const unbookmarkedB = catalog[3];
  const communityLiked = {
    ...catalog[5],
    id: "community-card-42",
    name: "Community Synth",
    title: "Community Synth",
  };

  // Upvote two projects WITHOUT bookmarking either one (saved stays empty)
  let state = toggleLocalUpvote(initialState, unbookmarkedA.id);
  state = toggleLocalUpvote(state, unbookmarkedB.id);
  assert.equal(state.saved.length, 0);

  const liked = collectLikedProjects({
    allKnownProjects: allProjects(state),
    upvotedIds: state.upvoted ?? [],
    communityLikedProjects: [communityLiked],
    sort: "featured",
  });
  assert.deepEqual(
    liked.map((p) => p.id),
    [unbookmarkedB.id, unbookmarkedA.id, communityLiked.id],
  );

  // Undoing thumbs-up immediately removes the project from Liked by me
  state = toggleLocalUpvote(state, unbookmarkedB.id);
  const afterUndo = collectLikedProjects({
    allKnownProjects: allProjects(state),
    upvotedIds: state.upvoted ?? [],
    communityLikedProjects: [communityLiked],
    sort: "featured",
  });
  assert.deepEqual(
    afterUndo.map((p) => p.id),
    [unbookmarkedA.id, communityLiked.id],
  );
});

test("cloud data safety: 61st project never silently evicts existing projects across save and discovery", () => {
  let state: WorkspaceState = initialState;
  for (let i = 0; i < MAX_CREATIVE_PROJECTS; i++) {
    const res = saveCreativeProject(state, { title: `Project ${i}`, asNew: true });
    assert.equal(res.limitExceeded, undefined);
    state = res.state;
  }
  assert.equal(state.creativeProjects?.length, MAX_CREATIVE_PROJECTS);
  const existingIds = state.creativeProjects!.map((p) => p.id);

  // Attempting to save a 61st project must fail explicitly and preserve all 60
  const overflowSave = saveCreativeProject(state, { title: "Project 60 overflow", asNew: true });
  assert.equal(overflowSave.limitExceeded, "project_limit_reached");
  assert.deepEqual(overflowSave.state.creativeProjects?.map((p) => p.id), existingIds);

  // Attempting to start a 61st board from Discovery must also fail explicitly and preserve all 60
  const overflowDiscovery = createBoardFromDiscovery(state, catalog[0], "Discovery 61");
  assert.equal(overflowDiscovery.limitExceeded, "project_limit_reached");
  assert.deepEqual(overflowDiscovery.state.creativeProjects?.map((p) => p.id), existingIds);

  // Updating an existing linked project in-place at 60 projects is still allowed
  const targetId = existingIds[0];
  let reopened = reopenCreativeProject(state, targetId);
  reopened = updateBoardDetails(reopened, { guidelines: "Updated in place at 60" });
  const inPlace = saveCreativeProject(reopened, { asNew: false });
  assert.equal(inPlace.limitExceeded, undefined);
  assert.equal(inPlace.updatedExisting, true);
  assert.equal(inPlace.state.creativeProjects?.length, MAX_CREATIVE_PROJECTS);
});

test("cloud data safety: 256 KiB UTF-8 cap rejects oversized multi-byte saves while preserving existing workspace", () => {
  let state: WorkspaceState = initialState;
  const heavyChunk = "測".repeat(4000); // 12,000 UTF-8 bytes per note
  const makeHeavyBoard = (base: WorkspaceState, title: string) => {
    let working = updateBoardDetails(
      { ...base, selected: [], messages: [] },
      { linkedProjectId: null, title, guidelines: "" },
    );
    for (let j = 0; j < 8; j++) {
      working = addBoardNote(working, heavyChunk);
    }
    return saveCreativeProject(working, { title, asNew: true });
  };

  const r1 = makeHeavyBoard(state, "Unicode Board 1");
  assert.equal(r1.limitExceeded, undefined);
  state = r1.state;
  const beforeBytes = serializedWorkspaceBytes(state);
  assert.ok(beforeBytes > 128 * 1024 && beforeBytes <= MAX_SYNC_WORKSPACE_BYTES);

  // 2nd heavy board pushes total serialized UTF-8 bytes past 256 KiB (~288 KiB) -> rejected, 1st board preserved
  const r2 = makeHeavyBoard(state, "Unicode Board 2");
  assert.equal(r2.limitExceeded, "workspace_too_large");
  assert.equal(r2.state.creativeProjects?.length, 1);
  assert.deepEqual(r2.state.creativeProjects, state.creativeProjects);
  assert.ok(serializedWorkspaceBytes(r2.state) <= MAX_SYNC_WORKSPACE_BYTES);
  assert.equal(checkWorkspaceLimits(r2.state).ok, true);
});

test("cloud data safety: deletion-aware merge prevents resurrection, merges disjoint edits, flags conflicts & capacity overflow, and keeps legacy compatibility", () => {
  // Common baseline with Project A and Project B
  let base: WorkspaceState = initialState;
  const savedA = saveCreativeProject(
    addBoardNote(updateBoardDetails(base, { title: "Alpha" }), "Alpha baseline note"),
    { title: "Alpha", asNew: true },
  );
  base = savedA.state;
  const idA = savedA.project.id;

  const savedB = saveCreativeProject(
    addBoardNote(
      updateBoardDetails({ ...base, messages: [], selected: [] }, { linkedProjectId: null, title: "Beta" }),
      "Beta baseline note",
    ),
    { title: "Beta", asNew: true },
  );
  base = savedB.state;
  const idB = savedB.project.id;

  // Device A deletes Alpha
  const deviceA = deleteCreativeProject(base, idA, "2026-11-28T20:00:00.000Z");
  assert.equal(deviceA.creativeProjects?.some((p) => p.id === idA), false);
  assert.ok(deviceA.deletedCreativeProjects?.[idA]);

  // Stale Device B edits unrelated Beta offline (still holds stale Alpha)
  let deviceB = reopenCreativeProject(base, idB);
  deviceB = addBoardNote(deviceB, "Offline edit on Beta", "2026-11-28T20:01:00.000Z");
  deviceB = saveCreativeProject(deviceB, { title: "Beta", asNew: false }).state;

  // Disjoint merge (with common baseline): Alpha stays deleted AND Beta's edit persists, zero conflicts!
  const cleanMerge = mergeWorkspaceStatesDetailed(deviceB, deviceA, base);
  assert.equal(cleanMerge.ok, true);
  assert.equal(cleanMerge.hasConflicts, false);
  assert.equal(cleanMerge.state.creativeProjects?.some((p) => p.id === idA), false);
  const mergedBeta = cleanMerge.state.creativeProjects?.find((p) => p.id === idB);
  assert.ok(mergedBeta);
  assert.ok(mergedBeta.messages.some((m) => m.text === "Offline edit on Beta"));

  // Tombstone-only 2-way merge (no baseline) also prevents resurrection
  const twoWay = mergeWorkspaceStates(deviceB, deviceA);
  assert.equal(twoWay.creativeProjects?.some((p) => p.id === idA), false);

  // Delete-vs-edit on SAME project after deletion flags an explicit conflict
  const editedAfterDeleteBase: WorkspaceState = {
    ...base,
    creativeProjects: base.creativeProjects?.map((p) =>
      p.id === idA
        ? {
            ...p,
            title: "Alpha Edited Later",
            updatedAt: "2026-11-28T20:05:00.000Z",
            revision: p.revision + 1,
          }
        : p,
    ),
  };
  const delVsEdit = mergeWorkspaceStatesDetailed(editedAfterDeleteBase, deviceA, base);
  assert.equal(delVsEdit.ok, true);
  assert.equal(delVsEdit.hasConflicts, true);
  assert.ok(delVsEdit.conflictReasons.some((r) => /deleted/i.test(r)));

  // Capacity overflow merge (35 disjoint local + 35 disjoint cloud = 70 > 60) refuses silent eviction!
  let capLocal: WorkspaceState = initialState;
  let capCloud: WorkspaceState = initialState;
  for (let i = 0; i < 35; i++) {
    capLocal = saveCreativeProject(capLocal, { title: `Local ${i}`, asNew: true }).state;
    capCloud = saveCreativeProject(capCloud, { title: `Cloud ${i}`, asNew: true }).state;
  }
  const capOverflow = mergeWorkspaceStatesDetailed(capLocal, capCloud);
  assert.equal(capOverflow.ok, false);
  assert.equal(capOverflow.limitExceeded, "project_limit_reached");
  assert.equal(capOverflow.projectCount, 70);

  // Legacy v1 and v2 workspaces without deletedCreativeProjects still parse cleanly
  const legacyV2 = readState(
    JSON.stringify({
      version: 2,
      selected: [catalog[0].id],
      saved: [catalog[0].id],
      messages: [],
      projects: [],
    }),
  );
  assert.equal(legacyV2.recovered, false);
  assert.equal(legacyV2.state.deletedCreativeProjects, undefined);

  const legacyV1 = readState(
    JSON.stringify({
      version: 1,
      selected: [catalog[0].id],
      saved: [catalog[0].id],
      messages: [],
    }),
  );
  assert.equal(legacyV1.recovered, false);
  assert.equal(legacyV1.state.version, 2);
});

test("publication license gate compares pinned text, rejects conflicts and custom restrictions", async () => {
  const { matchPublicationLicense, verifyPublicationLicense } = await import("../lib/publish-license.ts");
  const { licenseTemplates } = await import("../lib/publish-license-templates.ts");
  const sha = "a".repeat(40);
  const treeSha = "b".repeat(40);
  const mit = licenseTemplates.MIT.replace("<year> <copyright holders>", "2026 Maker");
  assert.equal(matchPublicationLicense(mit, "MIT"), "MIT");
  assert.equal(matchPublicationLicense(mit, "Apache-2.0"), null);
  assert.equal(matchPublicationLicense(mit + "\nCommercial use prohibited.", "MIT"), null);

  let files = [{ path: "LICENSE", type: "blob", mode: "100644" }];
  let raw: string | null = mit;
  const requests: string[] = [];
  const mockFetch: typeof fetch = async (input) => {
    const url = String(input);
    requests.push(url);
    if (url.endsWith("/commits/main")) return Response.json({ sha, commit: { tree: { sha: treeSha } } });
    if (url.endsWith("/git/trees/" + treeSha)) return Response.json({ truncated: false, tree: files });
    if (url.endsWith("/license?ref=" + sha)) return Response.json({ path: "LICENSE", license: { spdx_id: "MIT" } });
    if (url.endsWith("/" + sha + "/LICENSE")) return new Response(raw, { status: raw ? 200 : 429 });
    throw new Error("Unpinned or unexpected request: " + url);
  };
  const verified = await verifyPublicationLicense("github", "maker/project", "main", mockFetch);
  assert.ok(verified.ok);
  assert.equal(verified.license.url, "https://github.com/maker/project/blob/" + sha + "/LICENSE");
  assert.equal(requests.length, 4);
  raw = null;
  const limited = await verifyPublicationLicense("github", "maker/project", "main", mockFetch);
  assert.equal(limited.ok, false);
  if (!limited.ok) assert.equal(limited.status, 429);
  files = [...files, { path: "COPYING", type: "blob", mode: "100644" }];
  const mixed = await verifyPublicationLicense("github", "maker/project", "main", mockFetch);
  assert.equal(mixed.ok, false);
  if (!mixed.ok) assert.match(mixed.error, /multiple license/);
});
