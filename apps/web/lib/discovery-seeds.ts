/**
 * Compact, auditable permitted discovery seed metadata.
 *
 * Every external provenance reference below was directly verified read-only
 * against primary upstream files on 2026-11-27T22:35Z (see
 * docs/discovery-source-matrix.md):
 *  - OpenAlternative list: CC0-1.0 (slug/alternative reference only; sponsored entries excluded)
 *  - awesome-selfhosted-data: CC-BY-SA-3.0 (canonical owner/repo ID reference + attribution only; zero copied prose)
 *  - Good First Issue: MIT (DeepSourceCorp/good-first-issue data/repositories.toml)
 *
 * IMPORTANT: Directory/list licenses apply ONLY to list metadata, NEVER to an
 * upstream repository's source code license or media/trademark rights.
 */

export type EditorialSourceId =
  | "openalternative-cc0"
  | "awesome-selfhosted-id"
  | "good-first-issue-mit"
  | "opensorts-vetted"
  | "grok-verified-catalog";

export type EditorialSource = {
  id: EditorialSourceId;
  label: string;
  url: string;
  license: string;
  scopeNote: string;
};

export const editorialSourcesCatalog: Record<EditorialSourceId, EditorialSource> =
  {
    "openalternative-cc0": {
      id: "openalternative-cc0",
      label: "OpenAlternative list (CC0-1.0)",
      url: "https://github.com/piotrkulpinski/openalternative",
      license: "CC0-1.0",
      scopeNote: "List mapping only; excludes upstream code/media rights",
    },
    "awesome-selfhosted-id": {
      id: "awesome-selfhosted-id",
      label: "awesome-selfhosted-data (CC-BY-SA-3.0, ID ref)",
      url: "https://github.com/awesome-selfhosted/awesome-selfhosted-data",
      license: "CC-BY-SA-3.0",
      scopeNote: "Canonical repo ID reference & attribution only; no copied prose",
    },
    "good-first-issue-mit": {
      id: "good-first-issue-mit",
      label: "Good First Issue list (MIT)",
      url: "https://github.com/DeepSourceCorp/good-first-issue",
      license: "MIT",
      scopeNote: "Newcomer-friendly repo list only; upstream code licenses separate",
    },
    "opensorts-vetted": {
      id: "opensorts-vetted",
      label: "OpenSorts canonical check",
      url: "https://github.com/open-sorts",
      license: "Reference",
      scopeNote: "Canonical upstream repository identity check",
    },
    "grok-verified-catalog": {
      id: "grok-verified-catalog",
      label: "OpenSorts verified catalog (Grok leads audit)",
      url: "https://github.com/Thoughtformer/open-sorts",
      license: "Verified leads",
      scopeNote:
        "Verified public repository/asset link; review upstream license and media rights separately",
    },
  };

export type PermittedSeed = {
  repo: string;
  categoryIds: readonly string[];
  replaces?: readonly string[];
  outcomes?: readonly string[];
  sources: readonly EditorialSourceId[];
  newcomerFriendly?: boolean;
};

const seed = (
  repo: string,
  categoryIds: readonly string[],
  sources: readonly EditorialSourceId[],
  extra: {
    replaces?: readonly string[];
    outcomes?: readonly string[];
    newcomerFriendly?: boolean;
  } = {},
): PermittedSeed => ({
  repo: repo.toLowerCase(),
  categoryIds,
  sources,
  ...extra,
});

