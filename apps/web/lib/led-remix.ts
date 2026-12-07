export const ledPalette = {
  amber: "#ffbf47", teal: "#2dd4bf", red: "#ff6060",
  blue: "#60a5fa", pink: "#f472b6", green: "#4ade80",
  purple: "#c084fc", white: "#ffffff",
} as const;

export type LedColor = keyof typeof ledPalette;
export type RemixSource = {
  id: string;
  name: string;
  source: string;
  revision?: string;
  license?: string | null;
};
export type LedRemix = {
  id: string;
  name: string;
  colors: LedColor[];
  sources?: RemixSource[];
  updatedAt?: string;
};
export const defaultLedColors: LedColor[] = ["blue", "purple"];
export const remixStorageKey = "opensorts-led-remixes-v1";
export const remixLimit = 20;
const remixSourceLimit = 10;
const allowedHosts = new Set(["github.com", "gitlab.com"]);
const revisionPattern = /^[a-f0-9]{40}$/i;
const repoSegmentPattern = /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,99}$/;

function isColor(value: unknown): value is LedColor {
  return typeof value === "string" && Object.hasOwn(ledPalette, value);
}

export function safeRemixSourceUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 300) return null;
  let parsed: URL;
  try {
    parsed = new URL(value.trim());
  } catch {
    return null;
  }
  if (
    parsed.protocol !== "https:" ||
    !allowedHosts.has(parsed.hostname) ||
    parsed.username ||
    parsed.password ||
    parsed.port ||
    parsed.search ||
    parsed.hash
  )
    return null;
  const segments = parsed.pathname.split("/").filter(Boolean);
  const maxSegments = parsed.hostname === "github.com" ? 2 : 9;
  if (
    segments.length < 2 ||
    segments.length > maxSegments ||
    segments.some((s) => s === "." || s === ".." || !repoSegmentPattern.test(s))
  )
    return null;
  return `https://${parsed.hostname}/${segments.join("/")}`;
}

function sanitizeLicense(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.toUpperCase() === "NOASSERTION") return null;
  return trimmed.slice(0, 80);
}

export function sanitizeRemixSource(value: unknown): RemixSource | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  const source = safeRemixSourceUrl(item.source);
  const name = typeof item.name === "string" ? item.name.trim().slice(0, 100) : "";
  const id = typeof item.id === "string" ? item.id.trim().slice(0, 160) : "";
  if (!source || !name || !id) return null;
  const revision =
    typeof item.revision === "string" && revisionPattern.test(item.revision.trim())
      ? item.revision.trim()
      : undefined;
  const license = sanitizeLicense(item.license);
  return {
    id,
    name,
    source,
    ...(revision ? { revision } : {}),
    license,
  };
}

export function sanitizeRemixSources(values: unknown): RemixSource[] {
  if (!Array.isArray(values)) return [];
  const byUrl = new Map<string, RemixSource>();
  for (const raw of values) {
    if (byUrl.size >= remixSourceLimit) break;
    const clean = sanitizeRemixSource(raw);
    if (!clean) continue;
    const key = clean.source.toLowerCase();
    if (!byUrl.has(key)) byUrl.set(key, clean);
  }
  return [...byUrl.values()];
}

export function toRemixSources(
  projects: readonly {
    id: string;
    name: string;
    source: string;
    license?: string | null;
    evidence?: { revision?: string; license?: string | null };
  }[],
): RemixSource[] {
  return sanitizeRemixSources(
    projects.map((p) => ({
      id: p.id,
      name: p.name,
      source: p.source,
      revision: p.evidence?.revision,
      license: p.evidence?.license ?? p.license ?? null,
    })),
  );
}

export function readRemixes(raw: string | null): LedRemix[] {
  if (!raw) return [];
  const data: unknown = JSON.parse(raw);
  if (!Array.isArray(data)) throw new Error("Invalid saved remixes");
  const remixes = new Map<string, LedRemix>();
  for (const item of data.slice(0, remixLimit)) {
    if (!item || typeof item.id !== "string" || !item.id.trim() || item.id.length > 80 ||
      typeof item.name !== "string" || !item.name.trim() ||
      !Array.isArray(item.colors) || item.colors.length < 1 || item.colors.length > 2 ||
      !item.colors.every(isColor)) continue;
    const sources = sanitizeRemixSources(item.sources);
    const updatedAt =
      typeof item.updatedAt === "string" && item.updatedAt.trim()
        ? item.updatedAt.trim().slice(0, 40)
        : undefined;
    remixes.set(item.id, {
      id: item.id,
      name: item.name.trim().slice(0, 80),
      colors: item.colors,
      ...(sources.length ? { sources } : {}),
      ...(updatedAt ? { updatedAt } : {}),
    });
  }
  return [...remixes.values()];
}

export function requestedLedColors(prompt: string) {
  return [...new Set(prompt.toLowerCase().match(/[a-z]+/g) ?? [])].filter(isColor);
}

