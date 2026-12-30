import type { Project, SourceEvidence } from "./catalog.ts";
import { parseForgeRepoInput, type ParsedForgeRepo } from "./connect-repo-server.ts";
import {
  canonicalProjectIdentity,
  normalizeRepoSlug,
} from "./discovery-quality.ts";
import { taxonomy } from "./taxonomy.ts";

const GITHUB_RESERVED_OWNERS = new Set([
  "about",
  "account",
  "apps",
  "codespaces",
  "collections",
  "copilot",
  "customer-stories",
  "education",
  "enterprise",
  "events",
  "explore",
  "features",
  "git-guides",
  "issues",
  "join",
  "login",
  "marketplace",
  "new",
  "notifications",
  "organizations",
  "orgs",
  "pricing",
  "pulls",
  "readme",
  "resources",
  "security",
  "settings",
  "site",
  "solutions",
  "sponsors",
  "stars",
  "team",
  "topics",
  "watching",
]);

const URL_IN_TEXT =
  /https?:\/\/[^\s<>"'`)\]]+/gi;
const BARE_FORGE =
  /(?:^|[\s"'<>(])((?:www\.)?(?:github\.com|gitlab\.com)\/[^\s<>"'`)\]]+)/gi;
const SHORT_LINK =
  /https?:\/\/(?:t\.co|(?:www\.)?(?:x|twitter)\.com)\/[^\s<>"'`)\]]+/gi;

export type ForgeRef = ParsedForgeRepo & {
  input: string;
};

export type IngestDecision =
  | "duplicate"
  | "ready"
  | "held"
  | "failed";

export type IngestHeldLead = {
  name: string;
  source: string;
  reason: string;
};

export type ClassifiedIngest = {
  status: "publish" | "hold";
  input?: string;
  project?: Project;
  hold?: IngestHeldLead;
};

export function identityKey(origin: "github" | "gitlab", repo: string): string {
  return `${origin}:${normalizeRepoSlug(repo)}`;
}

export function projectIdentityKeys(project: Pick<Project, "id" | "repo" | "source" | "origin">): string[] {
  const keys = new Set<string>();
  keys.add(canonicalProjectIdentity(project as Project));
  const origin = project.origin === "gitlab" || /gitlab\.com/i.test(project.source)
    ? "gitlab"
    : "github";
  keys.add(identityKey(origin, project.repo));
  if (project.id) keys.add(project.id.trim().toLowerCase());
  return [...keys];
}

export function buildExistingIdentitySet(
  projects: Iterable<Pick<Project, "id" | "repo" | "source" | "origin">>,
  held: Iterable<Pick<IngestHeldLead, "source">> = [],
): Set<string> {
  const ids = new Set<string>();
  for (const project of projects) {
    for (const key of projectIdentityKeys(project)) ids.add(key);
  }
  for (const lead of held) {
    const parsed = parseForgeRepoInput(lead.source);
    if (parsed) ids.add(identityKey(parsed.origin, parsed.repo));
  }
  return ids;
}

function stripUrlJunk(raw: string): string {
  return raw.replace(/[.,;:!?]+$/g, "").replace(/&amp;/g, "&");
}

export function parseForgeRef(raw: string): ForgeRef | null {
  const trimmed = stripUrlJunk(raw.trim());
  if (!trimmed) return null;
  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed.replace(/^\/+/, "")}`;
  let parsed: ParsedForgeRepo | null;
  try {
    parsed = parseForgeRepoInput(withScheme);
  } catch {
    parsed = null;
  }
  if (!parsed) parsed = parseForgeRepoInput(trimmed);
  if (!parsed) return null;
  if (parsed.origin === "github") {
    const owner = parsed.repo.split("/")[0]?.toLowerCase();
    if (owner && GITHUB_RESERVED_OWNERS.has(owner)) return null;
  }
  return { ...parsed, input: trimmed };
}

function collectFromString(text: string, found: ForgeRef[], seen: Set<string>) {
  const push = (raw: string) => {
    const ref = parseForgeRef(raw);
    if (!ref) return;
    const key = identityKey(ref.origin, ref.repo);
    if (seen.has(key)) return;
    seen.add(key);
    found.push(ref);
  };
  for (const match of text.matchAll(URL_IN_TEXT)) {
    push(match[0]);
  }
  for (const match of text.matchAll(/href\s*=\s*["']([^"']+)["']/gi)) {
    push(match[1]);
  }
  for (const match of text.matchAll(BARE_FORGE)) {
    push(match[1]);
  }
}

function walkBookmarkJson(value: unknown, found: ForgeRef[], seen: Set<string>) {
  if (!value) return;
  if (Array.isArray(value)) {
    for (const item of value) walkBookmarkJson(item, found, seen);
    return;
  }
  if (typeof value !== "object") return;
  const rec = value as Record<string, unknown>;
  for (const field of ["url", "uri", "href", "URL"]) {
    if (typeof rec[field] === "string") {
      collectFromString(rec[field], found, seen);
    }
  }
  for (const child of ["children", "roots", "bookmark_bar", "other", "synced"]) {
    if (rec[child]) walkBookmarkJson(rec[child], found, seen);
  }
  for (const nested of Object.values(rec)) {
    if (nested && typeof nested === "object") walkBookmarkJson(nested, found, seen);
  }
}

/** Extract unique GitHub/GitLab repos from paste, Netscape HTML, or Chrome JSON. */
export function extractForgeRefs(input: string): ForgeRef[] {
  const found: ForgeRef[] = [];
  const seen = new Set<string>();
  const trimmed = input.trim();
  if (!trimmed) return found;
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      walkBookmarkJson(JSON.parse(trimmed), found, seen);
      if (found.length) return found;
    } catch {
      /* fall through to text scan */
    }
  }
  collectFromString(trimmed, found, seen);
  return found;
}

/** t.co / X links that may wrap a repo URL after redirect. */
export function extractShortLinks(input: string): string[] {
  const seen = new Set<string>();
  const links: string[] = [];
  for (const match of input.matchAll(SHORT_LINK)) {
    const url = stripUrlJunk(match[0]);
    const key = url.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    links.push(url);
  }
  for (const match of input.matchAll(/href\s*=\s*["']([^"']+)["']/gi)) {
    const href = stripUrlJunk(match[1]);
    if (!SHORT_LINK.test(href)) continue;
    SHORT_LINK.lastIndex = 0;
    const key = href.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    links.push(href);
  }
  return links;
}

export type DedupeResult = {
  unique: ForgeRef[];
  duplicates: { ref: ForgeRef; reason: string }[];
};

export function dedupeForgeRefs(
  refs: ForgeRef[],
  existing: Set<string>,
): DedupeResult {
  const unique: ForgeRef[] = [];
  const duplicates: { ref: ForgeRef; reason: string }[] = [];
  const inbox = new Set<string>();
  for (const ref of refs) {
    const key = identityKey(ref.origin, ref.repo);
    if (inbox.has(key)) {
      duplicates.push({ ref, reason: `Duplicate in this inbox (${key}).` });
      continue;
    }
    inbox.add(key);
    if (existing.has(key) || existing.has(ref.source.toLowerCase())) {
      duplicates.push({
        ref,
        reason: `Already in the OpenSorts catalog (${key}).`,
      });
      continue;
    }
    unique.push(ref);
  }
  return { unique, duplicates };
}

const SOCIAL_PREVIEW =
  /\b(og-image|og_image|opengraph|social-preview|social_preview|repository-images\.githubusercontent)\b/i;

export function isRepoHostedMediaUrl(url: string, repo?: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") return false;
  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname;
  if (SOCIAL_PREVIEW.test(url)) return false;
  if (host === "raw.githubusercontent.com") {
    if (!repo) return true;
    return path.toLowerCase().startsWith(`/${repo.toLowerCase()}/`);
  }
  if (
    host === "user-images.githubusercontent.com" ||
    host === "user-attachments.githubusercontent.com"
  ) {
    return true;
  }
  if (host === "github.com") {
    return /\/(blob|raw|user-attachments)\//i.test(path);
  }
  if (host === "gitlab.com") {
    return /\/-\/raw\//i.test(path) || /\/uploads\//i.test(path);
  }
  return false;
}

export function pinGithubRawUrl(
  url: string,
  repo: string,
  revision: string,
): string {
  if (!/^[a-f0-9]{40}$/i.test(revision)) return url;
  try {
    const parsed = new URL(url);
    if (parsed.hostname.toLowerCase() !== "raw.githubusercontent.com") return url;
    const parts = parsed.pathname.split("/").filter(Boolean);
    if (parts.length < 3) return url;
    const slug = `${parts[0]}/${parts[1]}`;
    if (slug.toLowerCase() !== repo.toLowerCase()) return url;
    parts[2] = revision;
    parsed.pathname = `/${parts.join("/")}`;
    return parsed.toString();
  } catch {
    return url;
  }
}

export function selectCover(options: {
  repo: string;
  revision?: string | null;
  candidates: NonNullable<Project["thumbnail"]>[];
}): NonNullable<Project["thumbnail"]> | undefined {
  const pinned = options.candidates.map((thumb) => {
    const url = options.revision
      ? pinGithubRawUrl(thumb.url, options.repo, options.revision)
      : thumb.url;
    return { ...thumb, url };
  });
  const fromRepo = pinned.filter((thumb) =>
    isRepoHostedMediaUrl(thumb.url, options.repo),
  );
  const preferred =
    fromRepo.find((thumb) => thumb.kind === "screenshot") ??
    fromRepo.find((thumb) => thumb.animated) ??
    fromRepo.find((thumb) => thumb.kind === "media") ??
    fromRepo[0];
  if (preferred) return preferred;
  const fallback = pinned.find(
    (thumb) => !SOCIAL_PREVIEW.test(thumb.url) && thumb.kind !== "header",
  );
  return fallback;
}

const validCategoryIds = new Set(taxonomy.map((c) => c.id));
const validCategoryNames = new Set(taxonomy.map((c) => c.name));

export function validatePublishableProject(
  project: Project,
  existing: Set<string>,
): string[] {
  const problems: string[] = [];
  const keys = projectIdentityKeys(project);
  if (keys.some((key) => existing.has(key))) {
    problems.push("Duplicate of an existing catalog identity.");
  }
  if (!project.source?.startsWith("https://")) {
    problems.push("Missing https source URL.");
  }
  if (!project.repo) problems.push("Missing repo slug.");
  if (!validCategoryNames.has(project.category)) {
    problems.push(`Unknown category ${project.category}.`);
  }
  if (!project.categoryIds?.length) {
    problems.push("Need at least one taxonomy categoryId.");
  }
  for (const id of project.categoryIds ?? []) {
    if (!validCategoryIds.has(id)) problems.push(`Unknown categoryId ${id}.`);
  }
  const evidence: SourceEvidence | undefined = project.evidence;
  if (!evidence?.revision || !/^[a-f0-9]{40}$/i.test(evidence.revision)) {
    problems.push("Missing pinned commit SHA.");
  }
  if (!evidence?.licensePath) {
    problems.push("Missing pinned license path.");
  }
  if (evidence?.licenseStatus === "missing") {
    problems.push("License file missing; hold this lead.");
  }
  if (project.license && evidence?.license && project.license !== evidence.license) {
    problems.push("Card license does not match pinned license evidence.");
  }
  if (evidence?.licenseStatus === "custom-or-unrecognized" && project.license) {
    problems.push("Do not assign SPDX when the pinned file is unrecognized.");
  }
  if (evidence?.licenseStatus === "dual-or-multi-file" && project.license) {
    problems.push("Do not stamp a single SPDX on dual/multi license files.");
  }
  if (project.thumbnail) {
    const repoHosted = isRepoHostedMediaUrl(project.thumbnail.url, project.repo);
    if (!repoHosted && isRepoHostedMediaUrl(project.thumbnail.url)) {
      /* other-repo raw URL */
      problems.push("Cover must come from this repository.");
    } else if (!repoHosted && SOCIAL_PREVIEW.test(project.thumbnail.url)) {
      problems.push("GitHub social-preview images are not screenshots.");
    }
  }
  if (project.vetted === true && problems.length) {
    problems.push("Cannot mark vetted while gates fail.");
  }
  return problems;
}

export function mergeIngested(
  existing: Project[],
  incoming: Project[],
  catalogIds: Set<string>,
): { projects: Project[]; skipped: { id: string; reason: string }[] } {
  const projects = [...existing];
  const skipped: { id: string; reason: string }[] = [];
  const ingestedIds = buildExistingIdentitySet(existing);
  const allIds = new Set([...catalogIds, ...ingestedIds]);
  for (const project of incoming) {
    const keys = projectIdentityKeys(project);
    if (keys.some((key) => ingestedIds.has(key))) {
      skipped.push({
        id: project.id,
        reason: "Already in ingested catalog.",
      });
      continue;
    }
    const problems = validatePublishableProject(project, allIds);
    if (problems.length) {
      skipped.push({ id: project.id, reason: problems.join(" ") });
      continue;
    }
    projects.push(project);
    for (const key of keys) {
      ingestedIds.add(key);
      allIds.add(key);
    }
  }
  return { projects, skipped };
}

export function mergeHeld(
  existing: IngestHeldLead[],
  incoming: IngestHeldLead[],
): IngestHeldLead[] {
  const seen = new Set(
    existing.flatMap((lead) => {
      const ref = parseForgeRef(lead.source);
      return ref ? [identityKey(ref.origin, ref.repo)] : [];
    }),
  );
  const merged = [...existing];
  for (const lead of incoming) {
    const ref = parseForgeRef(lead.source);
    const key = ref ? identityKey(ref.origin, ref.repo) : lead.source.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(lead);
  }
  return merged;
}

export function serializeIngestedCatalogFile(
  projects: Project[],
  held: IngestHeldLead[],
): string {
  return `import type { Project } from "./catalog.ts";

/** Owner ingest held leads (no Explore card). */
export const ingestedHeldLeads: {
  name: string;
  source: string;
  reason: string;
}[] = ${JSON.stringify(held, null, 2)};

/**
 * Owner-ingest catalog rows, appended by \`npm run ingest -- apply\`.
 * Do not edit by pasting GitHub metadata; use the inspect + apply pipeline.
 */
export const ingestedCatalogProjects: Project[] = ${JSON.stringify(projects, null, 2)};
`;
}
