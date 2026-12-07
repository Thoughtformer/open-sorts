import assert from "node:assert/strict";
import test from "node:test";
import { isLedIdea, isLedProject } from "../lib/led-pilot.ts";
import {
  exportLedRemix,
  hasUnsavedRemixChanges,
  readRemixes,
  remixFilename,
  remixLimit,
  requestedLedColors,
  resolveRemixSwitch,
  safeRemixSourceUrl,
  toRemixSources,
  upsertRemix,
} from "../lib/led-remix.ts";
import { catalog } from "../lib/catalog.ts";

test("WLED and LED projects unlock the studio without a chat prompt while unrelated projects do not", () => {
  const wled = catalog.find((p) => p.id === "wled");
  const blender = catalog.find((p) => p.id === "blender");
  const homeAssistant = catalog.find((p) => p.id === "homeassistant");
  assert.ok(wled && blender && homeAssistant);
  assert.equal(isLedProject(wled), true);
  assert.equal(
    isLedProject({ id: "github:ledfx/ledfx", name: "LedFx", repo: "LedFx/LedFx" }),
    true,
  );
  assert.equal(isLedProject(blender), false);
  assert.equal(isLedProject(homeAssistant), false);
  assert.equal(isLedIdea("Make my lights react to music"), true);
  assert.equal(isLedIdea("Make my porch glow warm"), false);
});

test("readRemixes preserves legacy saves and sanitizes provenance sources", () => {
  const sha = "a".repeat(40);
  const raw = JSON.stringify([
    { id: "legacy-1", name: "Warm pulse", colors: ["amber", "teal"] },
    {
      id: "with-sources",
      name: "  Bedroom glow  ",
      colors: ["blue"],
      updatedAt: "2026-11-26T20:00:00.000Z",
      sources: [
        {
          id: "wled",
          name: "WLED",
          source: "https://github.com/wled/WLED",
          revision: sha,
          license: "EUPL-1.2",
        },
        {
          id: "dup-wled",
          name: "WLED Duplicate",
          source: "https://github.com/wled/wled",
          license: "MIT",
        },
        {
          id: "gitlab-nested",
          name: "Nested Light",
          source: "https://gitlab.com/group/sub/led-tool",
          revision: "not-a-sha",
          license: "NOASSERTION",
        },
        {
          id: "evil-js",
          name: "Evil",
          source: "javascript:alert(1)",
        },
        {
          id: "evil-host",
          name: "Other Host",
          source: "https://evil.example/wled/WLED",
        },
        {
          id: "evil-query",
          name: "Query Host",
          source: "https://github.com/wled/WLED?foo=1",
        },
      ],
    },
    { id: "bad-color", name: "Broken", colors: ["magenta"] },
    { id: "", name: "Empty ID", colors: ["red"] },
  ]);

  const remixes = readRemixes(raw);
  assert.equal(remixes.length, 2);
  assert.deepEqual(remixes[0], {
    id: "legacy-1",
    name: "Warm pulse",
    colors: ["amber", "teal"],
  });
  assert.equal(remixes[1].name, "Bedroom glow");
  assert.equal(remixes[1].updatedAt, "2026-11-26T20:00:00.000Z");
  assert.deepEqual(remixes[1].sources, [
    {
      id: "wled",
      name: "WLED",
      source: "https://github.com/wled/WLED",
      revision: sha,
      license: "EUPL-1.2",
    },
    {
      id: "gitlab-nested",
      name: "Nested Light",
      source: "https://gitlab.com/group/sub/led-tool",
      license: null,
    },
  ]);
});

test("readRemixes enforces remix limit and rejects non-array storage", () => {
  const many = Array.from({ length: remixLimit + 5 }, (_, i) => ({
    id: `r-${i}`,
    name: `Remix ${i}`,
    colors: ["amber"],
  }));
  assert.equal(readRemixes(JSON.stringify(many)).length, remixLimit);
  assert.throws(() => readRemixes('{"not":"array"}'));
  assert.deepEqual(readRemixes(null), []);
});

test("safeRemixSourceUrl and toRemixSources extract safe GitHub/GitLab provenance", () => {
  assert.equal(safeRemixSourceUrl("https://github.com/wled/WLED"), "https://github.com/wled/WLED");
  assert.equal(safeRemixSourceUrl("http://github.com/wled/WLED"), null);
  assert.equal(safeRemixSourceUrl("https://github.com/wled/../evil"), null);
  assert.equal(safeRemixSourceUrl("https://github.com/wled/WLED/extra/path"), null);
  assert.equal(safeRemixSourceUrl("https://gitlab.com/org/sub/repo"), "https://gitlab.com/org/sub/repo");

  const sha = "0123456789abcdef0123456789abcdef01234567";
  const sources = toRemixSources([
    {
      id: "wled",
      name: "WLED",
      source: "https://github.com/wled/WLED",
      license: null,
      evidence: { revision: sha, license: "EUPL-1.2" },
    },
    {
      id: "bad",
      name: "Injected",
      source: "javascript:alert(1)",
      license: "MIT",
    },
  ]);
  assert.deepEqual(sources, [
    {
      id: "wled",
      name: "WLED",
      source: "https://github.com/wled/WLED",
      revision: sha,
      license: "EUPL-1.2",
    },
  ]);
});