export function hasUnsavedRemixChanges({
  activeRemix,
  name,
  colors,
  pendingPrompt = "",
}: {
  activeRemix?: LedRemix;
  name: string;
  colors: readonly LedColor[];
  pendingPrompt?: string;
}) {
  if (pendingPrompt.trim()) return true;
  if (activeRemix) {
    return (
      name.trim() !== activeRemix.name ||
      colors.join(",") !== activeRemix.colors.join(",")
    );
  }
  return (
    name.trim() !== "" ||
    colors.join(",") !== defaultLedColors.join(",")
  );
}

export function upsertRemix(
  remixes: readonly LedRemix[],
  remix: LedRemix,
  limit = remixLimit,
): { ok: true; remixes: LedRemix[] } | { ok: false; reason: "limit" } {
  const existingIndex = remixes.findIndex((item) => item.id === remix.id);
  if (existingIndex >= 0) {
    return {
      ok: true,
      remixes: remixes.map((item, index) => (index === existingIndex ? remix : item)),
    };
  }
  if (remixes.length >= limit) {
    return { ok: false, reason: "limit" };
  }
  return { ok: true, remixes: [...remixes, remix] };
}

export function resolveRemixSwitch({
  activeId,
  targetId,
  isDirty,
  remixes,
}: {
  activeId: string;
  targetId: string;
  isDirty: boolean;
  remixes: readonly LedRemix[];
}):
  | { action: "stay"; dirty: boolean }
  | { action: "missing" }
  | { action: "open"; targetId: string }
  | { action: "confirm"; targetId: string; targetLabel: string } {
  if (targetId === activeId) {
    return { action: "stay", dirty: isDirty };
  }
  const target = targetId ? remixes.find((item) => item.id === targetId) : undefined;
  if (targetId && !target) {
    return { action: "missing" };
  }
  if (isDirty) {
    return {
      action: "confirm",
      targetId,
      targetLabel: target ? target.name : "a new remix",
    };
  }
  return { action: "open", targetId };
}

export function remixFilename(name: string) {
  const base = (name.trim() || "My LED remix")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${base || "led-remix"}.html`;
}

export function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function exportLedRemix(
  name: string,
  colors: LedColor[],
  sources: readonly RemixSource[] = [],
) {
  const title = escapeHtml(name.trim() || "My LED remix");
  const safeColors = colors.length && colors.every(isColor) ? colors : defaultLedColors;
  const label = safeColors.join(" and ");
  const safeSources = sanitizeRemixSources(sources);
  const lights = Array.from({ length: 16 }, (_, i) =>
    `<span style="background:${ledPalette[safeColors[i % safeColors.length]]};animation-delay:${i % 2 * 0.12}s"></span>`,
  ).join("");
  const sourceItems = safeSources
    .map((item) => {
      const safeUrl = escapeHtml(item.source);
      const rev = item.revision
        ? ` · Pinned revision: <code>${escapeHtml(item.revision)}</code>`
        : "";
      const lic = item.license
        ? `Reported license: ${escapeHtml(item.license)}`
        : "License not reviewed";
      return `<li><strong>${escapeHtml(item.name)}</strong> — <a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${safeUrl}</a><br><small>${lic}${rev}</small></li>`;
    })
    .join("");
  const provenanceBlock = safeSources.length
    ? `\n<section class="sources" aria-label="Reference sources">\n<h2>Reference sources</h2>\n<p>Linked for attribution and setup review. No upstream repository code is bundled in this file.</p>\n<ul>${sourceItems}</ul>\n</section>`
    : "";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
body{max-width:42rem;margin:3rem auto;padding:0 1rem;background:#151624;color:#fff;font:1rem system-ui,sans-serif;line-height:1.5}
.preview{display:grid;grid-template-columns:repeat(16,1fr);gap:.25rem;margin:1rem 0}
.preview span{height:1.4rem;border-radius:.25rem;opacity:.55}
#steady:checked~.preview span,#pulse:checked~.preview span{opacity:1;outline:1px solid #fff;box-shadow:0 0 .45rem #fff8}
#pulse:checked~.preview span{animation:pulse .8s infinite}
.notice,.sources{margin-top:1.5rem;padding-top:1rem;border-top:1px solid rgba(255,255,255,.2);font-size:.9rem;color:#d6d8e6}
.sources a{color:#7dd3fc}
.sources ul{padding-left:1.25rem}
.sources li{margin:.5rem 0}
code{font-family:ui-monospace,SFMono-Regular,monospace;font-size:.85em}

@keyframes pulse{50%{opacity:.35}}
</style>
</head>
<body>
<h1>${title}</h1>
<p>OpenSorts LED remix · ${label}</p>
<p class="notice">OpenSorts-owned browser simulation. Uses a demo CSS pulse and contains no upstream repository code or hardware control.</p>
<input id="off" type="radio" name="light-mode" checked><label for="off">Off</label>
<input id="steady" type="radio" name="light-mode"><label for="steady">Steady lights</label>
<input id="pulse" type="radio" name="light-mode"><label for="pulse">Play demo pulse</label>
<div class="preview" role="img" aria-label="Preview colors: ${label}">${lights}</div>${provenanceBlock}
</body>
</html>`;
}

