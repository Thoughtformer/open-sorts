import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { resolve } from "node:path";
import { findIndexedProjects } from "../lib/project-index.ts";
import { planDiscoveryTerms } from "../lib/discovery-server.ts";

const seeds = JSON.parse(readFileSync(new URL("./repository-seeds.json", import.meta.url), "utf8"));
const scratch = resolve(".local/retrieval");
const snapshot = resolve(scratch, "harvest.json");
const headers = {
  Accept: "application/vnd.github+json",
  "User-Agent": "OpenSorts-index-harvest",
  "X-GitHub-Api-Version": "2022-11-28",
  ...(process.env.DISCOVERY_GITHUB_TOKEN ? { Authorization: "Bearer " + process.env.DISCOVERY_GITHUB_TOKEN } : {}),
};
const requestLimit = 24;
let calls = 0;

async function get(path) {
  if (calls >= requestLimit) throw Error("Harvest request budget exhausted");
  calls++;
  const response = await fetch("https://api.github.com" + path, {
    headers, redirect: "error", signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) {
    const error = Error("GitHub returned " + response.status);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

function normalize(repo, seed, fetchedAt) {
  const key = repo.full_name;
  if (repo.private !== false || repo.fork || repo.archived ||
      typeof key !== "string" || !/^[\w.-]+\/[\w.-]+$/.test(key)) return null;
  return {
    id: "github:" + key.toLowerCase(), repo: key, forge: "github",
    name: repo.name, url: "https://github.com/" + key,
    description: repo.description?.slice(0, 500) ?? "",
    topics: Array.isArray(repo.topics) ? repo.topics.slice(0, 25).join(" ") : "",
    list_headings: "", readme_headings: "", readme_excerpt: "",
    license_spdx: repo.license?.spdx_id === "NOASSERTION" ? null : repo.license?.spdx_id ?? null,
    kind: "unknown", archived: 0, fork_of: null, stars: repo.stargazers_count ?? 0,
    pushed_at: Date.parse(repo.pushed_at) || null, provenance: "harvest",
    evidence_url: "https://github.com/" + key, fetched_at: fetchedAt, seed: seed.url,
  };
}

async function harvest() {
  const projects = new Map();
  const coverage = [];
  const fetchedAt = Date.now();
  for (const seed of seeds) {
    const query = new URLSearchParams({ q: "topic:" + seed.topic + " stars:>=5 archived:false fork:false is:public",
      sort: "stars", order: "desc", per_page: "24" });
    try {
      const response = await get("/search/repositories?" + query);
      let accepted = 0;
      for (const repo of response.items ?? []) {
        const record = normalize(repo, seed, fetchedAt);
        if (record && !projects.has(record.id)) { projects.set(record.id, record); accepted++; }
      }
      coverage.push({ topic: seed.topic, accepted });
    } catch (error) {
      coverage.push({ topic: seed.topic, error: error.message });
      if (error.status === 403 || error.status === 429) break;
    }
  }
  const records = [...projects.values()];
  // Select one repo per seed before filling the small README request budget.
  const sample = [...new Set([...seeds.map(seed => records.find(row => row.seed === seed.url)).filter(Boolean), ...records])];
  for (const row of sample) {
    if (calls >= requestLimit) break;
    try {
      const readme = await get("/repos/" + row.repo + "/readme");
      if (readme.encoding !== "base64" || typeof readme.content !== "string" || readme.content.length > 500_000) continue;
      const original = Buffer.from(readme.content, "base64").toString("utf8");
      const lines = original.split(/\r?\n/);
      row.readme_headings = lines.filter(line => /^#{1,4}\s+/.test(line)).slice(0, 16).join("\n").slice(0, 1200);
      row.readme_excerpt = lines.filter(line => !/^\s*(?:!\[|\[!\[|<img|<svg)/i.test(line)).join("\n").trim().slice(0, 2000);
      row.evidence_url = readme.html_url?.startsWith(row.url + "/") ? readme.html_url : row.url;
    } catch (error) {
      if (error.status === 403 || error.status === 429) break;
    }
  }
  if (!records.length) throw Error("No repositories harvested. Existing snapshot was kept.");
  mkdirSync(scratch, { recursive: true });
  const body = JSON.stringify({ version: 1, fetchedAt, calls, coverage, records }, null, 2) + "\n";
  writeFileSync(snapshot, body);
  console.log(JSON.stringify({ snapshot, sha256: createHash("sha256").update(body).digest("hex"),
    projects: records.length, readmes: records.filter(r => r.readme_excerpt).length, calls, coverage }));
}

async function expand() {
  const original = JSON.parse(readFileSync(snapshot, "utf8"));
  const records = new Map(original.records.map(row => [row.id, row]));
  const directories = [
    "awesome-selfhosted/awesome-selfhosted",
    "jaywcjlove/awesome-mac",
    "luong-komorebi/Awesome-Linux-Software",
  ];
  const sources = [];
  for (const repo of directories) {
    const payload = await get("/repos/" + repo + "/readme");
    if (payload.encoding !== "base64" || typeof payload.content !== "string" ||
        payload.content.length > 1_000_000) throw Error("Unreadable directory: " + repo);
    const source = "https://github.com/" + repo;
    let heading = "";
    let added = 0;
    const counts = new Map();
    for (const line of Buffer.from(payload.content, "base64").toString("utf8").split(/\r?\n/)) {
      const section = line.match(/^#{2,5}\s+(.+)$/);
      if (section) { heading = section[1].replace(/<[^>]*>|[\[\]#*]/g, "").trim().slice(0, 100); continue; }
      if (!heading || !/^\s*[-*]\s/.test(line) || /^(?:contents?|table of contents|license|contribut)/i.test(heading)) continue;
      const match = line.match(/\[([^\]\n]{1,120})\]\(https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/?\)/i);
      if (!match) continue;
      const key = match[2].toLowerCase();
      if (key === repo.toLowerCase() || key.endsWith("/.github")) continue;
      const id = "github:" + key;
      const existing = records.get(id);
      if (existing) {
        if (!existing.list_headings.split("\n").includes(heading))
          existing.list_headings = (existing.list_headings + "\n" + heading).trim().slice(0, 400);
        continue;
      }
      const count = counts.get(heading) ?? 0;
      if (count >= 12 || added >= 350) continue;
      counts.set(heading, count + 1);
      records.set(id, {
        id, repo: match[2], forge: "github", name: match[1], url: "https://github.com/" + match[2],
        description: "", topics: "", list_headings: heading, readme_headings: "", readme_excerpt: "",
        license_spdx: null, kind: "unknown", archived: 0, fork_of: null, stars: 0, pushed_at: null,
        provenance: "harvest", evidence_url: source, fetched_at: Date.now(), seed: source,
        evidenceStatus: "directory-link-only",
      });
      added++;
    }
    sources.push({ source, readmeBlob: payload.sha, added });
  }
  const output = resolve(scratch, "harvest-expanded.json");
  const body = JSON.stringify({ ...original, directories: sources,
    expansionCalls: calls, records: [...records.values()] }, null, 2) + "\n";
  writeFileSync(output, body);
  console.log(JSON.stringify({ snapshot: output, sha256: createHash("sha256").update(body).digest("hex"), projects: records.size, calls, sources }));
}

function buildLocalIndex(records) {
  const sqlite = new DatabaseSync(":memory:");
  const dir = new URL("../drizzle/", import.meta.url);
  for (const file of readdirSync(dir).filter(x => x.endsWith(".sql")).sort())
    sqlite.exec(readFileSync(new URL(file, dir), "utf8"));
  const fields = ["id","forge","name","url","description","topics","list_headings","readme_headings","readme_excerpt",
    "license_spdx","kind","archived","fork_of","stars","pushed_at","provenance","evidence_url","fetched_at"];
  const searchFields = ["id","name","description","topics","list_headings","readme_headings","readme_excerpt"];
  const insert = (table, fields) => sqlite.prepare("INSERT INTO " + table + " (" + fields.join(",") +
    ") VALUES (" + fields.map(() => "?").join(",") + ")");
  const project = insert("project_index", fields);
  const fts = insert("project_index_fts", searchFields);
  sqlite.exec("BEGIN");
  for (const record of records) {
    project.run(...fields.map(key => record[key]));
    fts.run(...searchFields.map(key => record[key]));
  }
  sqlite.exec("COMMIT");
  return sqlite;
}

async function evaluate(path, corpusPath = snapshot) {
  const {records} = JSON.parse(readFileSync(corpusPath, "utf8"));
  const prompts = JSON.parse(readFileSync(path, "utf8"));
  const sqlite = buildLocalIndex(records);
  const corpusIds = new Set(records.map(row => row.id));
  let scored = 0, covered = 0, recalled = 0;
  const binding = { prepare(sql) { return { bind(value) { return { async all() {
    return { results: sqlite.prepare(sql).all(value) };
  } }; } }; } };
  try {
    for (const [i, prompt] of prompts.entries()) {
      const { intent, anchors = [] } = typeof prompt === "string" ? { intent: prompt } : prompt;
      const started = performance.now();
      const { primary, fallback } = planDiscoveryTerms(intent);
      const hits = await findIndexedProjects(binding, [primary, fallback]);
      const top = hits.slice(0, 15).map(x => x.id);
      const inCorpus = anchors.filter(id => corpusIds.has(id));
      const inTop15 = anchors.filter(id => top.includes(id));
      if (anchors.length) {
        scored++;
        if (inCorpus.length) covered++;
        if (inTop15.length) recalled++;
      }
      console.log(JSON.stringify({ i: i + 1, primary, candidates: top,
        referenceAnchorsInCorpus: inCorpus, referenceAnchorsInTop15: inTop15,
        elapsedMs: Math.round((performance.now() - started) * 100) / 100 }));
    }
    console.log(JSON.stringify({ scored, covered, recalled, note: "Known reference anchors only; not a judgment of all candidates." }));
  } finally { sqlite.close(); }
}

if (process.argv[2] === "harvest") await harvest();
else if (process.argv[2] === "expand") await expand();
else if (process.argv[2] === "evaluate" && process.argv[3]) await evaluate(process.argv[3], process.argv[4]);
else throw Error("Run: node ingest/harvest.mjs harvest | evaluate <development-prompts.json>");

