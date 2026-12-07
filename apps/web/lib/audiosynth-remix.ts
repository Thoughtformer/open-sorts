import type { Project } from "./catalog";

export const audioSynthInstruments = ["piano", "organ", "acoustic", "edm"] as const;
export const audioSynthOctaves = [3, 4, 5] as const;
export const audioSynthDurations = [0.25, 0.5, 1, 2] as const;

export type AudioSynthInstrument = (typeof audioSynthInstruments)[number];
export type AudioSynthOctave = (typeof audioSynthOctaves)[number];
export type AudioSynthDuration = (typeof audioSynthDurations)[number];

export type AudioSynthConfig = {
  instrument: AudioSynthInstrument;
  octave: AudioSynthOctave;
  duration: AudioSynthDuration;
};

export type AudioSynthFoundation = {
  id: "audiosynth";
  name: string;
  repo: string;
  sourceUrl: string;
  revision: string;
  license: string;
  defaults: AudioSynthConfig;
};

export type AudioSynthRemix = {
  id: string;
  foundationId: "audiosynth";
  name: string;
  config: AudioSynthConfig;
  repo: string;
  sourceUrl: string;
  revision: string;
  license: string;
  updatedAt?: string;
};

export const canonicalAudioSynthFoundation: AudioSynthFoundation = {
  id: "audiosynth",
  name: "AudioSynth",
  repo: "keithwhor/audiosynth",
  sourceUrl: "https://github.com/keithwhor/audiosynth",
  revision: "d6eb4b0fa567ee276bfc6bda682dcba4dae7afe1",
  license: "MIT",
  defaults: {
    instrument: "piano",
    octave: 4,
    duration: 1,
  },
};

export const canonicalAudioSynthProject: Project = {
  id: "github:keithwhor/audiosynth",
  name: "AudioSynth",
  title: "AudioSynth",
  description:
    "Dynamic waveform music synthesizer in pure JavaScript. Generates piano, organ, acoustic, and EDM sounds mathematically in the browser without external audio files.",
  category: "Make Music & Audio",
  art: "audio",
  repo: canonicalAudioSynthFoundation.repo,
  source: canonicalAudioSynthFoundation.sourceUrl,
  origin: "github",
  license: canonicalAudioSynthFoundation.license,
  keywords: ["music", "audio", "synth", "synthesizer", "piano", "browser", "waveform"],
  possibilities: [
    "Customize the instrument voice, octave range, and note length in an isolated browser preview.",
    "Save named presets in this browser and download a standalone offline HTML synthesizer containing the MIT upstream engine.",
  ],
  requirements:
    "Runs directly in an isolated browser preview using pinned MIT upstream code (keithwhor/audiosynth). No install or backend audio files required.",
  evidence: {
    revision: canonicalAudioSynthFoundation.revision,
    checkedAt: "2026-11-26T00:00:00.000Z",
    license: "MIT",
    licensePath: "LICENSE",
    readmePath: "README.md",
    readmeExcerpt:
      "Dynamic waveform audio synthesizer written in JavaScript with built-in piano, organ, acoustic, and EDM sound profiles.",
  },
};

export const audioSynthStorageKey = "opensorts-audiosynth-remixes-v1";
export const audioSynthRemixLimit = 20;

const revisionPattern = /^[a-f0-9]{40}$/i;

export const instrumentLabels: Record<AudioSynthInstrument, string> = {
  piano: "Piano",
  organ: "Organ",
  acoustic: "Acoustic guitar",
  edm: "EDM synth",
};

export function isCanonicalAudioSynthProject(project: {
  repo?: string;
  source?: string;
}) {
  return (
    project.repo?.trim().toLowerCase() === canonicalAudioSynthFoundation.repo &&
    project.source?.trim().toLowerCase() === canonicalAudioSynthFoundation.sourceUrl
  );
}

export function isAudioSynthInstrument(value: unknown): value is AudioSynthInstrument {
  return typeof value === "string" && (audioSynthInstruments as readonly string[]).includes(value);
}

export function isAudioSynthOctave(value: unknown): value is AudioSynthOctave {
  return typeof value === "number" && (audioSynthOctaves as readonly number[]).includes(value);
}

export function isAudioSynthDuration(value: unknown): value is AudioSynthDuration {
  return typeof value === "number" && (audioSynthDurations as readonly number[]).includes(value);
}

export function parseAudioSynthConfig(value: unknown): AudioSynthConfig | null {
  if (!value || typeof value !== "object") return null;
  const c = value as Record<string, unknown>;
  if (
    !isAudioSynthInstrument(c.instrument) ||
    !isAudioSynthOctave(c.octave) ||
    !isAudioSynthDuration(c.duration)
  )
    return null;
  return {
    instrument: c.instrument,
    octave: c.octave,
    duration: c.duration,
  };
}

export function sameAudioSynthConfig(a: AudioSynthConfig, b: AudioSynthConfig) {
  return (
    a.instrument === b.instrument &&
    a.octave === b.octave &&
    a.duration === b.duration
  );
}

export function formatAudioSynthSummary(config: AudioSynthConfig) {
  return `${instrumentLabels[config.instrument]} · Octave ${config.octave} · ${config.duration}s note`;
}

