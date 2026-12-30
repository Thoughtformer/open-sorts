import { execFileSync } from "node:child_process";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { basename, extname, resolve } from "node:path";
import { curatedCatalog } from "../lib/catalog.ts";
import {
  buildExistingIdentitySet,
  dedupeForgeRefs,
  extractForgeRefs,
  extractShortLinks,
  mergeHeld,
  mergeIngested,
  parseForgeRef,
  serializeIngestedCatalogFile,
  type ClassifiedIngest,
  type ForgeRef,
  type IngestHeldLead,
} from "../lib/catalog-ingest.ts";
import {
  heldLeadFromOutcome,
  inspectForgeRef,
  unwrapToPossibleForgeUrl,
  type InspectOutcome,
} from "../lib/catalog-ingest-run.ts";
import {
  ingestedCatalogProjects,
  ingestedHeldLeads,
} from "../lib/ingested-catalog.ts";
import { grokCatalogHeldLeads } from "../lib/grok-curated-catalog.ts";

const usage = `OpenSorts owner catalog ingest (no website page)

  npm run ingest
  npm run ingest -- run
      Scan repo bookmarks/ (Brave/Chrome HTML, JSON, or URL lists), skip
      catalog copies, inspect new GitHub repos, write .local/ingest-report.json

  npm run ingest -- collect [files...]
  npm run ingest -- inspect [files...]
  npm run ingest -- apply [classified.json]
  npm run ingest -- status
  npm run ingest -- identities
      Write apps/web/.local/catalog-identities.json (skip list for catalog-bolster)

Inbox folder: <repo>/bookmarks  (override with OPENSORTS_INGEST_INBOX)
GitHub token: GITHUB_TOKEN, DISCOVERY_GITHUB_TOKEN, or \`gh auth token\`
`;

const INBOX_EXTS = new Set([".html", ".htm", ".txt", ".md", ".json", ".jsonl"]);

function repoRoot() {
  return resolve(import.meta.dirname, "..", "..");
}

export function ingestInboxDir() {
  return process.env.OPENSORTS_INGEST_INBOX?.trim() || resolve(repoRoot(), "bookmarks");
}

async function listInboxFiles(): Promise<string[]> {
  const dir = ingestInboxDir();
  let names: string[] = [];
  try {
    names = await readdir(dir);
  } catch {
    return [];
  }
  return names
    .filter((name) => {
      if (name.startsWith(".")) return false;
      if (name.toLowerCase() === "readme.md") return false;
      const ext = extname(name).toLowerCase();
      return INBOX_EXTS.has(ext) || name === "Bookmarks";
    })
    .map((name) => resolve(dir, name));
}

