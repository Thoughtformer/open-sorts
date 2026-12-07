import type { Project, SourceEvidence } from "./catalog.ts";
import type { ConnectedProject } from "./workspace-extensions.ts";
import { formatPinnedLicenseEvidence } from "./workspace-handoff.ts";

export type LicenseCheckStatus =
  | "checking"
  | "verified"
  | "unknown"
  | "auth-required"
  | "rate-limited"
  | "unsupported-host"
  | "failed";

export type LicenseScopeBreakdown = {
  code: string;
  assets: string;
  dependencies: string;
  models: string;
};

export type LicenseReportEntry = {
  projectId: string;
  projectName: string;
  repo: string;
  source: string;
  origin: "github" | "gitlab" | "other";
  privateScoped: boolean;
  status: LicenseCheckStatus;
  detectedLicense: string | null;
  licenseStatus?:
    | "single-spdx"
    | "dual-or-multi-file"
    | "custom-or-unrecognized"
    | "missing";
  plainEnglishSummary: string;
  scopeBreakdown: LicenseScopeBreakdown;
  revision?: string;
  licensePath?: string | null;
  licenseUrl?: string | null;
  additionalLicenseUrls?: string[];
  licenseExcerpt?: string;
  archived?: boolean;
  fork?: boolean;
  requestedRepo?: string;
  checkedAt?: string;
  error?: string;
  retryAt?: string;
};

export type BoardLicensingReport = {
  updatedAt: string;
  entries: LicenseReportEntry[];
};

export type NoteMetaPreferences = {
  showDate: boolean;
  showTime: boolean;
};

export const noteMetaPrefsStorageKey = "open-sorts.note-meta-prefs.v1";
export const noteDisclaimerDismissedKey = "open-sorts.note-disclaimer-dismissed.v1";

function isConnected(project: Project): project is ConnectedProject {
  return (project as Partial<ConnectedProject>).connected === true;
}

export function detectProjectOrigin(project: Project): "github" | "gitlab" | "other" {
  const src = (project.source || "").toLowerCase();
  if (project.origin === "gitlab" || src.includes("gitlab.com/")) return "gitlab";
  if (src.startsWith("https://github.com/")) return "github";
  return "other";
}

export function explainCodeLicensePlainEnglish(
  license: string | null | undefined,
  licenseStatus: LicenseReportEntry["licenseStatus"],
  pinned: boolean,
  privateScoped: boolean,
): string {
  if (privateScoped) {
    return license
      ? `Private repository metadata lists ${license} for code. OpenSorts does not cache or inspect private files on shared infrastructure; confirm the repository's own LICENSE files directly.`
      : "Private repository with no declared code license in metadata. All rights remain with the repository owner unless an explicit license file is present.";
  }

  if (licenseStatus === "dual-or-multi-file") {
    return "Multiple or dual license files were found in the repository root. Different parts of the codebase—or alternative licensing choices—may apply; read every pinned license file before reuse.";
  }
  if (licenseStatus === "custom-or-unrecognized") {
    return "A custom or non-standard license file was detected. Do not assume permissive reuse rights—read the pinned license text in full before using the code.";
  }

  const spdx = (license ?? "").trim();
  const upper = spdx.toUpperCase();
  const basis = pinned ? "Pinned root license evidence" : "Unpinned repository metadata (not yet commit-pinned)";

  if (!spdx || licenseStatus === "missing") {
    return "No confirmed open-source code license was found. Public visibility is not reuse permission—do not reuse the code without checking upstream terms or obtaining permission.";
  }
  if (upper === "CC0-1.0" || upper === "CC0") {
    return `${basis} indicates CC0-1.0 (public-domain dedication). CC0 is distinct from MIT/Apache/GPL licenses—verify the pinned file and check for any patent or trademark exclusions.`;
  }
  if (/^(MIT|BSD-|ISC|0BSD|UNLICENSE|ZLIB)/.test(upper)) {
    return `${basis} indicates ${spdx} (permissive open-source code license). Typically allows reuse and modification when you keep required copyright and license notices.`;
  }
  if (/^APACHE-2\.0/.test(upper)) {
    return `${basis} indicates Apache-2.0 (permissive code license with explicit patent grant and NOTICE preservation requirements). Keep attribution, LICENSE, and NOTICE files when reusing.`;
  }
  if (/^(A?L?GPL-|MPL-|EUPL-|CDDL-|EPL-|OSL-)/.test(upper)) {
    return `${basis} indicates ${spdx} (copyleft / share-alike code license). Modifying or distributing code may require sharing source changes under compatible terms—review the pinned license text.`;
  }
  return `${basis} lists ${spdx}. Inspect the full pinned license file to confirm obligations, attribution, and compatibility before reusing code.`;
}

