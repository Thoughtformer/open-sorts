import { test } from "node:test";
import assert from "node:assert/strict";
import {
  taxonomy,
  inferTaxonomy,
  matchesFacets,
  licenseSummary,
} from "../lib/taxonomy.ts";
import { catalog } from "../lib/catalog.ts";
import { buildQuery } from "../lib/discovery-server.ts";
import {
  initialState,
  readState,
  registerProjects,
  allProjects,
} from "../lib/workspace.ts";
const filters = {
  platform: "any",
  effort: "any",
  skill: "any",
  recent: false,
  replaces: "",
  tinkerers: false,
};
test("the fourteen outcomes and three bonus areas are available with subcategories", () => {
  assert.equal(taxonomy.length, 17);
  assert.equal(new Set(taxonomy.map((c) => c.id)).size, 17);
  assert.ok(taxonomy.every((c) => c.subcategories.length >= 3));
  assert.ok(taxonomy.some((c) => c.name === "Make Music & Audio"));
  assert.ok(taxonomy.some((c) => c.name === "Free Assets"));
});
test("Blender and WLED cross-list across relevant user goals", () => {
  const blender = inferTaxonomy("Blender", "Official mirror of Blender");
  for (const id of ["art", "video", "games", "physical"])
    assert.ok(blender.categoryIds.includes(id), id);
  const wled = catalog.find((p) => p.id === "wled")!;
  assert.ok(wled.categoryIds?.includes("physical"));
  assert.ok(wled.categoryIds?.includes("home"));
});
test("libraries are hidden until the tinkerers option is enabled", () => {
  const library = {
    ...catalog[0],
    ...inferTaxonomy(
      "Drawing SDK",
      "A developer toolkit for vector illustration",
    ),
  };
  assert.equal(matchesFacets(library, filters), false);
  assert.equal(matchesFacets(library, { ...filters, tinkerers: true }), true);
  assert.equal(
    matchesFacets(
      catalog.find((p) => p.id === "godot")!,
      filters,
    ),
    true,
  );
});
test("unreviewed setup and skill never pass reviewed-only filters", () => {
  const project = catalog[0];
  assert.equal(
    matchesFacets(project, { ...filters, effort: "browser" }),
    false,
  );
  assert.equal(matchesFacets(project, { ...filters, effort: "unknown" }), true);
  assert.equal(
    matchesFacets(project, { ...filters, skill: "beginner" }),
    false,
  );
});
test("platform and replacement clues require actual metadata text", () => {
  const inferred = inferTaxonomy(
    "Notes",
    "A Windows and Linux Notion alternative",
  );
  assert.deepEqual(inferred.platformHints, ["Windows", "Linux"]);
  assert.deepEqual(inferred.replaces, ["Notion"]);
  assert.deepEqual(
    inferTaxonomy("Mystery", "A useful project").platformHints,
    [],
  );
});
test("subcategory selection is scoped and source queries use its meaning", () => {
  const query = buildQuery("", "Make Music & Audio", "any", "notation");
  assert.match(query.query, /music notation/);
  assert.throws(() => buildQuery("", "Make Music & Audio", "any", "cad"));
});
test("changing category definitions does not erase saved project identity", () => {
  const p = {
    ...catalog[0],
    id: "github:wled/wled",
    origin: "github" as const,
    category: "Everyday life",
    categoryIds: undefined,
  };
  const state = registerProjects({ ...initialState, saved: [p.id] }, [p]);
  const restored = readState(JSON.stringify(state));
  assert.deepEqual(restored.state.saved, [p.id]);
  assert.ok(
    allProjects(restored.state)
      .find((x) => x.id === p.id)
      ?.categoryIds?.includes("physical"),
  );
});
test("plain-language license labels preserve conditions and unknowns", () => {
  assert.match(licenseSummary("MIT"), /conditions apply/);
  assert.match(licenseSummary("AGPL-3.0"), /conditions may apply/);
  assert.match(licenseSummary("CC0-1.0"), /review asset rights/);
  assert.equal(licenseSummary(null), "License not reviewed");
});