function githubToken() {
  const fromEnv =
    process.env.DISCOVERY_GITHUB_TOKEN?.trim() || process.env.GITHUB_TOKEN?.trim() || "";
  if (fromEnv) return fromEnv;
  try {
    return execFileSync("gh", ["auth", "token"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

function reportPath() {
  return resolve(process.cwd(), ".local", "ingest-report.json");
}

function classifiedDefaultPath() {
  return resolve(process.cwd(), ".local", "ingest-classified.json");
}

function ingestedFilePath() {
  return resolve(process.cwd(), "lib", "ingested-catalog.ts");
}

async function readInputs(files: string[]): Promise<string> {
  if (!files.length) {
    const chunks: Buffer[] = [];
    for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
    return Buffer.concat(chunks).toString("utf8");
  }
  const parts: string[] = [];
  for (const file of files) {
    const text = await readFile(resolve(file), "utf8");
    parts.push(text);
  }
  return parts.join("\n");
}

function existingIds() {
  return buildExistingIdentitySet(
    [...curatedCatalog, ...ingestedCatalogProjects],
    [...grokCatalogHeldLeads, ...ingestedHeldLeads],
  );
}

async function cmdCollect(files: string[]) {
  const text = await readInputs(files);
  const refs = extractForgeRefs(text);
  const shortLinks = extractShortLinks(text);
  const { unique, duplicates } = dedupeForgeRefs(refs, existingIds());
  const payload = {
    checkedAt: new Date().toISOString(),
    sources: files.map((file) => basename(file)),
    extracted: refs.length,
    shortLinks,
    unique: unique.map((ref) => ({
      origin: ref.origin,
      repo: ref.repo,
      source: ref.source,
      input: ref.input,
    })),
    duplicates: duplicates.map((row) => ({
      repo: row.ref.repo,
      source: row.ref.source,
      reason: row.reason,
    })),
  };
  await mkdir(resolve(process.cwd(), ".local"), { recursive: true });
  await writeFile(reportPath(), `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  console.log(
    `Extracted ${refs.length} repo link(s); ${unique.length} new; ${duplicates.length} duplicate(s) skipped.`,
  );
  console.log(`Wrote ${reportPath()}`);
}

async function cmdInspect(files: string[]) {
  let refs: ForgeRef[] = [];
  let shortLinks: string[] = [];
  if (files.length || process.stdin.isTTY === false) {
    const text = await readInputs(files);
    refs = extractForgeRefs(text);
    shortLinks = extractShortLinks(text);
  }
  if (!refs.length && !shortLinks.length) {
    const report = JSON.parse(await readFile(reportPath(), "utf8")) as {
      unique?: ForgeRef[];
      shortLinks?: string[];
    };
    refs = report.unique ?? [];
    shortLinks = report.shortLinks ?? [];
  }
  const token = githubToken();
  const fetcher = fetch;
  for (const link of shortLinks) {
    const unwrapped = await unwrapToPossibleForgeUrl(link, fetcher);
    const parsed = parseForgeRef(unwrapped);
    if (parsed) refs.push(parsed);
  }
  const { unique, duplicates } = dedupeForgeRefs(refs, existingIds());
  const outcomes = [];
  for (const ref of unique) {
    process.stderr.write(`inspect ${ref.origin}:${ref.repo}\n`);
    outcomes.push(await inspectForgeRef(ref, { token }));
  }
  const payload = {
    checkedAt: new Date().toISOString(),
    unique: unique.map((ref) => ({
      origin: ref.origin,
      repo: ref.repo,
      source: ref.source,
      input: ref.input,
    })),
    shortLinks,
    duplicates: duplicates.map((row) => ({
      repo: row.ref.repo,
      source: row.ref.source,
      reason: row.reason,
    })),
    outcomes,
  };
  await mkdir(resolve(process.cwd(), ".local"), { recursive: true });
  await writeFile(reportPath(), `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  const ready = outcomes.filter((row) => row.status === "ready").length;
  const held = outcomes.filter((row) => row.status === "held").length;
  const failed = outcomes.filter((row) => row.status === "failed").length;
  console.log(
    `Inspected ${outcomes.length}: ${ready} ready, ${held} held, ${failed} failed, ${duplicates.length} duplicate(s).`,
  );
  console.log(`Wrote ${reportPath()}`);
}

async function cmdApply(fileArg?: string) {
  const classifiedPath = resolve(fileArg || classifiedDefaultPath());
  const classified = JSON.parse(await readFile(classifiedPath, "utf8")) as
    | ClassifiedIngest[]
    | { entries: ClassifiedIngest[] };
  const entries = Array.isArray(classified) ? classified : classified.entries;
  const catalogIds = existingIds();
  const incomingProjects = [];
  const incomingHeld = [];
  for (const entry of entries) {
    if (entry.status === "hold" && entry.hold) {
      incomingHeld.push(entry.hold);
      continue;
    }
    if (entry.status === "publish" && entry.project) {
      incomingProjects.push(entry.project);
    }
  }
  const heldFromReport: IngestHeldLead[] = [];
  try {
    const report = JSON.parse(await readFile(reportPath(), "utf8")) as {
      outcomes?: { status: string }[];
    };
    for (const outcome of report.outcomes ?? []) {
      const lead = heldLeadFromOutcome(outcome as InspectOutcome);
      if (lead) heldFromReport.push(lead);
    }
  } catch {
    /* apply can run from classified file alone */
  }

  const { projects, skipped } = mergeIngested(
    ingestedCatalogProjects,
    incomingProjects,
    catalogIds,
  );
  const held = mergeHeld(ingestedHeldLeads, [...heldFromReport, ...incomingHeld]);
  await writeFile(ingestedFilePath(), serializeIngestedCatalogFile(projects, held), "utf8");
  console.log(
    `Catalog now has ${projects.length} ingested project(s), ${held.length} held lead(s). Skipped ${skipped.length}.`,
  );
  for (const row of skipped) console.log(`  skip ${row.id}: ${row.reason}`);
  console.log(`Wrote ${ingestedFilePath()}`);
}

async function cmdRun(files: string[]) {
  const inbox = files.length ? files : await listInboxFiles();
  if (!inbox.length) {
    process.stderr.write(
      `No bookmark export in ${ingestInboxDir()}\nDrop a Brave/Chrome HTML export or a URL list there, then run npm run ingest.\n`,
    );
    process.exit(1);
  }
  console.log(`Inbox ${ingestInboxDir()} (${inbox.map((file) => basename(file)).join(", ")})`);
  await cmdInspect(inbox);
}

async function cmdStatus() {
  const ids = existingIds();
  console.log(`Catalog identities: ${ids.size}`);
  console.log(`Ingested published: ${ingestedCatalogProjects.length}`);
  console.log(`Ingested held: ${ingestedHeldLeads.length}`);
}

function identitiesPath() {
  return resolve(process.cwd(), ".local", "catalog-identities.json");
}

async function cmdIdentities() {
  const identities = [...existingIds()].sort();
  await mkdir(resolve(process.cwd(), ".local"), { recursive: true });
  const payload = {
    generatedAt: new Date().toISOString(),
    count: identities.length,
    identities,
  };
  await writeFile(identitiesPath(), `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  console.log(`Wrote ${identitiesPath()} (${identities.length} identities)`);
}

const argv = process.argv.slice(2);
if (argv[0] === "-h" || argv[0] === "--help") {
  process.stdout.write(usage);
  process.exit(0);
}

const known = new Set(["run", "collect", "inspect", "apply", "status", "identities"]);
const command = !argv[0] || !known.has(argv[0]) ? "run" : argv[0];
const rest = !argv[0] || !known.has(argv[0]) ? argv : argv.slice(1);

try {
  if (command === "run") await cmdRun(rest);
  else if (command === "collect") await cmdCollect(rest.length ? rest : await listInboxFiles());
  else if (command === "inspect") await cmdInspect(rest.length ? rest : await listInboxFiles());
  else if (command === "apply") await cmdApply(rest[0]);
  else if (command === "status") await cmdStatus();
  else if (command === "identities") await cmdIdentities();
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : error}\n`);
  process.exit(1);
}