export function buildScopeBreakdown(params: {
  license: string | null | undefined;
  licenseStatus?: LicenseReportEntry["licenseStatus"];
  pinned: boolean;
  privateScoped: boolean;
}): LicenseScopeBreakdown {
  return {
    code: explainCodeLicensePlainEnglish(
      params.license,
      params.licenseStatus,
      params.pinned,
      params.privateScoped,
    ),
    assets:
      "Artwork, icons, fonts, audio, screenshots, logos, trademarks, and documentation are often licensed separately from source code. Check asset folders, credits, and brand guidelines before reusing.",
    dependencies:
      "Third-party packages, libraries, submodules, and build tools have their own licenses that are not audited by a root repository license check. Inspect lockfiles and package manifests.",
    models:
      "AI/ML weights, checkpoints, datasets, and sample media (if included or downloaded by this project) frequently carry separate model or data licenses outside the code license.",
  };
}

export function buildLicenseReportEntry(
  project: Project,
  options: {
    status?: LicenseCheckStatus;
    evidence?: SourceEvidence;
    error?: string;
    retryAt?: string;
    checkedAt?: string;
  } = {},
): LicenseReportEntry {
  const connected = isConnected(project);
  const privateScoped = connected && project.forgeVisibility === "private";
  const origin = detectProjectOrigin(project);
  const evidence = options.evidence ?? project.evidence;
  const effectiveProject: Project = evidence ? { ...project, evidence } : project;
  const pinnedInfo =
    !privateScoped && origin === "github"
      ? formatPinnedLicenseEvidence(effectiveProject, project.source)
      : null;

  const hasValidPinnedEvidence = Boolean(
    pinnedInfo && pinnedInfo.pinned && pinnedInfo.revision,
  );

  let status: LicenseCheckStatus;
  if (options.status) {
    status = options.status;
  } else if (privateScoped) {
    status = project.license ? "verified" : "unknown";
  } else if (origin !== "github") {
    status = "unsupported-host";
  } else if (hasValidPinnedEvidence) {
    status =
      evidence?.licenseStatus === "missing" || (!evidence?.license && !pinnedInfo?.licenseUrl)
        ? "unknown"
        : "verified";
  } else {
    status = "checking";
  }

  const detectedLicense = privateScoped
    ? (project.license ?? null)
    : (evidence?.license ?? project.license ?? null);
  const licenseStatus = evidence?.licenseStatus;

  const scopeBreakdown = buildScopeBreakdown({
    license: detectedLicense,
    licenseStatus,
    pinned: hasValidPinnedEvidence,
    privateScoped,
  });

  let plainEnglishSummary: string;
  if (status === "checking") {
    plainEnglishSummary =
      "Checking commit-pinned repository license evidence in the background…";
  } else if (privateScoped) {
    plainEnglishSummary = detectedLicense
      ? `Private repository (${project.repo}): metadata lists ${detectedLicense}. Report stays strictly account-scoped and private files are never cached or shared.`
      : `Private repository (${project.repo}): no code license listed in metadata. Report stays strictly account-scoped.`;
  } else if (status === "auth-required") {
    plainEnglishSummary = detectedLicense
      ? `Automatic commit-pinned verification requires signing in (${options.error || "Sign in to inspect sources"}). Unpinned catalog metadata lists ${detectedLicense}, which has not been commit-pinned yet.`
      : `Automatic commit-pinned verification requires signing in (${options.error || "Sign in to inspect sources"}). Code license remains unverified.`;
  } else if (status === "rate-limited") {
    plainEnglishSummary = detectedLicense
      ? `GitHub inspection quota is temporarily paused. Unpinned metadata lists ${detectedLicense}; retry after the cooldown to record commit-pinned license files.`
      : `GitHub inspection quota is temporarily paused. Retry after the cooldown to check commit-pinned license files.`;
  } else if (status === "unsupported-host") {
    plainEnglishSummary = detectedLicense
      ? `Commit-pinned license file extraction currently supports GitHub only. Catalog metadata lists ${detectedLicense} for this ${origin === "gitlab" ? "GitLab" : "external"} project—verify directly at the source link.`
      : `Commit-pinned license file extraction currently supports GitHub only. License is unknown—verify directly at the source link.`;
  } else if (status === "failed") {
    plainEnglishSummary = detectedLicense
      ? `Background license check failed (${options.error || "upstream lookup failed"}). Unpinned metadata lists ${detectedLicense}; retry to verify commit-pinned files.`
      : `Background license check failed (${options.error || "upstream lookup failed"}). License remains unknown until verified.`;
  } else if (status === "verified" && pinnedInfo) {
    plainEnglishSummary = `${pinnedInfo.label}. Verified against commit ${pinnedInfo.revision?.slice(0, 10)}. Review full license text, assets, dependencies, and models separately.`;
  } else {
    plainEnglishSummary =
      "No verified root license file was confirmed. Do not assume public visibility grants reuse rights—check the original repository directly.";
  }

  return {
    projectId: project.id,
    projectName: project.name,
    repo: project.repo,
    source: project.source,
    origin,
    privateScoped,
    status,
    detectedLicense,
    ...(licenseStatus ? { licenseStatus } : {}),
    plainEnglishSummary,
    scopeBreakdown,
    ...(pinnedInfo?.revision ? { revision: pinnedInfo.revision } : {}),
    ...(evidence?.licensePath !== undefined ? { licensePath: evidence.licensePath } : {}),
    ...(pinnedInfo?.licenseUrl ? { licenseUrl: pinnedInfo.licenseUrl } : {}),
    ...(pinnedInfo?.additionalLicenseUrls.length
      ? { additionalLicenseUrls: pinnedInfo.additionalLicenseUrls }
      : {}),
    ...(pinnedInfo?.licenseExcerpt ? { licenseExcerpt: pinnedInfo.licenseExcerpt } : {}),
    ...(project.archived ? { archived: true } : {}),
    ...(project.fork ? { fork: true } : {}),
    ...(project.requestedRepo ? { requestedRepo: project.requestedRepo } : {}),
    checkedAt:
      options.checkedAt ??
      pinnedInfo?.checkedAt ??
      (status !== "checking" ? new Date().toISOString() : undefined),
    ...(options.error ? { error: options.error.slice(0, 400) } : {}),
    ...(options.retryAt ? { retryAt: options.retryAt.slice(0, 40) } : {}),
  };
}

