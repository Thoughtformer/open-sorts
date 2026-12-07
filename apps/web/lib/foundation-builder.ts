const instruments = ["piano", "organ", "acoustic", "edm"] as const;
const octaves = [3, 4, 5] as const;
const durations = [0.25, 0.5, 1, 2] as const;

export type SynthSettings = {
  instrument: typeof instruments[number];
  octave: typeof octaves[number];
  duration: typeof durations[number];
};

export const synthFoundation = {
  id: "audiosynth",
  name: "AudioSynth",
  repo: "keithwhor/audiosynth",
  sourceUrl: "https://github.com/keithwhor/audiosynth",
  revision: "d6eb4b0fa567ee276bfc6bda682dcba4dae7afe1",
  license: "MIT",
  defaults: { instrument: "piano", octave: 4, duration: 1 },
} as const;

function includes<T>(values: readonly T[], value: unknown): value is T {
  return values.includes(value as T);
}

export function validateSynthSettings(input: unknown): SynthSettings | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const record = input as Record<string, unknown>;
  if (Object.keys(record).length !== 3 ||
      !includes(instruments, record.instrument) ||
      !includes(octaves, record.octave) ||
      !includes(durations, record.duration)) return null;
  return { instrument: record.instrument, octave: record.octave, duration: record.duration };
}

function escapeHtml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

export function buildSynthHtml(settings: SynthSettings, upstream: string, license: string) {
  if (!validateSynthSettings(settings)) throw new Error("Invalid synthesizer settings");
  if (/<\/script/i.test(upstream)) throw new Error("Unexpected end tag in reviewed source");
  const { instrument, octave, duration } = settings;
  const notes = ["C", "D", "E", "F", "G", "A", "B"];
  const { sourceUrl, revision } = synthFoundation;
  const patch = JSON.stringify({ instrument, octave, duration });
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; media-src blob:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<title>AudioSynth remix</title>
<style>
body{margin:0 auto;padding:1.2rem;max-width:38rem;color:#202941;background:#f5f6fb;font:1rem/1.5 system-ui,sans-serif}
.keys{display:flex;gap:.45rem;flex-wrap:wrap}button{min-width:44px;min-height:44px;font:inherit;color:#fff;background:#263c73;border:0;border-radius:.45rem;cursor:pointer}
button:focus-visible,a:focus-visible{outline:3px solid #a84c38;outline-offset:3px}pre{white-space:pre-wrap;font-size:.85rem}a{color:#263c73}
</style></head><body>
<h1>AudioSynth remix</h1>
<p>${instrument} · Octave ${octave} · ${duration} seconds per note</p>
<div class="keys" aria-label="Play a note">${notes.map((note) => `<button type="button" data-note="${note}">${note}${octave}</button>`).join("")}</div>
<p id="status" role="status">Choose a note to hear your instrument.</p>
<details><summary>Source and license</summary>
<p>Synthesis code by Keith William Horwood. OpenSorts added the controls and the settings above.</p>
<p><a href="${sourceUrl}/tree/${revision}" target="_blank" rel="noopener noreferrer">Pinned AudioSynth source</a> · MIT</p>
<pre>${escapeHtml(license)}</pre></details>
<script>${upstream}</script>
<script>
"use strict";
const settings = ${patch};
const instrument = Synth.createInstrument(settings.instrument);
const audio = new Audio();
const status = document.getElementById("status");
for (const button of document.querySelectorAll("button[data-note]")) {
  button.addEventListener("click", async () => {
    const note = button.dataset.note;
    try {
      audio.pause();
      audio.src = instrument.generate(note, settings.octave, settings.duration);
      await audio.play();
      status.textContent = "Playing " + note + settings.octave + ".";
    } catch {
      status.textContent = "This browser could not play the note.";
    }
  });
}
</script>
</body></html>`;
}