export const permittedSeeds: readonly PermittedSeed[] = [
  // Make Art & Design
  seed("penpot/penpot", ["art"], ["openalternative-cc0", "awesome-selfhosted-id"], {
    replaces: ["Figma", "Sketch"],
    outcomes: ["ui design", "prototyping", "wireframing", "vector design"],
  }),
  seed("excalidraw/excalidraw", ["art"], ["openalternative-cc0", "good-first-issue-mit"], {
    replaces: ["Miro", "Whimsical", "FigJam"],
    outcomes: ["whiteboard", "diagramming", "sketching", "hand-drawn diagrams"],
    newcomerFriendly: true,
  }),
  seed("graphiteeditor/graphite", ["art", "video"], ["opensorts-vetted"], {
    replaces: ["Adobe Illustrator", "Photoshop"],
    outcomes: ["vector graphics", "procedural art", "graphic design"],
  }),
  seed("orama-interactive/pixelorama", ["art", "games"], ["opensorts-vetted"], {
    replaces: ["Aseprite"],
    outcomes: ["pixel art", "sprite editor", "2d animation"],
  }),
  seed("libresprite/libresprite", ["art", "games"], ["opensorts-vetted"], {
    replaces: ["Aseprite"],
    outcomes: ["pixel art", "sprite animation"],
  }),
  seed("blender/blender", ["art", "video", "games", "physical"], ["opensorts-vetted"], {
    replaces: ["Maya", "Cinema 4D", "3ds Max"],
    outcomes: ["3d modeling", "sculpting", "3d animation", "rendering"],
  }),
  seed("kde/krita", ["art"], ["opensorts-vetted"], {
    replaces: ["Photoshop", "Procreate", "Clip Studio Paint"],
    outcomes: ["digital painting", "illustration", "concept art"],
  }),
  seed("inkscape/inkscape", ["art"], ["opensorts-vetted"], {
    replaces: ["Adobe Illustrator", "CorelDRAW"],
    outcomes: ["vector graphics", "svg editor", "illustration"],
  }),
  seed("gnome/gimp", ["art", "photography"], ["opensorts-vetted"], {
    replaces: ["Photoshop"],
    outcomes: ["image editing", "photo retouching", "raster graphics"],
  }),
  seed("fontforge/fontforge", ["art"], ["opensorts-vetted"], {
    replaces: ["Glyphs", "FontLab"],
    outcomes: ["font editor", "typography", "typeface design"],
  }),
  seed("mypaint/mypaint", ["art"], ["opensorts-vetted"], {
    outcomes: ["digital painting", "sketching", "brush engine"],
  }),
  seed("upscayl/upscayl", ["art", "ai"], ["opensorts-vetted"], {
    replaces: ["Topaz Photo AI"],
    outcomes: ["image upscaling", "photo enhancement"],
  }),

  // Make Music & Audio
  seed("audacity/audacity", ["music"], ["openalternative-cc0"], {
    replaces: ["Adobe Audition", "GarageBand"],
    outcomes: ["audio editing", "podcast recording", "waveform editing"],
  }),
  seed("lmms/lmms", ["music"], ["good-first-issue-mit"], {
    replaces: ["FL Studio", "Ableton Live"],
    outcomes: ["music production", "beat making", "daw", "synthesizer"],
    newcomerFriendly: true,
  }),
  seed("musescore/musescore", ["music"], ["opensorts-vetted"], {
    replaces: ["Sibelius", "Finale"],
    outcomes: ["sheet music", "music notation", "composition"],
  }),
  seed("surge-synthesizer/surge", ["music"], ["opensorts-vetted"], {
    replaces: ["Serum", "Vital"],
    outcomes: ["synthesizer", "sound design", "audio plugin"],
  }),
  seed("ardour/ardour", ["music"], ["opensorts-vetted"], {
    replaces: ["Pro Tools", "Logic Pro"],
    outcomes: ["multitrack recording", "mixing", "daw"],
  }),
  seed("mixxxdj/mixxx", ["music"], ["opensorts-vetted"], {
    replaces: ["Rekordbox", "Serato", "Traktor"],
    outcomes: ["dj software", "live mixing"],
  }),
  seed("tenacityteam/tenacity", ["music"], ["opensorts-vetted"], {
    replaces: ["Audacity", "Adobe Audition"],
    outcomes: ["audio editing", "recording"],
  }),
  seed("sonic-pi-net/sonic-pi", ["music", "learn", "experimental"], ["opensorts-vetted"], {
    outcomes: ["live coding music", "algorithmic music"],
  }),
  seed("bespokesynth/bespokesynth", ["music", "experimental"], ["opensorts-vetted"], {
    outcomes: ["modular synth", "daw", "patchable synthesizer"],
  }),
  seed("keithwhor/audiosynth", ["music"], ["opensorts-vetted"], {
    outcomes: ["browser synthesizer", "waveform audio"],
  }),

  // Video, Film & Animation
  seed("obsproject/obs-studio", ["video"], ["openalternative-cc0", "good-first-issue-mit"], {
    replaces: ["Streamlabs", "ScreenFlow", "Camtasia"],
    outcomes: ["screen recording", "live streaming", "video capture"],
    newcomerFriendly: true,
  }),
  seed("kde/kdenlive", ["video"], ["openalternative-cc0"], {
    replaces: ["Premiere Pro", "Final Cut Pro", "CapCut"],
    outcomes: ["video editing", "nonlinear video editor", "timeline editing"],
  }),
  seed("mltframework/shotcut", ["video"], ["opensorts-vetted"], {
    replaces: ["Premiere Pro", "iMovie"],
    outcomes: ["video editing", "cross-platform video editor"],
  }),
  seed("handbrake/handbrake", ["video"], ["opensorts-vetted"], {
    replaces: ["Adobe Media Encoder"],
    outcomes: ["video converter", "transcoding", "video compression"],
  }),
  seed("mifi/lossless-cut", ["video"], ["opensorts-vetted"], {
    outcomes: ["lossless video trimming", "fast video cutter"],
  }),
  seed("opentoonz/opentoonz", ["video", "art"], ["opensorts-vetted"], {
    replaces: ["Toon Boom Harmony", "Adobe Animate"],
    outcomes: ["2d animation", "hand-drawn animation"],
  }),
  seed("synfig/synfig", ["video", "art"], ["opensorts-vetted"], {
    outcomes: ["2d vector animation", "tweening"],
  }),
  seed("natrongithub/natron", ["video"], ["opensorts-vetted"], {
    replaces: ["After Effects", "Nuke"],
    outcomes: ["compositing", "visual effects", "vfx"],
  }),

  // Photography
  seed("immich-app/immich", ["photography", "privacy"], ["openalternative-cc0", "awesome-selfhosted-id", "good-first-issue-mit"], {
    replaces: ["Google Photos", "iCloud Photos"],
    outcomes: ["photo backup", "family photo archive", "self-hosted photo library"],
    newcomerFriendly: true,
  }),
  seed("darktable-org/darktable", ["photography"], ["openalternative-cc0"], {
    replaces: ["Adobe Lightroom"],
    outcomes: ["raw photo editing", "color grading", "photo catalog"],
  }),
  seed("beep6581/rawtherapee", ["photography"], ["opensorts-vetted"], {
    replaces: ["Adobe Lightroom", "Capture One"],
    outcomes: ["raw processing", "photo development"],
  }),
  seed("photoprism/photoprism", ["photography", "privacy"], ["awesome-selfhosted-id"], {
    replaces: ["Google Photos"],
    outcomes: ["photo gallery", "self-hosted photos"],
  }),
  seed("ente-io/ente", ["photography", "privacy"], ["opensorts-vetted"], {
    replaces: ["Google Photos", "iCloud Photos"],
    outcomes: ["encrypted photo backup", "private photo storage"],
  }),
  seed("kde/digikam", ["photography"], ["opensorts-vetted"], {
    replaces: ["Adobe Bridge", "Lightroom"],
    outcomes: ["photo management", "photo tagging"],
  }),

  // Writing, Publishing & Knowledge
  seed("laurent22/joplin", ["writing"], ["openalternative-cc0", "awesome-selfhosted-id", "good-first-issue-mit"], {
    replaces: ["Evernote", "OneNote"],
    outcomes: ["note taking", "markdown notes", "encrypted notebook"],
    newcomerFriendly: true,
  }),
  seed("logseq/logseq", ["writing"], ["openalternative-cc0"], {
    replaces: ["Roam Research", "Obsidian"],
    outcomes: ["knowledge base", "outliner", "local-first notes"],
  }),
  seed("appflowy-io/appflowy", ["writing"], ["openalternative-cc0"], {
    replaces: ["Notion"],
    outcomes: ["workspace", "notes and docs", "knowledge base"],
  }),
  seed("toeverything/affine", ["writing", "art"], ["openalternative-cc0"], {
    replaces: ["Notion", "Miro"],
    outcomes: ["docs and whiteboard", "knowledge base"],
  }),
  seed("usememos/memos", ["writing", "privacy"], ["openalternative-cc0", "awesome-selfhosted-id"], {
    replaces: ["Apple Notes", "Google Keep"],
    outcomes: ["quick notes", "self-hosted memos"],
  }),
  seed("outline/outline", ["writing", "business"], ["openalternative-cc0"], {
    replaces: ["Confluence", "Notion"],
    outcomes: ["team wiki", "knowledge base", "documentation"],
  }),
  seed("siyuan-note/siyuan", ["writing"], ["awesome-selfhosted-id"], {
    replaces: ["Notion", "Obsidian"],
    outcomes: ["personal knowledge management", "local notes"],
  }),
  seed("kovidgoyal/calibre", ["writing"], ["opensorts-vetted"], {
    outcomes: ["ebook manager", "ebook converter", "digital library"],
  }),
  seed("zotero/zotero", ["writing", "learn"], ["opensorts-vetted"], {
    replaces: ["Mendeley", "EndNote"],
    outcomes: ["research notes", "reference manager", "bibliography"],
  }),
  seed("zettlr/zettlr", ["writing"], ["opensorts-vetted"], {
    outcomes: ["academic writing", "markdown editor", "zettelkasten"],
  }),
  seed("triliumnext/notes", ["writing"], ["opensorts-vetted"], {
    outcomes: ["hierarchical notes", "personal knowledge base"],
  }),
  seed("bookstackapp/bookstack", ["writing"], ["opensorts-vetted"], {
    replaces: ["Confluence"],
    outcomes: ["wiki", "documentation", "bookshelf"],
  }),

  // Games & Interactive Experiences
  seed("godotengine/godot", ["games"], ["openalternative-cc0", "good-first-issue-mit"], {
    replaces: ["Unity", "Unreal Engine", "GameMaker"],
    outcomes: ["game engine", "2d game creation", "3d game creation"],
    newcomerFriendly: true,
  }),
  seed("bevyengine/bevy", ["games"], ["opensorts-vetted"], {
    outcomes: ["rust game engine", "ecs game engine"],
  }),
  seed("4ian/gdevelop", ["games"], ["opensorts-vetted"], {
    replaces: ["Construct", "GameMaker"],
    outcomes: ["no-code game maker", "2d games"],
  }),
  seed("renpy/renpy", ["games", "writing"], ["opensorts-vetted"], {
    outcomes: ["visual novel engine", "interactive storytelling"],
  }),
  seed("luanti-org/luanti", ["games"], ["opensorts-vetted"], {
    replaces: ["Minecraft"],
    outcomes: ["voxel game engine", "sandbox worlds"],
  }),
  seed("minetest/minetest", ["games"], ["opensorts-vetted"], {
    replaces: ["Minecraft"],
    outcomes: ["voxel game engine"],
  }),
  seed("openra/openra", ["games"], ["opensorts-vetted"], {
    outcomes: ["strategy game", "open source game"],
  }),
  seed("wesnoth/wesnoth", ["games"], ["opensorts-vetted"], {
    outcomes: ["turn-based strategy", "open source game"],
  }),
  seed("supertuxkart/stk-code", ["games"], ["opensorts-vetted"], {
    replaces: ["Mario Kart"],
    outcomes: ["kart racing game", "open source game"],
  }),

  // Make Physical Things
  seed("freecad/freecad", ["physical"], ["opensorts-vetted"], {
    replaces: ["Fusion 360", "SolidWorks", "AutoCAD"],
    outcomes: ["parametric cad", "3d printing design", "mechanical cad"],
  }),
  seed("prusa3d/prusaslicer", ["physical"], ["opensorts-vetted"], {
    outcomes: ["3d printing slicer", "gcode generation"],
  }),
  seed("softfever/orcaslicer", ["physical"], ["opensorts-vetted"], {
    outcomes: ["3d printing slicer", "gcode generation"],
  }),
  seed("openscad/openscad", ["physical"], ["opensorts-vetted"], {
    outcomes: ["code-based cad", "parametric 3d printing"],
  }),
  seed("wled/wled", ["physical", "home"], ["opensorts-vetted"], {
    outcomes: ["led lighting control", "esp32 leds", "smart lights"],
  }),
  seed("kicad/code/kicad", ["physical"], ["opensorts-vetted"], {
    replaces: ["Altium", "Eagle"],
    outcomes: ["pcb design", "electronics schematics"],
  }),
  seed("inkstitch/inkstitch", ["physical"], ["opensorts-vetted"], {
    outcomes: ["machine embroidery", "textile fabrication"],
  }),
  seed("klipper3d/klipper", ["physical"], ["opensorts-vetted"], {
    outcomes: ["3d printer firmware"],
  }),

  // Smart Home & Gadgets
  seed("home-assistant/core", ["home"], ["awesome-selfhosted-id", "good-first-issue-mit"], {
    replaces: ["Google Home", "Apple HomeKit", "SmartThings"],
    outcomes: ["local smart home", "home automation"],
    newcomerFriendly: true,
  }),
  seed("esphome/esphome", ["home"], ["opensorts-vetted"], {
    outcomes: ["esp32 sensors", "smart home firmware"],
  }),
  seed("meshtastic/firmware", ["home"], ["opensorts-vetted"], {
    outcomes: ["off-grid radio", "lora mesh messaging"],
  }),
  seed("koenkk/zigbee2mqtt", ["home"], ["opensorts-vetted"], {
    outcomes: ["zigbee bridge", "local smart devices"],
  }),
  seed("blakeblackshear/frigate", ["home"], ["opensorts-vetted"], {
    replaces: ["Ring", "Nest Aware"],
    outcomes: ["local nvr", "security cameras"],
  }),

  // Your Stuff, Your Way
  seed("nextcloud/server", ["privacy"], ["openalternative-cc0", "awesome-selfhosted-id", "good-first-issue-mit"], {
    replaces: ["Google Drive", "Dropbox", "OneDrive"],
    outcomes: ["personal cloud", "file sync", "self-hosted workspace"],
    newcomerFriendly: true,
  }),
  seed("jellyfin/jellyfin", ["privacy"], ["openalternative-cc0", "awesome-selfhosted-id"], {
    replaces: ["Plex", "Emby"],
    outcomes: ["self-hosted media server", "movie and music library"],
  }),
  seed("syncthing/syncthing", ["privacy"], ["openalternative-cc0", "awesome-selfhosted-id", "good-first-issue-mit"], {
    replaces: ["Dropbox", "Resilio Sync"],
    outcomes: ["peer-to-peer file sync", "private sync"],
    newcomerFriendly: true,
  }),
  seed("dani-garcia/vaultwarden", ["privacy"], ["openalternative-cc0", "awesome-selfhosted-id"], {
    replaces: ["1Password", "LastPass"],
    outcomes: ["password manager", "self-hosted vault"],
  }),
  seed("paperless-ngx/paperless-ngx", ["privacy"], ["openalternative-cc0", "awesome-selfhosted-id"], {
    outcomes: ["document scanning", "paperless archive", "ocr archive"],
  }),
  seed("keepassxreboot/keepassxc", ["privacy"], ["opensorts-vetted"], {
    replaces: ["1Password", "LastPass"],
    outcomes: ["offline password manager"],
  }),
  seed("bitwarden/clients", ["privacy"], ["opensorts-vetted"], {
    replaces: ["1Password", "LastPass"],
    outcomes: ["password manager"],
  }),

  // Communities & Communication
  seed("mastodon/mastodon", ["community"], ["openalternative-cc0", "awesome-selfhosted-id"], {
    replaces: ["X", "Twitter"],
    outcomes: ["fediverse social network", "microblogging"],
  }),
  seed("pixelfed/pixelfed", ["community", "photography"], ["awesome-selfhosted-id"], {
    replaces: ["Instagram"],
    outcomes: ["photo sharing", "fediverse"],
  }),
  seed("chocobozzz/peertube", ["community", "video"], ["awesome-selfhosted-id"], {
    replaces: ["YouTube", "Vimeo"],
    outcomes: ["video hosting", "federated video"],
  }),
  seed("discourse/discourse", ["community"], ["openalternative-cc0", "awesome-selfhosted-id"], {
    outcomes: ["community forum", "discussion board"],
  }),
  seed("jitsi/jitsi-meet", ["community"], ["awesome-selfhosted-id"], {
    replaces: ["Zoom", "Google Meet"],
    outcomes: ["video conferencing", "video calls"],
  }),
  seed("element-hq/element-web", ["community"], ["awesome-selfhosted-id"], {
    replaces: ["Slack", "Discord"],
    outcomes: ["encrypted team chat", "matrix client"],
  }),
  seed("tryghost/ghost", ["community", "business"], ["openalternative-cc0", "awesome-selfhosted-id"], {
    replaces: ["Substack", "Medium"],
    outcomes: ["newsletter", "independent publishing", "blog"],
  }),
  seed("zulip/zulip", ["community"], ["openalternative-cc0", "awesome-selfhosted-id", "good-first-issue-mit"], {
    replaces: ["Slack", "Microsoft Teams"],
    outcomes: ["organized team chat", "threaded messaging"],
    newcomerFriendly: true,
  }),

  // Learn & Teach
  seed("ankitects/anki", ["learn"], ["opensorts-vetted"], {
    replaces: ["Quizlet"],
    outcomes: ["flashcards", "spaced repetition", "study"],
  }),
  seed("kiwix/kiwix-tools", ["learn"], ["opensorts-vetted"], {
    outcomes: ["offline wikipedia", "offline knowledge"],
  }),
  seed("moodle/moodle", ["learn"], ["opensorts-vetted"], {
    replaces: ["Canvas LMS", "Blackboard"],
    outcomes: ["learning management", "online courses"],
  }),
  seed("scratchfoundation/scratch-gui", ["learn", "games"], ["opensorts-vetted"], {
    outcomes: ["coding for kids", "visual programming"],
  }),
  seed("learningequality/kolibri", ["learn"], ["opensorts-vetted"], {
    outcomes: ["offline education", "classroom learning"],
  }),

  // Explore Science, Maps & Data
  seed("qgis/qgis", ["science"], ["opensorts-vetted"], {
    replaces: ["ArcGIS"],
    outcomes: ["gis mapping", "cartography", "spatial analysis"],
  }),
  seed("stellarium/stellarium", ["science"], ["good-first-issue-mit"], {
    outcomes: ["planetarium", "astronomy", "night sky"],
    newcomerFriendly: true,
  }),
  seed("organicmaps/organicmaps", ["science"], ["opensorts-vetted"], {
    replaces: ["Google Maps"],
    outcomes: ["offline maps", "hiking navigation", "openstreetmap"],
  }),
  seed("gephi/gephi", ["science"], ["opensorts-vetted"], {
    outcomes: ["network graph visualization", "data visualization"],
  }),
  seed("jupyterlab/jupyterlab", ["science"], ["good-first-issue-mit"], {
    outcomes: ["interactive notebooks", "data analysis"],
    newcomerFriendly: true,
  }),
  seed("marimo-team/marimo", ["science"], ["opensorts-vetted"], {
    outcomes: ["reactive python notebooks", "data exploration"],
  }),

  // AI Tools for Creatives
  seed("ollama/ollama", ["ai"], ["openalternative-cc0", "good-first-issue-mit"], {
    replaces: ["ChatGPT API"],
    outcomes: ["local llm", "offline ai models"],
    newcomerFriendly: true,
  }),
  seed("open-webui/open-webui", ["ai"], ["openalternative-cc0", "awesome-selfhosted-id"], {
    replaces: ["ChatGPT"],
    outcomes: ["local ai chat", "self-hosted ai interface"],
  }),
  seed("comfyanonymous/comfyui", ["ai", "art"], ["opensorts-vetted"], {
    replaces: ["Midjourney"],
    outcomes: ["local image generation", "node-based diffusion"],
  }),
  seed("ggerganov/whisper.cpp", ["ai", "music"], ["opensorts-vetted"], {
    outcomes: ["local speech to text", "audio transcription"],
  }),
  seed("rhasspy/piper", ["ai", "music"], ["opensorts-vetted"], {
    outcomes: ["local text to speech", "voice synthesis"],
  }),
  seed("invoke-ai/invokeai", ["ai", "art"], ["opensorts-vetted"], {
    replaces: ["Midjourney"],
    outcomes: ["creative image generation", "ai canvas"],
  }),

  // Run a Project, Business or Site
  seed("actualbudget/actual", ["business"], ["openalternative-cc0", "awesome-selfhosted-id"], {
    replaces: ["YNAB", "Mint"],
    outcomes: ["personal budgeting", "envelope budgeting", "personal finance"],
  }),
  seed("calcom/cal.com", ["business"], ["openalternative-cc0"], {
    replaces: ["Calendly"],
    outcomes: ["appointment scheduling", "booking calendar"],
  }),
  seed("plankanban/planka", ["business"], ["openalternative-cc0"], {
    replaces: ["Trello"],
    outcomes: ["kanban board", "task board", "project management"],
  }),
  seed("makeplane/plane", ["business"], ["openalternative-cc0", "awesome-selfhosted-id"], {
    replaces: ["Jira", "Linear"],
    outcomes: ["project management", "issue tracking"],
  }),
  seed("plausible/analytics", ["business"], ["openalternative-cc0", "awesome-selfhosted-id"], {
    replaces: ["Google Analytics"],
    outcomes: ["privacy web analytics"],
  }),
  seed("umami-software/umami", ["business"], ["openalternative-cc0", "awesome-selfhosted-id"], {
    replaces: ["Google Analytics"],
    outcomes: ["simple web analytics"],
  }),
  seed("invoiceninja/invoiceninja", ["business"], ["awesome-selfhosted-id"], {
    replaces: ["FreshBooks", "QuickBooks"],
    outcomes: ["invoicing", "small business billing"],
  }),
  seed("gohugoio/hugo", ["business"], ["opensorts-vetted"], {
    outcomes: ["static site generator", "portfolio site"],
  }),
  seed("directus/directus", ["business"], ["openalternative-cc0"], {
    replaces: ["Airtable", "Contentful"],
    outcomes: ["headless cms", "data studio"],
  }),

  // Free Assets
  seed("lucide-icons/lucide", ["assets"], ["opensorts-vetted"], {
    outcomes: ["svg icon pack", "ui icons"],
  }),
  seed("tabler/tabler-icons", ["assets"], ["opensorts-vetted"], {
    outcomes: ["svg icons", "free icon pack"],
  }),
  seed("tailwindlabs/heroicons", ["assets"], ["opensorts-vetted"], {
    outcomes: ["svg icons", "interface icons"],
  }),
  seed("ryanoasis/nerd-fonts", ["assets"], ["opensorts-vetted"], {
    outcomes: ["patched fonts", "developer fonts"],
  }),
  seed("rsms/inter", ["assets"], ["opensorts-vetted"], {
    outcomes: ["open source font", "ui typeface"],
  }),
  seed("jetbrains/jetbrainsmono", ["assets"], ["opensorts-vetted"], {
    outcomes: ["open source font", "monospace typeface"],
  }),

  // Weird & Experimental
  seed("processing/p5.js", ["experimental", "art", "learn"], ["opensorts-vetted"], {
    outcomes: ["creative coding", "generative art", "interactive sketches"],
  }),
  seed("processing/processing4", ["experimental", "art"], ["opensorts-vetted"], {
    outcomes: ["creative coding", "visual arts sketchbook"],
  }),
  seed("ojack/hydra", ["experimental", "video"], ["opensorts-vetted"], {
    outcomes: ["live coding visuals", "video synth", "shaders"],
  }),
  seed("hundredrabbits/orca", ["experimental", "music"], ["opensorts-vetted"], {
    outcomes: ["live coding sequencer", "esoteric music tool"],
  }),
  seed("openframeworks/openframeworks", ["experimental"], ["opensorts-vetted"], {
    outcomes: ["creative coding", "interactive installations"],
  }),
  seed("nannou-org/nannou", ["experimental"], ["opensorts-vetted"], {
    outcomes: ["creative coding", "generative visuals"],
  }),

  // Accessibility & Utilities
  seed("localsend/localsend", ["accessibility", "privacy"], ["openalternative-cc0"], {
    replaces: ["AirDrop", "Nearby Share"],
    outcomes: ["local file sharing", "cross-platform transfer"],
  }),
  seed("stirling-tools/stirling-pdf", ["accessibility"], ["awesome-selfhosted-id"], {
    replaces: ["Adobe Acrobat"],
    outcomes: ["pdf editor", "pdf converter", "local pdf tools"],
  }),
  seed("nvaccess/nvda", ["accessibility"], ["opensorts-vetted"], {
    replaces: ["JAWS"],
    outcomes: ["screen reader", "assistive technology"],
  }),
  seed("tesseract-ocr/tesseract", ["accessibility"], ["opensorts-vetted"], {
    outcomes: ["optical character recognition", "ocr", "text extraction"],
  }),
  seed("dynobo/normcap", ["accessibility"], ["opensorts-vetted"], {
    outcomes: ["screen ocr", "copy text from screen"],
  }),
  seed("corentinth/it-tools", ["accessibility"], ["opensorts-vetted"], {
    outcomes: ["browser utilities", "converters"],
  }),
];