export function audioSynthFilename(name: string) {
  const base = (name.trim() || "My AudioSynth remix")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${base || "audiosynth-remix"}.html`;
}

export function readAudioSynthRemixes(raw: string | null): AudioSynthRemix[] {
  if (!raw) return [];
  const data: unknown = JSON.parse(raw);
  if (!Array.isArray(data)) throw new Error("Invalid saved AudioSynth remixes");
  const remixes = new Map<string, AudioSynthRemix>();
  for (const entry of data.slice(0, audioSynthRemixLimit)) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as Record<string, unknown>;
    const id = typeof item.id === "string" ? item.id.trim() : "";
    const name = typeof item.name === "string" ? item.name.trim() : "";
    const config = parseAudioSynthConfig(item.config);
    if (!id || id.length > 80 || !name || !config) continue;
    const repo =
      typeof item.repo === "string" &&
      item.repo.trim().toLowerCase() === canonicalAudioSynthFoundation.repo
        ? canonicalAudioSynthFoundation.repo
        : canonicalAudioSynthFoundation.repo;
    const sourceUrl =
      typeof item.sourceUrl === "string" &&
      item.sourceUrl.trim().toLowerCase() === canonicalAudioSynthFoundation.sourceUrl
        ? canonicalAudioSynthFoundation.sourceUrl
        : canonicalAudioSynthFoundation.sourceUrl;
    const revision =
      typeof item.revision === "string" && revisionPattern.test(item.revision.trim())
        ? item.revision.trim()
        : canonicalAudioSynthFoundation.revision;
    const license =
      typeof item.license === "string" && item.license.trim()
        ? item.license.trim().slice(0, 80)
        : canonicalAudioSynthFoundation.license;
    const updatedAt =
      typeof item.updatedAt === "string" && item.updatedAt.trim()
        ? item.updatedAt.trim().slice(0, 40)
        : undefined;
    remixes.set(id, {
      id,
      foundationId: "audiosynth",
      name: name.slice(0, 80),
      config,
      repo,
      sourceUrl,
      revision,
      license,
      ...(updatedAt ? { updatedAt } : {}),
    });
  }
  return [...remixes.values()];
}

export function hasUnsavedAudioSynthChanges({
  activeRemix,
  defaults,
  name,
  config,
}: {
  activeRemix?: AudioSynthRemix;
  defaults: AudioSynthConfig;
  name: string;
  config: AudioSynthConfig;
}) {
  if (activeRemix) {
    return (
      name.trim() !== activeRemix.name ||
      !sameAudioSynthConfig(config, activeRemix.config)
    );
  }
  return name.trim() !== "" || !sameAudioSynthConfig(config, defaults);
}

export function upsertAudioSynthRemix(
  remixes: readonly AudioSynthRemix[],
  remix: AudioSynthRemix,
  limit = audioSynthRemixLimit,
): { ok: true; remixes: AudioSynthRemix[] } | { ok: false; reason: "limit" } {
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

export function resolveAudioSynthSwitch({
  activeId,
  targetId,
  isDirty,
  remixes,
}: {
  activeId: string;
  targetId: string;
  isDirty: boolean;
  remixes: readonly AudioSynthRemix[];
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
      targetLabel: target ? target.name : "a new AudioSynth remix",
    };
  }
  return { action: "open", targetId };
}

export function parseAudioSynthFoundationResponse(data: unknown): AudioSynthFoundation | null {
  if (!data || typeof data !== "object") return null;
  const list = (data as { foundations?: unknown }).foundations;
  if (!Array.isArray(list)) return null;
  for (const entry of list) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as Record<string, unknown>;
    if (item.id !== "audiosynth") continue;
    const defaults = parseAudioSynthConfig(item.defaults);
    const repo = typeof item.repo === "string" ? item.repo.trim() : "";
    const sourceUrl = typeof item.sourceUrl === "string" ? item.sourceUrl.trim() : "";
    const revision = typeof item.revision === "string" ? item.revision.trim() : "";
    const license = typeof item.license === "string" ? item.license.trim() : "";
    const name = typeof item.name === "string" ? item.name.trim() : "";
    if (
      !defaults ||
      repo.toLowerCase() !== canonicalAudioSynthFoundation.repo ||
      sourceUrl.toLowerCase() !== canonicalAudioSynthFoundation.sourceUrl ||
      !revisionPattern.test(revision) ||
      !license ||
      !name
    )
      continue;
    return {
      id: "audiosynth",
      name,
      repo,
      sourceUrl,
      revision,
      license,
      defaults,
    };
  }
  return null;
}

async function readApiError(response: Response, fallback: string) {
  try {
    const body = (await response.json()) as { error?: unknown };
    if (typeof body?.error === "string" && body.error.trim()) {
      return body.error.trim();
    }
  } catch {
    /* Non-JSON error body falls back cleanly. */
  }
  if (response.status === 401) {
    return "Sign in to load and render the AudioSynth remix preview.";
  }
  return fallback;
}

export async function fetchAudioSynthFoundation(
  signal?: AbortSignal,
): Promise<AudioSynthFoundation> {
  const response = await fetch("/api/foundations", {
    headers: { Accept: "application/json" },
    signal,
  });
  if (!response.ok) {
    throw new Error(
      await readApiError(response, "AudioSynth foundation details couldn’t be loaded right now."),
    );
  }
  const data: unknown = await response.json();
  const parsed = parseAudioSynthFoundationResponse(data);
  if (!parsed) {
    throw new Error("The AudioSynth foundation is not available from this server right now.");
  }
  return parsed;
}

export async function renderAudioSynthHtml(
  config: AudioSynthConfig,
  signal?: AbortSignal,
): Promise<string> {
  const response = await fetch("/api/foundations/audiosynth/render", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/html, application/json",
    },
    body: JSON.stringify(config),
    signal,
  });
  if (!response.ok) {
    throw new Error(
      await readApiError(response, "Couldn’t render the AudioSynth preview right now."),
    );
  }
  const html = await response.text();
  if (!html.trim()) {
    throw new Error("The AudioSynth renderer returned an empty preview.");
  }
  return html;
}
