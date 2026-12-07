import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { createD1McpStore, executeMcpToolCall } from "../lib/mcp-server.ts";
import { initialState } from "../lib/workspace.ts";
import { deleteCreativeProject, mergeWorkspaceStates } from "../lib/workspace-extensions.ts";

const actor = { id: "managed:sqlite-review", label: "Fixture" };

function openFixture(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  for (const migration of ["0003_workspace_sync.sql", "0006_mcp_draft_confirmations.sql"]) {
    db.exec(readFileSync(new URL("../drizzle/" + migration, import.meta.url), "utf8"));
  }
  const store = createD1McpStore({
    prepare(sql) {
      const statement = db.prepare(sql);
      return {
        bind(...params) {
          return {
            async first() { return statement.get(...params) ?? null; },
            async run() { return statement.run(...params); },
          };
        },
      };
    },
  });
  return { db, store };
}

function call(store, name, args) {
  return executeMcpToolCall({ store, actor, name, args });
}

const data = (result) => result.structuredContent;

async function confirm(store, draft) {
  const preview = data(await call(store, "preview_project_draft", draft));
  if (!preview.confirmationToken) return preview;
  return data(await call(store, "confirm_save_project_draft", {
    confirmationToken: preview.confirmationToken,
    confirm: true,
  }));
}

test("SQLite: an unreadable workspace created between preview and confirmation is preserved", async (t) => {
  const { db, store } = openFixture(t);
  const preview = data(await call(store, "preview_project_draft", { title: "Fixture draft" }));
  assert.ok(preview.confirmationToken);
  const payload = JSON.stringify({ ...initialState, saved: ["fixture:missing-catalog-id"] });
  db.prepare("INSERT INTO workspace_sync VALUES (?, ?, ?)").run(actor.id, 1, payload);
  const result = data(await call(store, "confirm_save_project_draft", {
    confirmationToken: preview.confirmationToken,
    confirm: true,
  }));
  assert.equal(result.error, "workspace_unreadable");
  const row = db.prepare("SELECT revision, payload FROM workspace_sync WHERE owner_id = ?").get(actor.id);
  assert.equal(row.revision, 1);
  assert.equal(row.payload, payload);
});

test("SQLite: stale revisions are rejected and cannot modify another account", async (t) => {
  const { store } = openFixture(t);
  assert.equal((await store.saveWorkspace(actor.id, 0, initialState)).ok, true);
  assert.equal((await store.saveWorkspace(actor.id, 0, initialState)).ok, false);
  assert.equal((await store.getWorkspace(actor.id)).revision, 1);
  assert.equal((await store.getWorkspace("managed:other-fixture")).revision, 0);
});

test("SQLite: the 61st draft preserves the existing 60 projects", async (t) => {
  const { store } = openFixture(t);
  for (let i = 0; i < 60; i++) {
    assert.equal((await confirm(store, { title: "Fixture " + i })).status, "saved");
  }
  const before = (await store.getWorkspace(actor.id)).state.creativeProjects;
  const extra = await confirm(store, { title: "Overflow fixture" });
  const after = (await store.getWorkspace(actor.id)).state.creativeProjects;
  const lost = before.filter(({ id }) => !after.some((p) => p.id === id)).map(({ title }) => title);
  assert.deepEqual(lost, [], "outcome=" + (extra.status ?? extra.error) + ", dropped=" + lost.join(", "));
});

test("SQLite: stored workspace stays within the shared 256 KiB sync limit", async (t) => {
  const { db, store } = openFixture(t);
  for (let i = 0; i < 3; i++) {
    await confirm(store, { title: "Unicode fixture " + i, notes: Array(8).fill("測".repeat(4000)) });
  }
  const { payload } = db.prepare("SELECT payload FROM workspace_sync WHERE owner_id = ?").get(actor.id);
  const bytes = Buffer.byteLength(payload, "utf8");
  assert.ok(bytes <= 256 * 1024, bytes + " bytes stored");
});

test("SQLite: committing a deletion and merging with a stale device does not resurrect the project", async (t) => {
  const { store } = openFixture(t);
  assert.equal((await confirm(store, { title: "Delete fixture" })).status, "saved");
  const before = await store.getWorkspace(actor.id);
  const id = before.state.creativeProjects[0].id;
  const deleted = deleteCreativeProject(before.state, id);
  assert.equal((await store.saveWorkspace(actor.id, before.revision, deleted)).ok, true);
  const fresh = await store.getWorkspace(actor.id);
  assert.ok(!fresh.state.creativeProjects?.some((project) => project.id === id));
  const merged = mergeWorkspaceStates(before.state, fresh.state);
  assert.ok(!merged.creativeProjects?.some((project) => project.id === id), "stale device resurrected the deleted project");
});