const seedByRepo = new Map(permittedSeeds.map((entry) => [entry.repo, entry]));

export function lookupPermittedSeed(repo: string): PermittedSeed | undefined {
  return seedByRepo.get(
    repo
      .trim()
      .toLowerCase()
      .replace(/\.git$/i, "")
      .replace(/^\/+|\/+$/g, ""),
  );
}

export function resolveEditorialSources(
  ids: readonly EditorialSourceId[],
): EditorialSource[] {
  return ids.map((id) => editorialSourcesCatalog[id]);
}

/**
 * Unsupported or scraping-restricted directories kept strictly reference-only.
 * Never fetched or bulk-imported by OpenSorts discovery routes.
 */
export const referenceOnlyDirectories = [
  {
    name: "GitHub Trending",
    url: "https://github.com/trending",
    note: "Reference link only — no official GitHub API endpoint; HTML scraping disallowed.",
  },
  {
    name: "selfh.st Apps",
    url: "https://selfh.st/apps",
    note: "Reference link only — no open bulk-import license.",
  },
  {
    name: "Flathub",
    url: "https://flathub.org",
    note: "Reference link only — includes proprietary apps alongside FLOSS; separate AppStream media rights.",
  },
  {
    name: "Up For Grabs",
    url: "https://up-for-grabs.net",
    note: "Reference link only — MIT license explicitly scopes site theme/scripts, not contributor YAML prose.",
  },
  {
    name: "LibHunt",
    url: "https://www.libhunt.com",
    note: "Reference link only — no free public import API.",
  },
  {
    name: "DevHunt",
    url: "https://devhunt.org",
    note: "Reference link only — robots.txt explicitly disallows /api/.",
  },
] as const;
