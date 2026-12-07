import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { buildSynthHtml, synthFoundation, validateSynthSettings } from "../lib/foundation-builder.ts";

const files = new URL("../vendor/audiosynth/", import.meta.url);
const upstream = readFileSync(new URL("audiosynth.js", files));
const license = readFileSync(new URL("LICENSE", files));

test("AudioSynth vendored bytes match the audited revision", () => {
  const hash = (data: Buffer) => createHash("sha256").update(data).digest("hex");
  assert.equal(hash(upstream), "ae6ae76b7d3fa3007329633893b24dce8ef8272cd0c7fbf7f1fc997ef4d133ed");
  assert.equal(hash(license), "29b5df9eb336c4350dc2444884be4c9c55b85154173173f70a1b53f541caa559");
});

test("synth settings reject executable strings, unknown keys, and invalid limits", () => {
  const valid = { instrument: "organ", octave: 3, duration: 0.5 };
  assert.deepEqual(validateSynthSettings(valid), valid);
  for (const bad of [
    null, [], { ...valid, instrument: "</script>" }, { ...valid, octave: "3" },
    { ...valid, duration: 30 }, { ...valid, extra: true },
  ]) assert.equal(validateSynthSettings(bad), null);
});

test("one deterministic offline artifact embeds upstream, provenance and bounded edits", () => {
  const render = (s: Parameters<typeof buildSynthHtml>[0]) =>
    buildSynthHtml(s, upstream.toString(), license.toString());
  const first = render(synthFoundation.defaults);
  assert.equal(render(synthFoundation.defaults), first);
  assert.ok(first.includes(upstream.toString()));
  assert.ok(first.includes(license.toString()));
  assert.ok(first.includes(synthFoundation.revision));
  assert.match(first, /connect-src 'none'/);
  assert.match(first, /media-src blob:/);
  assert.doesNotMatch(first, /<script\s+src=|<link\s/);
  assert.match(render({ instrument: "edm", octave: 5, duration: 0.25 }), /edm · Octave 5 · 0.25/);
});

