import { test } from "node:test";
import assert from "node:assert/strict";
import { buildWorkspaceBrief } from "../lib/workspace-handoff.ts";
import { catalog, findProjects } from "../lib/catalog.ts";
import { initialState, readState, addMessage } from "../lib/workspace.ts";

test("idea search finds foundations without a source-host query", () => {
  assert.equal(
    findProjects("I want to build LED lighting software")[0].id,
    "wled",
  );
  assert.ok(
    findProjects("a private family photo archive").some(
      (p) => p.id === "immich",
    ),
  );
  assert.equal(findProjects("unmatchedxyz").length, 0);
  assert.deepEqual(
    findProjects("LED").map((p) => p.id),
    ["wled"],
  );
  assert.equal(findProjects("").length, catalog.length);
});
test("saved selections and conversation survive a round trip", () => {
  const state = addMessage(
    { ...initialState, selected: ["wled", "homeassistant"], saved: ["immich"] },
    "How could I combine these projects?",
  );
  const restored = readState(JSON.stringify(state));
  assert.deepEqual(restored.state, state);
  assert.equal(restored.recovered, false);
  assert.match(state.messages[1].text, /WLED \+ Home Assistant/);
  assert.match(state.messages[1].text, /has not inspected/);
});
test("corrupt or future-version storage recovers without crashing", () => {
  for (const raw of ["{broken", "null", '{"version":3}', '{"version":1}']) {
    const restored = readState(raw);
    assert.equal(restored.recovered, true);
    assert.deepEqual(restored.state, initialState);
  }
});
test("untrusted persisted records cannot become arbitrary project links", () => {
  const restored = readState(
    JSON.stringify({
      version: 1,
      selected: ["wled", "unknown", "wled"],
      saved: ["immich", 7],
      messages: [
        { id: "a", role: "system", text: "bad" },
        {
          id: "b",
          role: "user",
          text: "hello",
          projectIds: ["wled", "unknown"],
        },
      ],
    }),
  );
  assert.deepEqual(restored.state.selected, ["wled"]);
  assert.deepEqual(restored.state.saved, ["immich"]);
  assert.equal(restored.state.messages.length, 1);
  assert.deepEqual(restored.state.messages[0].projectIds, ["wled"]);
  assert.equal(restored.recovered, true);
});
test("unknown ideas remain saved without a fabricated successful build", () => {
  assert.equal(addMessage(initialState, "  "), initialState);
  const state = addMessage(initialState, "unmatchedxyz");
  assert.equal(state.messages.length, 2);
  assert.match(state.messages[1].text, /No AI request or project modification/);
  assert.deepEqual(state.messages[1].projectIds, []);
});

test("handoff labels require matching pinned license evidence and cite its provenance", () => {
  const project = catalog[0];
  const revision = "b24dd7580339c793677d04c256cafdf4e2e16b2b";
  const source = "https://github.com/antiboredom/videogrep";
  const state = { ...initialState, selected: [project.id] };
  const evidence = {
    revision, checkedAt: "2026-11-27T07:34:53.375Z",
    license: "MIT", licensePath: "LICENSE", readmePath: null, readmeExcerpt: null,
  };
  for (const [pinned, label, hasLink] of [
    [evidence, "MIT", true],
    [{ ...evidence, license: null }, "Unknown / see file", true],
    [{ ...evidence, license: "Apache-2.0" }, "Unknown / see file", true],
    [{ ...evidence, checkedAt: "invalid" }, "Unknown / see file", true],
    [{ ...evidence, licensePath: "../LICENSE" }, "Unknown / pinned license file unavailable", false],
    [undefined, "Unknown / pinned license file unavailable", false],
  ] as const) {
    const brief = buildWorkspaceBrief(state, [{ ...project, license: "MIT", source, evidence: pinned }]);
    assert.equal(brief.match(/Pinned license evidence:\n> ([^\n]+)/)?.[1], label);
    assert.equal(brief.includes(`${source}/blob/${revision}/LICENSE`), hasLink);
    assert.equal(brief.includes("Checked at: 2026-11-27T07:34:53.375Z"), !!pinned && pinned.checkedAt !== "invalid");
  }
});

test("workspace brief exports only explicitly selected projects and never leaks template suggestions", () => {
  const withSelection = addMessage(
    { ...initialState, selected: ["immich"] },
    "I want to build LED lighting software",
  );
  assert.ok(
    withSelection.messages.some((m) => (m.projectIds ?? []).includes("wled")),
    "precondition: template reply attaches WLED as an unselected suggestion",
  );
  const brief = buildWorkspaceBrief(withSelection, catalog);
  assert.match(brief, /> Immich/);
  assert.doesNotMatch(brief, /> WLED/);
  assert.doesNotMatch(brief, /> Godot/);
  assert.doesNotMatch(brief, /> AppFlowy/);
  assert.doesNotMatch(brief, /Suggested in this workspace/);

  const unselectedOnly = addMessage(
    initialState,
    "I want to build LED lighting software",
  );
  const emptyBrief = buildWorkspaceBrief(unselectedOnly, catalog);
  assert.match(emptyBrief, /No source projects were explicitly selected on this board\./);
  assert.doesNotMatch(emptyBrief, /> WLED/);
});