const validStatuses = new Set<LicenseCheckStatus>([
  "checking",
  "verified",
  "unknown",
  "auth-required",
  "rate-limited",
  "unsupported-host",
  "failed",
]);

function safeHttpsUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const u = new URL(value.trim());
    if (u.protocol !== "https:" || u.username || u.password || u.port) return null;
    if (u.hostname === "localhost" || !u.hostname.includes(".")) return null;
    return u.href;
  } catch {
    return null;
  }
}

export function sanitizeLicensingReport(raw: unknown): BoardLicensingReport | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.entries)) return undefined;
  const seen = new Set<string>();
  const entries: LicenseReportEntry[] = [];

  for (const item of obj.entries.slice(0, 40)) {
    if (!item || typeof item !== "object") continue;
    const e = item as Record<string, unknown>;
    const projectId =
      typeof e.projectId === "string" && /^[a-zA-Z0-9:._/-]{1,120}$/.test(e.projectId)
        ? e.projectId
        : null;
    const projectName =
      typeof e.projectName === "string" ? e.projectName.trim().slice(0, 120) : "";
    const repo = typeof e.repo === "string" ? e.repo.trim().slice(0, 200) : "";
    const source = safeHttpsUrl(e.source);
    if (!projectId || !projectName || !source || seen.has(projectId)) continue;
    seen.add(projectId);

    const status: LicenseCheckStatus =
      typeof e.status === "string" && validStatuses.has(e.status as LicenseCheckStatus)
        ? (e.status as LicenseCheckStatus)
        : "unknown";
    const origin =
      e.origin === "github" || e.origin === "gitlab" ? e.origin : "other";
    const privateScoped = e.privateScoped === true;
    const detectedLicense =
      typeof e.detectedLicense === "string" ? e.detectedLicense.slice(0, 80) : null;
    const licenseStatus =
      e.licenseStatus === "single-spdx" ||
      e.licenseStatus === "dual-or-multi-file" ||
      e.licenseStatus === "custom-or-unrecognized" ||
      e.licenseStatus === "missing"
        ? e.licenseStatus
        : undefined;
    const revision =
      typeof e.revision === "string" && /^[a-f0-9]{40}$/i.test(e.revision)
        ? e.revision
        : undefined;
    const licenseUrl = safeHttpsUrl(e.licenseUrl);
    const additionalLicenseUrls = Array.isArray(e.additionalLicenseUrls)
      ? e.additionalLicenseUrls
          .map(safeHttpsUrl)
          .filter((u): u is string => Boolean(u))
          .slice(0, 8)
      : undefined;
    const fallbackBreakdown = buildScopeBreakdown({
      license: detectedLicense,
      licenseStatus,
      pinned: Boolean(revision),
      privateScoped,
    });
    const sb = (e.scopeBreakdown ?? {}) as Record<string, unknown>;
    const scopeBreakdown: LicenseScopeBreakdown = {
      code:
        typeof sb.code === "string" && sb.code.trim()
          ? sb.code.trim().slice(0, 600)
          : fallbackBreakdown.code,
      assets:
        typeof sb.assets === "string" && sb.assets.trim()
          ? sb.assets.trim().slice(0, 600)
          : fallbackBreakdown.assets,
      dependencies:
        typeof sb.dependencies === "string" && sb.dependencies.trim()
          ? sb.dependencies.trim().slice(0, 600)
          : fallbackBreakdown.dependencies,
      models:
        typeof sb.models === "string" && sb.models.trim()
          ? sb.models.trim().slice(0, 600)
          : fallbackBreakdown.models,
    };

    entries.push({
      projectId,
      projectName,
      repo,
      source,
      origin,
      privateScoped,
      status,
      detectedLicense,
      ...(licenseStatus ? { licenseStatus } : {}),
      plainEnglishSummary:
        typeof e.plainEnglishSummary === "string" && e.plainEnglishSummary.trim()
          ? e.plainEnglishSummary.trim().slice(0, 600)
          : scopeBreakdown.code,
      scopeBreakdown,
      ...(revision ? { revision } : {}),
      ...(typeof e.licensePath === "string" ? { licensePath: e.licensePath.slice(0, 300) } : {}),
      ...(licenseUrl ? { licenseUrl } : {}),
      ...(additionalLicenseUrls?.length ? { additionalLicenseUrls } : {}),
      ...(typeof e.licenseExcerpt === "string"
        ? { licenseExcerpt: e.licenseExcerpt.slice(0, 400) }
        : {}),
      ...(e.archived === true ? { archived: true } : {}),
      ...(e.fork === true ? { fork: true } : {}),
      ...(typeof e.requestedRepo === "string"
        ? { requestedRepo: e.requestedRepo.slice(0, 200) }
        : {}),
      ...(typeof e.checkedAt === "string" && Number.isFinite(Date.parse(e.checkedAt))
        ? { checkedAt: e.checkedAt.slice(0, 40) }
        : {}),
      ...(typeof e.error === "string" && e.error.trim()
        ? { error: e.error.trim().slice(0, 400) }
        : {}),
      ...(typeof e.retryAt === "string" && Number.isFinite(Date.parse(e.retryAt))
        ? { retryAt: e.retryAt.slice(0, 40) }
        : {}),
    });
  }

  if (!entries.length) return undefined;
  return {
    updatedAt:
      typeof obj.updatedAt === "string" && Number.isFinite(Date.parse(obj.updatedAt))
        ? obj.updatedAt.slice(0, 40)
        : new Date().toISOString(),
    entries,
  };
}

