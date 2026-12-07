import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { createD1DiscoveryStore } from "../lib/discovery-store.ts";
import { createDiscoveryService } from "../lib/discovery-server.ts";
import { createGitLabService } from "../lib/gitlab-server.ts";

function sqliteBinding(sqlite: DatabaseSync): D1Database {
  return {
    prepare(sql: string) {
      const statement = sqlite.prepare(sql);
      return {
        bind(...values: (string | number)[]) {
          return {
            async first() {
              if (/\?\d/.test(sql)) {
                const numbered = Object.fromEntries(values.map((value, i) => [String(i + 1), value]));
                return statement.get(numbered) ?? null;
              }
              return statement.get(...values) ?? null;
            },
            async run() { return statement.run(...values); },
          };
        },
      };
    },
    async batch(statements: { run(): unknown }[]) {
      return Promise.all(statements.map((statement) => statement.run()));
    },
  } as unknown as D1Database;
}

function migrated() {
  const db = new DatabaseSync(":memory:");
  const directory = new URL("../drizzle/", import.meta.url);
  for (const file of readdirSync(directory).filter((name) => name.endsWith(".sql")).sort())
    db.exec(readFileSync(new URL(file, directory), "utf8"));
  return db;
}

test("independent discovery instances reuse persisted cache and share request ceilings", async () => {
  const db = migrated();
  let time = 1_800_000, github = 0, gitlab = 0;
  const options = () => ({ now: () => time, store: createD1DiscoveryStore(sqliteBinding(db)) });
  const gh = () => createDiscoveryService({
    ...options(),
    fetcher: async () => { github++; return Response.json({ items: [], total_count: 0 }); },
  });
  const gl = () => createGitLabService({
    ...options(),
    fetcher: async () => { gitlab++; return Response.json([]); },
  });
  for (const [start, count] of [[gh, () => github], [gl, () => gitlab]] as const) {
    const a = start(), b = start();
    const requests = await Promise.allSettled(
      Array.from({ length: 10 }, (_, i) => (i % 2 ? a : b).search(`trial ${i}`)),
    );
    assert.equal(count(), 8);
    assert.equal(requests.filter((r) => r.status === "rejected" && r.reason.status === 429 &&
      Date.parse(r.reason.retryAt) === time + 60_000).length, 2);
    await start().search("trial 0");
    assert.equal(count(), 8);
    time += 300_001;
    await start().search("trial 0");
    assert.equal(count(), 9);
  }
  db.close();
});

test("shared storage keeps thumbnail reserve, cooldown and corrupt entry recovery", async () => {
  const db = migrated();
  const a = createD1DiscoveryStore(sqliteBinding(db));
  const b = createD1DiscoveryStore(sqliteBinding(db));
  const time = 1_800_000;
  for (let i = 0; i < 36; i++) assert.equal(await a.reserve("github:core", time, 3_600_000, 36), undefined);
  assert.equal(await b.reserve("github:core", time, 3_600_000, 36), time + 3_600_000);
  assert.equal(await b.reserve("github:core", time, 3_600_000, 48), undefined);
  await a.pause("github", time + 90_000);
  await b.pause("github", time + 60_000);
  assert.equal(await b.cooldown("github"), time + 90_000);
  db.prepare("INSERT INTO discovery_cache VALUES (?, ?, ?)").run("broken", "{", time + 1000);
  assert.equal(await b.get("broken", time), undefined);
  await b.put("broken", { fixed: true }, time, 1000);
  assert.deepEqual(await a.get("broken", time), { value: { fixed: true } });
  await b.put("large", "a".repeat(100_001), time, 1000);
  assert.equal(await a.get("large", time), undefined);
  db.close();
});


test("source evidence and thumbnails survive new instances and upstream pauses propagate", async () => {
  const db = migrated();
  const revision = "b".repeat(40);
  const now = () => 1_800_000;
  let calls = 0, throttled = false;
  const service = () => createDiscoveryService({
    now,
    store: createD1DiscoveryStore(sqliteBinding(db)),
    fetcher: async (input) => {
      calls++;
      if (throttled) return new Response("", { status: 429, headers: { "retry-after": "90" } });
      const url = new URL(String(input));
      if (url.pathname.endsWith("/commits")) return Response.json([{ sha: revision }]);
      if (url.pathname.endsWith("/license")) return new Response(null, { status: 404 });
      if (url.pathname.endsWith("/readme"))
        return Response.json({ path: "README.md", encoding: "base64", content: btoa("# Setup") });
      return Response.json({ full_name: "example/lighting", name: "Lighting", private: false, fork: false, archived: false });
    },
  });
  const a = service();
  const first = await a.inspect("example/lighting");
  assert.equal(await a.thumbnail("example/lighting"), null);
  assert.equal(calls, 6);
  const b = service();
  assert.deepEqual(await b.inspect("example/lighting"), JSON.parse(JSON.stringify(first)));
  assert.equal(await b.thumbnail("example/lighting"), null);
  assert.equal(calls, 6);
  throttled = true;
  await assert.rejects(a.search("uncached"), { status: 429 });
  await assert.rejects(b.search("another"), { status: 429, retryAt: new Date(now() + 90_000).toISOString() });
  assert.equal(calls, 7);
  db.close();
});

test("missing tables preserve the local request ceiling", async () => {
  const db = new DatabaseSync(":memory:");
  let calls = 0;
  const service = createDiscoveryService({
    store: createD1DiscoveryStore(sqliteBinding(db)),
    fetcher: async () => { calls++; return Response.json({ items: [], total_count: 0 }); },
  });
  const outcomes = await Promise.allSettled(
    Array.from({ length: 10 }, (_, i) => service.search(`missing ${i}`)),
  );
  assert.equal(calls, 8);
  assert.equal(outcomes.filter((result) => result.status === "rejected" && result.reason.status === 429).length, 2);
  db.close();
});
