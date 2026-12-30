import type { Project } from "./catalog.ts";
import {
  ImportError,
  importForgeRepository,
} from "./connect-repo-server.ts";
import { createDiscoveryService, DiscoveryError } from "./discovery-server.ts";
import { assessProjectHealth } from "./discovery-quality.ts";
import { inferTaxonomy } from "./taxonomy.ts";
import {
  type ForgeRef,
  type IngestHeldLead,
  identityKey,
  isRepoHostedMediaUrl,
  selectCover,
} from "./catalog-ingest.ts";

export type InspectOutcome = {
  input: string;
  identity: string;
  status: "ready" | "held" | "failed";
  reason?: string;
  inspected?: Project;
  coverFromRepo?: boolean;
  heuristic?: ReturnType<typeof inferTaxonomy>;
};

const SHORT_LINK_HOSTS = new Set(["t.co", "x.com", "www.x.com", "twitter.com", "www.twitter.com"]);

export async function unwrapToPossibleForgeUrl(
  input: string,
  fetcher: typeof fetch,
): Promise<string> {
  let current = input.trim();
  if (!/^https?:\/\//i.test(current)) return current;
  let host: string;
  try {
    host = new URL(current).hostname.toLowerCase();
  } catch {
    return current;
  }
  if (!SHORT_LINK_HOSTS.has(host) && !host.endsWith(".link")) return current;
  try {
    const response = await fetcher(current, {
      headers: { "User-Agent": "OpenSorts-Ingest/1.0", Accept: "text/html" },
      redirect: "follow",
      signal: AbortSignal.timeout(8000),
    });
    const finalUrl = response.url || current;
    const text = await response.text().catch(() => "");
    const bodyMatch = text.match(
      /https:\/\/(?:github|gitlab)\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+/,
    );
    return bodyMatch?.[0] ?? finalUrl;
  } catch {
    return current;
  }
}

function hold(input: string, identity: string, reason: string, inspected?: Project): InspectOutcome {
  return { input, identity, status: "held", reason, ...(inspected ? { inspected } : {}) };
}

function fail(input: string, identity: string, reason: string): InspectOutcome {
  return { input, identity, status: "failed", reason };
}

export async function inspectForgeRef(
  ref: ForgeRef,
  options: {
    token?: string;
    fetcher?: typeof fetch;
    githubInspect?: (repo: string) => Promise<Project>;
  } = {},
): Promise<InspectOutcome> {
  const fetcher = options.fetcher ?? fetch;
  const identity = identityKey(ref.origin, ref.repo);
  const unwrapped = await unwrapToPossibleForgeUrl(ref.input, fetcher);

  if (ref.origin === "github") {
    const inspect =
      options.githubInspect ??
      createDiscoveryService({
        fetcher,
        token: options.token ?? "",
        preferRefAndRaw: true,
      }).inspect;
    try {
      const project = await inspect(ref.repo);
      const health = assessProjectHealth(project);
      if (project.archived) {
        return hold(ref.input, identity, "Archived repository.", project);
      }
      if (project.fork) {
        return hold(ref.input, identity, "Fork — held so the canonical repo is cataloged instead.", project);
      }
      if (health.status === "stale") {
        return hold(ref.input, identity, "Stale (>2 years since last push).", project);
      }
      const evidence = project.evidence;
      if (!evidence?.licensePath || evidence.licenseStatus === "missing") {
        return hold(ref.input, identity, "No root license file pinned.", project);
      }
      const candidates = project.thumbnail ? [project.thumbnail] : [];
      const cover = selectCover({
        repo: project.repo,
        revision: evidence.revision,
        candidates,
      });
      const coverFromRepo = Boolean(
        cover && isRepoHostedMediaUrl(cover.url, project.repo),
      );
      const inspected: Project = cover
        ? { ...project, thumbnail: cover }
        : { ...project };
      if (!cover) delete inspected.thumbnail;
      const heuristic = inferTaxonomy(
        inspected.name,
        `${inspected.description} ${evidence.readmeExcerpt ?? ""}`,
        inspected.keywords,
      );
      return {
        input: unwrapped,
        identity: identityKey("github", project.repo),
        status: "ready",
        inspected,
        coverFromRepo,
        heuristic,
      };
    } catch (error) {
      const message =
        error instanceof DiscoveryError
          ? error.message
          : error instanceof Error
            ? error.message
            : "Inspection failed.";
      const status = error instanceof DiscoveryError ? error.status : 500;
      if (status === 404) return fail(ref.input, identity, message);
      if (status === 429) return fail(ref.input, identity, message);
      return fail(ref.input, identity, message);
    }
  }

  try {
    const preview = await importForgeRepository(unwrapped, {
      defaultOrigin: "gitlab",
      fetcher,
      privateToken: options.token,
    });
    if (preview.forgeVisibility === "private") {
      return hold(ref.input, identity, "Private GitLab project — not cataloged.");
    }
    return hold(
      ref.input,
      identityKey(preview.origin, preview.repo),
      "GitLab license pinning is not in the GitHub inspect path yet; held for a pinned license file.",
    );
  } catch (error) {
    const message =
      error instanceof ImportError
        ? error.message
        : error instanceof Error
          ? error.message
          : "GitLab import failed.";
    return fail(ref.input, identity, message);
  }
}

export function heldLeadFromOutcome(outcome: InspectOutcome): IngestHeldLead | null {
  if (outcome.status !== "held") return null;
  return {
    name: outcome.inspected?.name ?? outcome.identity,
    source: outcome.inspected?.source ?? `https://github.com/${outcome.identity.replace(/^github:/, "")}`,
    reason: outcome.reason ?? "Held.",
  };
}
