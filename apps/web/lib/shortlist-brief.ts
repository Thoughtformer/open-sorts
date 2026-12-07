import type { Project } from "./catalog.ts";
import { DiscoveryError, validRepo } from "./discovery-server.ts";
import { formatPinnedLicenseEvidence } from "./workspace-handoff.ts";

export const shortlistMaxItems = 20;

export type ShortlistParsedRow =
  | { line: number; input: string; ok: true; repo: string }
  | { line: number; input: string; ok: false; repo: string | null; reason: string };

export type ShortlistRowResult =
  | {
      line: number;
      input: string;
      repo: string;
      status: "verified";
      project: Project;
      renamedFrom?: string;
    }
  | {
      line: number;
      input: string;
      repo: string | null;
      status: "failed";
      httpStatus?: number;
      reason: string;
      retryAt?: string;
    };

export type ShortlistVerifyResult = {
  rows: ShortlistRowResult[];
  markdown: string;
  checkedAt: string;
  summary: {
    total: number;
    verified: number;
    failed: number;
    rateLimited: number;
  };
};

function asQuotedText(value: string) {
  return value.split(/\r\n|\r|\n/).map((line) => `> ${line}`).join("\n");
}

function parseSingleGitHubEntry(raw: string): { repo: string } | { error: string } {
  const trimmed = raw.trim().replace(/^[-*•]\s+/, "").trim();
  if (!trimmed) return { error: "Empty entry." };
  if (trimmed.length > 300) return { error: "Line is too long (max 300 characters)." };

  if (!trimmed.includes("://")) {
    const cleaned = trimmed.replace(/\.git$/i, "").replace(/^\/+|\/+$/g, "");
    if (validRepo(cleaned)) return { repo: cleaned };
    return {
      error: "Enter a public https://github.com/owner/repo URL or owner/repo slug.",
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { error: "Unreadable URL." };
  }
  if (parsed.protocol !== "https:") {
    return { error: "Only https://github.com repository URLs are supported." };
  }
  if (parsed.hostname.toLowerCase() !== "github.com") {
    return { error: `Unsupported host (${parsed.hostname}); only public github.com repositories are supported.` };
  }
  if (parsed.username || parsed.password || parsed.port) {
    return { error: "URL credentials and custom ports are not allowed." };
  }
  const segments = parsed.pathname.split("/").filter(Boolean);
  if (segments.length < 2) {
    return { error: "GitHub URL must include both owner and repository name." };
  }
  const owner = segments[0];
  const repoName = segments[1].replace(/\.git$/i, "");
  const slug = `${owner}/${repoName}`;
  if (!validRepo(slug)) {
    return { error: "Invalid GitHub owner/repo path." };
  }
  return { repo: slug };
}

export function parseGitHubShortlist(
  input: string,
  maxItems = shortlistMaxItems,
): ShortlistParsedRow[] {
  const lines = input.split(/\r\n|\r|\n/);
  const rows: ShortlistParsedRow[] = [];
  const seen = new Set<string>();
  let acceptedCount = 0;

  for (let idx = 0; idx < lines.length; idx++) {
    const raw = lines[idx].trim();
    if (!raw || raw.startsWith("#")) continue;
    const line = idx + 1;
    const parsed = parseSingleGitHubEntry(raw);
    if ("error" in parsed) {
      rows.push({ line, input: raw, ok: false, repo: null, reason: parsed.error });
      continue;
    }
    const key = parsed.repo.toLowerCase();
    if (seen.has(key)) {
      rows.push({
        line,
        input: raw,
        ok: false,
        repo: parsed.repo,
        reason: `Duplicate entry for ${parsed.repo} (already listed above).`,
      });
      continue;
    }
    if (acceptedCount >= maxItems) {
      rows.push({
        line,
        input: raw,
        ok: false,
        repo: parsed.repo,
        reason: `Shortlist limit is ${maxItems} repositories per run; split the remaining lines into a second pass.`,
      });
      continue;
    }
    seen.add(key);
    acceptedCount++;
    rows.push({ line, input: raw, ok: true, repo: parsed.repo });
  }
  return rows;
}

export function buildShortlistBrief({
  goal = "",
  rows,
  checkedAt,
}: {
  goal?: string;
  rows: readonly ShortlistRowResult[];
  checkedAt: string;
}) {
  const verified = rows.filter(
    (row): row is Extract<ShortlistRowResult, { status: "verified" }> =>
      row.status === "verified",
  );
  const failed = rows.filter(
    (row): row is Extract<ShortlistRowResult, { status: "failed" }> =>
      row.status === "failed",
  );
  const rateLimited = failed.filter((row) => row.httpStatus === 429).length;

  const verifiedBlocks = verified.map((row) => {
    const project = row.project;
    const url = project.source;
    const lic = formatPinnedLicenseEvidence(project, url);
    const parts = [
      asQuotedText(`${project.name} (line ${row.line})`),
      `- Source: <${url.replaceAll(">", "%3E")}>`,
    ];
    if (row.renamedFrom && row.renamedFrom.toLowerCase() !== project.repo.toLowerCase()) {
      parts.push(
        `- Canonical repository: \`${project.repo}\` (redirected from \`${row.renamedFrom}\`)`,
      );
    }
    const statusFlags = [
      ...(project.archived ? ["Archived (read-only / unmaintained)"] : []),
      ...(project.fork ? ["Fork (verify upstream origin and divergence)"] : []),
    ];
    if (statusFlags.length) {
      parts.push(`- Repository status: ${statusFlags.join("; ")}`);
    }
    if (lic.pinned && lic.revision) {
      parts.push(`- Pinned revision: \`${lic.revision}\``);
    }
    parts.push("- Pinned license evidence:", asQuotedText(lic.label));
    parts.push("- Scope: repository license evidence only. Model, media, data, and third-party terms were not checked.");
    parts.push(
      lic.licenseUrl
        ? `- Pinned license file: <${lic.licenseUrl}>`
        : "- Pinned license file unavailable",
    );
    if (lic.additionalLicenseUrls.length) {
      parts.push(
        `- Additional pinned license/copyright files: ${lic.additionalLicenseUrls.map((u) => `<${u}>`).join(", ")}`,
      );
    }
    if (lic.licenseExcerpt) {
      parts.push(
        "- Pinned license excerpt (first lines, verify full file):",
        asQuotedText(lic.licenseExcerpt),
      );
    }
    parts.push(
      lic.checkedAt
        ? `- Checked at: ${lic.checkedAt}`
        : "- Source check date unavailable",
    );
    if (project.evidence?.retrievalMode) {
      parts.push(`- Retrieval mode: \`${project.evidence.retrievalMode}\``);
    }
    if (project.description) {
      parts.push(
        "- Project description (source metadata, verify before relying on it):",
        asQuotedText(project.description),
      );
    }
    return parts.join("\n");
  });

  const failedBlocks = failed.map((row) => {
    const statusTag = row.httpStatus ? `HTTP ${row.httpStatus}` : "Invalid / skipped";
    const retryNote = row.retryAt ? ` (retry after ${row.retryAt})` : "";
    return `- Line ${row.line} — \`${row.input.replaceAll("`", "'")}\`: **${statusTag}** — ${row.reason}${retryNote}`;
  });

  return (
    [
      "# OpenSorts verified shortlist brief",
      ...(goal.trim() ? ["## Goal", asQuotedText(goal.trim().slice(0, 600))] : []),
      "## Verification summary",
      [
        `- Checked at: ${checkedAt}`,
        `- Submitted entries: ${rows.length}`,
        `- Verified: ${verified.length}`,
        `- Unverified / failed: ${failed.length}${rateLimited ? ` (${rateLimited} rate-limited)` : ""}`,
        "- No entries were silently dropped.",
      ].join("\n"),
      `## Verified repositories (${verified.length})`,
      ...(verifiedBlocks.length
        ? verifiedBlocks
        : ["No repositories could be verified in this run."]),
      `## Unverified or failed entries (${failed.length})`,
      ...(failedBlocks.length
        ? failedBlocks
        : ["None — every submitted entry was verified."]),
      "## Reuse and rights notice",
      "Pinned license files and metadata are recorded as evidence only. Verify full license texts, dual/custom terms, bundled third-party dependencies, and separate model/data terms before reuse. No upstream code was executed or bundled.",
    ].join("\n\n") + "\n"
  );
}

export async function verifyGitHubShortlist({
  input,
  goal = "",
  inspectRepo,
  now = Date.now,
  maxItems = shortlistMaxItems,
}: {
  input: string;
  goal?: string;
  inspectRepo: (repo: string) => Promise<Project>;
  now?: () => number;
  maxItems?: number;
}): Promise<ShortlistVerifyResult> {
  const parsed = parseGitHubShortlist(input, maxItems);
  const rows: ShortlistRowResult[] = [];
  let activeRateLimit: { message: string; retryAt?: string } | null = null;

  for (const item of parsed) {
    if (!item.ok) {
      rows.push({
        line: item.line,
        input: item.input,
        repo: item.repo,
        status: "failed",
        reason: item.reason,
      });
      continue;
    }
    if (activeRateLimit) {
      rows.push({
        line: item.line,
        input: item.input,
        repo: item.repo,
        status: "failed",
        httpStatus: 429,
        reason: activeRateLimit.message,
        retryAt: activeRateLimit.retryAt,
      });
      continue;
    }
    try {
      const project = await inspectRepo(item.repo);
      rows.push({
        line: item.line,
        input: item.input,
        repo: project.repo,
        status: "verified",
        project,
        ...(project.repo.toLowerCase() !== item.repo.toLowerCase()
          ? { renamedFrom: item.repo }
          : {}),
      });
    } catch (error) {
      const known = error instanceof DiscoveryError;
      const httpStatus = known ? error.status : 500;
      const reason = known
        ? error.message
        : "Repository inspection failed unexpectedly.";
      const retryAt = known ? error.retryAt : undefined;
      if (httpStatus === 429) {
        activeRateLimit = { message: reason, retryAt };
      }
      rows.push({
        line: item.line,
        input: item.input,
        repo: item.repo,
        status: "failed",
        httpStatus,
        reason,
        retryAt,
      });
    }
  }

  const checkedAt = new Date(now()).toISOString();
  const verified = rows.filter((r) => r.status === "verified").length;
  const failed = rows.length - verified;
  const rateLimited = rows.filter(
    (r) => r.status === "failed" && r.httpStatus === 429,
  ).length;
  const markdown = buildShortlistBrief({ goal, rows, checkedAt });
  return {
    rows,
    markdown,
    checkedAt,
    summary: { total: rows.length, verified, failed, rateLimited },
  };
}