test("exportLedRemix escapes HTML, labels simulation honestly, and retains safe provenance", () => {
  const sha = "f".repeat(40);
  const html = exportLedRemix(
    `O'Brien <script>"alert"</script> & Lights`,
    ["amber", "teal"],
    [
      {
        id: "wled",
        name: `WLED <img onerror="x">`,
        source: "https://github.com/wled/WLED",
        revision: sha,
        license: "EUPL-1.2",
      },
      {
        id: "unreviewed",
        name: "My Lamp",
        source: "https://gitlab.com/maker/lamp",
        license: null,
      },
      {
        id: "unsafe",
        name: "Bad",
        source: "javascript:alert(1)",
        license: "MIT",
      },
    ],
  );

  assert.match(html, /OpenSorts-owned browser simulation/);
  assert.match(html, /no upstream repository code/i);
  assert.match(html, /O&#39;Brien &lt;script&gt;&quot;alert&quot;&lt;\/script&gt; &amp; Lights/);
  assert.match(html, /WLED &lt;img onerror=&quot;x&quot;&gt;/);
  assert.doesNotMatch(html, /<script>/);
  assert.doesNotMatch(html, /javascript:/);
  assert.match(html, /https:\/\/github\.com\/wled\/WLED/);
  assert.match(html, /Reported license: EUPL-1\.2/);
  assert.match(html, new RegExp(`Pinned revision: <code>${sha}</code>`));
  assert.match(html, /https:\/\/gitlab\.com\/maker\/lamp/);
  assert.match(html, /License not reviewed/);
  assert.equal(remixFilename("Amber & Teal!"), "amber-teal.html");
  assert.deepEqual(requestedLedColors("Make bass pulses amber and teal"), ["amber", "teal"]);
});

test("hasUnsavedRemixChanges tracks dirty state for new and saved remixes including Undo back to clean", () => {
  const saved = { id: "r1", name: "Amber pulse", colors: ["amber", "teal"] as ("amber" | "teal")[] };
  assert.equal(
    hasUnsavedRemixChanges({ activeRemix: undefined, name: "", colors: ["blue", "purple"] }),
    false,
  );
  assert.equal(
    hasUnsavedRemixChanges({ activeRemix: undefined, name: "", colors: ["amber", "teal"] }),
    true,
  );
  assert.equal(
    hasUnsavedRemixChanges({ activeRemix: undefined, name: "Draft", colors: ["blue", "purple"] }),
    true,
  );
  assert.equal(
    hasUnsavedRemixChanges({
      activeRemix: undefined,
      name: "",
      colors: ["blue", "purple"],
      pendingPrompt: "amber and teal",
    }),
    true,
  );
  assert.equal(
    hasUnsavedRemixChanges({ activeRemix: saved, name: "Amber pulse", colors: ["amber", "teal"] }),
    false,
  );
  assert.equal(
    hasUnsavedRemixChanges({ activeRemix: saved, name: "Amber pulse", colors: ["red", "white"] }),
    true,
  );
  assert.equal(
    hasUnsavedRemixChanges({ activeRemix: saved, name: "Renamed", colors: ["amber", "teal"] }),
    true,
  );
});

test("resolveRemixSwitch protects unsaved work on selector change and reopen from Saved", () => {
  const remixes = [
    { id: "r1", name: "Amber pulse", colors: ["amber", "teal"] as ("amber" | "teal")[] },
    { id: "r2", name: "Forest glow", colors: ["green", "white"] as ("green" | "white")[] },
  ];

  // Clean switch opens immediately
  assert.deepEqual(
    resolveRemixSwitch({ activeId: "r1", targetId: "r2", isDirty: false, remixes }),
    { action: "open", targetId: "r2" },
  );
  // Dirty switch to another remix requires explicit confirmation
  assert.deepEqual(
    resolveRemixSwitch({ activeId: "r1", targetId: "r2", isDirty: true, remixes }),
    { action: "confirm", targetId: "r2", targetLabel: "Forest glow" },
  );
  // Dirty switch to a new remix requires explicit confirmation
  assert.deepEqual(
    resolveRemixSwitch({ activeId: "r1", targetId: "", isDirty: true, remixes }),
    { action: "confirm", targetId: "", targetLabel: "a new remix" },
  );
  // Dirty unsaved new remix switching to saved remix requires explicit confirmation
  assert.deepEqual(
    resolveRemixSwitch({ activeId: "", targetId: "r1", isDirty: true, remixes }),
    { action: "confirm", targetId: "r1", targetLabel: "Amber pulse" },
  );
  // Reopening the same currently edited remix preserves unsaved edits instead of wiping them
  assert.deepEqual(
    resolveRemixSwitch({ activeId: "r1", targetId: "r1", isDirty: true, remixes }),
    { action: "stay", dirty: true },
  );
  // Nonexistent target ID is ignored safely
  assert.deepEqual(
    resolveRemixSwitch({ activeId: "r1", targetId: "deleted", isDirty: true, remixes }),
    { action: "missing" },
  );
});

test("upsertRemix updates existing IDs, recovers missing active IDs without silent loss, and enforces limit", () => {
  const r1 = { id: "r1", name: "One", colors: ["amber"] as ("amber")[] };
  const r2 = { id: "r2", name: "Two", colors: ["teal"] as ("teal")[] };
  const updatedR1 = { id: "r1", name: "One v2", colors: ["red"] as ("red")[] };

  const updated = upsertRemix([r1, r2], updatedR1, 2);
  assert.equal(updated.ok, true);
  if (updated.ok) assert.deepEqual(updated.remixes, [updatedR1, r2]);

  // Previously, saving activeId="r1" after storage lost "r1" silently dropped the save via .map()
  const recovered = upsertRemix([r2], updatedR1, 2);
  assert.equal(recovered.ok, true);
  if (recovered.ok) assert.deepEqual(recovered.remixes, [r2, updatedR1]);

  const atLimit = upsertRemix([r1, r2], { id: "r3", name: "Three", colors: ["blue"] }, 2);
  assert.deepEqual(atLimit, { ok: false, reason: "limit" });
});