export function formatLicensingReportMarkdown(report: BoardLicensingReport): string {
  const blocks = report.entries.map((entry) => {
    const lines = [
      `### ${entry.projectName} (${entry.status})`,
      `- Source: <${entry.source.replaceAll(">", "%3E")}>`,
      `- Scope privacy: ${entry.privateScoped ? "Private repository (account-scoped report only; no private files or credentials exported)" : "Public repository"}`,
      `- Plain-English summary: ${entry.plainEnglishSummary}`,
      `- Code licensing: ${entry.scopeBreakdown.code}`,
      `- Assets & media: ${entry.scopeBreakdown.assets}`,
      `- Dependencies: ${entry.scopeBreakdown.dependencies}`,
      `- Models & datasets: ${entry.scopeBreakdown.models}`,
    ];
    if (entry.revision) lines.push(`- Pinned commit: \`${entry.revision}\``);
    if (entry.licenseUrl) lines.push(`- Pinned license file: <${entry.licenseUrl}>`);
    if (entry.additionalLicenseUrls?.length) {
      lines.push(
        `- Additional license/copyright files: ${entry.additionalLicenseUrls.map((u) => `<${u}>`).join(", ")}`,
      );
    }
    if (entry.requestedRepo && entry.requestedRepo.toLowerCase() !== entry.repo.toLowerCase()) {
      lines.push(`- Canonical redirect: \`${entry.requestedRepo}\` → \`${entry.repo}\``);
    }
    if (entry.archived) lines.push("- Repository status: Archived (read-only)");
    if (entry.fork) lines.push("- Repository status: Fork (verify upstream origin)");
    if (entry.checkedAt) lines.push(`- Checked at: ${entry.checkedAt}`);
    if (entry.error) lines.push(`- Check failure: ${entry.error}`);
    if (entry.retryAt) lines.push(`- Retry after: ${entry.retryAt}`);
    if (entry.licenseExcerpt && !entry.privateScoped) {
      lines.push(
        "- Pinned license excerpt:",
        entry.licenseExcerpt
          .split(/\r\n|\r|\n/)
          .map((l) => `> ${l}`)
          .join("\n"),
      );
    }
    return lines.join("\n");
  });

  return [
    "Automated licensing evidence for human review only (not legal advice). Code, assets, dependencies, and models must be verified separately.",
    ...blocks,
  ].join("\n\n");
}

/**
 * Formats sequential per-board note labels (`Note 1`) with optional Date and/or Time
 * (`Note 1: Nov 29, 2026 - 2:05 PM`, omitting ` - ` when only one is enabled).
 * Never invents missing dates/times for older notes that lack a recorded createdAt timestamp.
 */
export function formatBoardNoteLabel(
  oneBasedIndex: number,
  createdAt: string | undefined,
  prefs: NoteMetaPreferences,
  locale?: string,
): string {
  const base = `Note ${oneBasedIndex}`;
  if ((!prefs.showDate && !prefs.showTime) || !createdAt) {
    return base;
  }
  const ms = Date.parse(createdAt);
  if (!Number.isFinite(ms)) {
    return base;
  }
  const date = new Date(ms);
  const parts: string[] = [];
  if (prefs.showDate) {
    parts.push(
      new Intl.DateTimeFormat(locale, {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(date),
    );
  }
  if (prefs.showTime) {
    parts.push(
      new Intl.DateTimeFormat(locale, {
        hour: "numeric",
        minute: "2-digit",
      }).format(date),
    );
  }
  return parts.length ? `${base}: ${parts.join(" - ")}` : base;
}
