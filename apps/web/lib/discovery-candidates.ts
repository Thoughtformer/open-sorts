export type DiscoveryCandidate = {
  name: string;
  url: string;
  role: "Base" | "Component" | "Data source" | "Reference";
  function: string;
  signals: readonly RegExp[];
};

const candidates: readonly DiscoveryCandidate[] = [
  { name: "Foliate JS", url: "https://github.com/johnfactotum/foliate-js", role: "Base", function: "Render and navigate digital books.", signals: [/\b(?:books?|epub|ebooks?)\b/i, /\b(?:read\w*|edition|reader|highlight\w*)\b/i] },
  { name: "Standard Ebooks", url: "https://standardebooks.org/", role: "Data source", function: "Find ebook editions and check the rights for the specific edition.", signals: [/\b(?:books?|ebooks?|epub)\b/i, /\bpublic[- ]domain\b/i] },
  { name: "Wiktionary", url: "https://www.wiktionary.org/", role: "Data source", function: "Find definitions, word origins, and documented usage.", signals: [/\b(?:etymology|definitions?|dictionary|word origins?)\b/i] },
  { name: "Leaflet", url: "https://github.com/Leaflet/Leaflet", role: "Component", function: "Display and annotate interactive maps. Review the tile provider separately.", signals: [/\b(?:map|maps|mapping)\b/i, /\b(?:locations?|places?|geograph\w*|coordinates)\b/i] },
  { name: "Your Spotify", url: "https://github.com/Yooooomi/your_spotify", role: "Reference", function: "See how another project visualizes listening history. Check authorized account access and available fields.", signals: [/\bspotify\b/i, /\b(?:liked|listen\w*|analysis|analy\w*)\b/i] },
  { name: "iPlug2", url: "https://github.com/iPlug2/iPlug2", role: "Component", function: "Build the native plugin shell. Audio capture and DSP need separate components.", signals: [/\b(?:vst\d*|audio plug-?in|audio plugin)\b/i] },
  { name: "BlackHole", url: "https://github.com/ExistentialAudio/BlackHole", role: "Component", function: "Route audio between apps on macOS. Verify a separate option for other systems.", signals: [/\b(?:capture|routing|loopback)\b/i, /\b(?:system audio|computer audio|audio from)\b/i] },
  { name: "Agent Skills", url: "https://github.com/agentskills/agentskills", role: "Reference", function: "Check the skill format and compatibility expectations.", signals: [/\b(?:skills?|skill creator)\b/i, /\b(?:agents?|validat\w*|creator)\b/i] },
  { name: "Hydra", url: "https://github.com/hydra-synth/hydra", role: "Component", function: "Explore live visual synthesis and feedback effects.", signals: [/\b(?:video|camera|footage|visuals?)\b/i, /\b(?:glitch\w*|feedback|distort\w*)\b/i] },
  { name: "ntsc-rs", url: "https://ntsc.rs/", role: "Component", function: "Explore analog video and VHS-style effects.", signals: [/\b(?:video|footage|camera)\b/i, /\b(?:tape|vhs|vintage|analog)\b/i] },
  { name: "Perseus Digital Library", url: "https://www.perseus.tufts.edu/", role: "Data source", function: "Find attested texts for specific periods and languages. Check per-text rights.", signals: [/\b(?:historic\w*|time[- ]period|chronology)\b/i, /\b(?:phrases?|words?|sentences?|language|rewrite|rephras\w*)\b/i] },
  { name: "Tonal", url: "https://github.com/tonaljs/tonal", role: "Component", function: "Name chords from selected notes and account for alternate names.", signals: [/\bchords?\b/i, /\b(?:piano|guitar|notes?|names?)\b/i] },
  { name: "MidiWriterJS", url: "https://github.com/grimmdude/MidiWriterJS", role: "Component", function: "Write MIDI files from note and timing data.", signals: [/\bmidi\b/i, /\b(?:export\w*|chords?|progressions?)\b/i] },
  { name: "Videogrep", url: "https://github.com/antiboredom/videogrep", role: "Base", function: "Find clips from timestamped subtitles. A script alone needs alignment first.", signals: [/\b(?:supercut|montage)\b/i, /\b(?:movie|video|scenes?|subtitles?|spoken)\b/i] },
  { name: "Tauri", url: "https://github.com/tauri-apps/tauri", role: "Component", function: "Provide a desktop shell. Measure resource use and review feed access separately.", signals: [/\bdesktop\b/i, /\b(?:companion|widget|tray|overlay|pet)\b/i] },
  { name: "Openverse", url: "https://github.com/WordPress/openverse", role: "Base", function: "Inspect a media discovery reference implementation and its license filters.", signals: [/\b(?:cc0|public[- ]domain)\b/i, /\b(?:assets?|media|index\w*|aggregat\w*|catalog\w*)\b/i] },
  { name: "Poly Haven", url: "https://polyhaven.com/", role: "Data source", function: "Investigate CC0 3D assets, textures, and HDRIs and review API terms.", signals: [/\bcc0\b/i, /\b(?:assets?|media|textures?|3d)\b/i] },
];

export function discoveryCandidates(idea: string) {
  return candidates.filter((candidate) => candidate.signals.every((pattern) => pattern.test(idea)));
}

