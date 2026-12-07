import { agentSkillsCatalog } from "./agent-skills-catalog.ts";
import type { Project } from "./catalog.ts";
import { editorialSourcesCatalog } from "./discovery-seeds.ts";

/**
 * Verified curated entries processed from docs/grok-discovery-catalog.md.
 * Live reachability, root license presence, and official cover URLs (HTTP 200/206 image/*)
 * were verified on 2026-11-27. Preserves category assignments and cross-listings.
 *
 * Excluded / held leads (recorded transparently):
 *  - Hashem-Al-Ghaili/music-maker: no root license file found (held per license policy)
 *  - pimatic/pimatic: unmaintained (last code push 2022-10-21; >4 years stale)
 *  - Unresolved text-only follow-up names without canonical repo links in the doc
 */
export const grokCatalogHeldLeads = [
  {
    name: "Music Maker",
    source: "https://github.com/Hashem-Al-Ghaili/music-maker",
    reason: "No root license file found during live verification; held pending license clarity.",
  },
  {
    name: "pimatic",
    source: "https://github.com/pimatic/pimatic",
    reason: "Unmaintained (last push 2022-10-21); held per maintenance check requirement.",
  }
] as const;

const rawGrokCatalog: Project[] = [
  // November 28. Canonical GitHub identities, forge-declared licenses, and checked cover URLs.
  {
    "id": "github:opensensenova/sensenova-u1",
    "name": "SenseNova U1.6",
    "title": "SenseNova U1.6",
    "description": "Generate and revise illustrations, posters, and images with a multimodal model.",
    "category": "Make Art & Design",
    "categoryIds": [
      "art",
      "ai"
    ],
    "art": "design",
    "repo": "OpenSenseNova/SenseNova-U1",
    "source": "https://github.com/OpenSenseNova/SenseNova-U1",
    "homepage": "https://github.com/OpenSenseNova/SenseNova-U1/blob/main/docs/u1.6_model.md",
    "origin": "github",
    "keywords": [
      "image editing",
      "image generation",
      "illustration",
      "poster"
    ],
    "possibilities": [
      "Generate and revise illustrations, posters, and images with a multimodal model."
    ],
    "requirements": "Model runtime and weights required. Check the terms for the exact checkpoint and workflow.",
    "license": "Apache-2.0",
    "vetted": true,
    "effort": "setup",
    "kind": "library"
  },
  {
    "id": "github:salute-developers/giga-edge-enhance",
    "name": "GigaEdge Enhance",
    "title": "GigaEdge Enhance",
    "description": "Add local speech cleanup and noise suppression to an app.",
    "category": "Make Music & Audio",
    "categoryIds": [
      "music",
      "accessibility"
    ],
    "art": "audio",
    "repo": "salute-developers/giga-edge-enhance",
    "source": "https://github.com/salute-developers/giga-edge-enhance",
    "origin": "github",
    "keywords": [
      "speech",
      "noise reduction",
      "microphone",
      "DSP"
    ],
    "possibilities": [
      "Add local speech cleanup and noise suppression to an app."
    ],
    "requirements": "Audio SDK. Check upstream model and dependency terms.",
    "license": "MIT",
    "vetted": true,
    "effort": "setup",
    "kind": "library"
  },
  {
    "id": "github:cyruspastelero/demo-studio",
    "name": "demo-studio",
    "title": "demo-studio",
    "description": "Record a working web app and turn it into a narrated product demo.",
    "category": "Video, Film & Animation",
    "categoryIds": [
      "video",
      "ai"
    ],
    "art": "media",
    "repo": "cyruspastelero/demo-studio",
    "source": "https://github.com/cyruspastelero/demo-studio",
    "homepage": "https://demo-studio.pastelero.ph",
    "origin": "github",
    "keywords": [
      "screen recording",
      "demo video",
      "narration",
      "playwright"
    ],
    "possibilities": [
      "Record a working web app and turn it into a narrated product demo."
    ],
    "requirements": "Claude Code plugin with browser recording setup.",
    "license": "MIT",
    "vetted": true,
    "effort": "setup",
    "kind": "library"
  },
  {
    "id": "github:earthtojake/text-to-cad",
    "name": "text-to-cad",
    "title": "text-to-cad",
    "description": "Create and maintain CAD models with a coding assistant.",
    "category": "Make Physical Things",
    "categoryIds": [
      "physical",
      "ai"
    ],
    "art": "build",
    "repo": "earthtojake/text-to-cad",
    "source": "https://github.com/earthtojake/text-to-cad",
    "homepage": "https://www.texttocad.dev",
    "origin": "github",
    "keywords": [
      "CAD",
      "fabrication",
      "3D modeling"
    ],
    "possibilities": [
      "Create and maintain CAD models with a coding assistant."
    ],
    "requirements": "Requires a coding assistant and local CAD tooling.",
    "license": "MIT",
    "vetted": true,
    "effort": "setup",
    "kind": "library"
  },
  {
    "id": "github:agillis/tessera",
    "name": "Tessera",
    "title": "Tessera",
    "description": "Turn compatible ESP32 touchscreens into Home Assistant control panels.",
    "category": "Smart Home & Gadgets",
    "categoryIds": [
      "home"
    ],
    "art": "build",
    "repo": "agillis/tessera",
    "source": "https://github.com/agillis/tessera",
    "origin": "github",
    "keywords": [
      "home assistant",
      "smart home",
      "ESP32",
      "dashboard"
    ],
    "possibilities": [
      "Turn compatible ESP32 touchscreens into Home Assistant control panels."
    ],
    "requirements": "Requires Home Assistant and supported touchscreen hardware.",
    "license": "AGPL-3.0",
    "vetted": true,
    "effort": "setup",
    "kind": "software"
  },
  {
    "id": "github:opengeos/geolibre",
    "name": "GeoLibre",
    "title": "GeoLibre",
    "description": "Open and explore geographic data in an interactive browser map.",
    "category": "Explore Science, Maps & Data",
    "categoryIds": [
      "science"
    ],
    "art": "data",
    "repo": "opengeos/GeoLibre",
    "source": "https://github.com/opengeos/GeoLibre",
    "homepage": "https://geolibre.app",
    "origin": "github",
    "keywords": [
      "GIS",
      "maps",
      "geospatial",
      "visualization"
    ],
    "possibilities": [
      "Open and explore geographic data in an interactive browser map."
    ],
    "requirements": "Browser app. Check licenses for any maps and datasets used.",
    "license": "MIT",
    "vetted": true,
    "effort": "browser",
    "kind": "software",
    "thumbnail": {
      "url": "https://assets.geolibre.app/images/GeoLibre-demo.webp",
      "creditUrl": "https://github.com/opengeos/GeoLibre#readme",
      "creditLabel": "Project preview · opengeos/GeoLibre",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:finktheartist/aura-clash-ui",
    "name": "Aura Clash UI",
    "title": "Aura Clash UI",
    "description": "Experiment with web controls that use animated fighting-game effects.",
    "category": "Games & Interactive Experiences",
    "categoryIds": [
      "games",
      "experimental"
    ],
    "art": "games",
    "repo": "finktheartist/aura-clash-ui",
    "source": "https://github.com/finktheartist/aura-clash-ui",
    "homepage": "https://aura-clash-ui.vercel.app",
    "origin": "github",
    "keywords": [
      "WebGL",
      "game interface",
      "effects",
      "animation"
    ],
    "possibilities": [
      "Experiment with web controls that use animated fighting-game effects."
    ],
    "requirements": "Browser demo uses WebGL2. This is a UI toolkit.",
    "license": "MIT",
    "vetted": true,
    "effort": "browser",
    "kind": "library"
  },
  {
    "id": "github:mrbizarro/phosphene",
    "name": "Phosphene",
    "title": "Phosphene",
    "description": "Generate and edit images, video, and audio with local models.",
    "category": "AI Tools for Creatives",
    "categoryIds": [
      "ai",
      "video",
      "music"
    ],
    "art": "media",
    "repo": "mrbizarro/Phosphene",
    "source": "https://github.com/mrbizarro/Phosphene",
    "homepage": "https://phosphene.video/",
    "origin": "github",
    "keywords": [
      "local AI",
      "image generation",
      "video",
      "audio"
    ],
    "possibilities": [
      "Generate and edit images, video, and audio with local models."
    ],
    "requirements": "Apple Silicon Mac. Model licenses and hardware demands vary.",
    "license": "MIT",
    "vetted": true,
    "effort": "install",
    "kind": "software"
  },
  {
    "id": "github:matthewoho/meru-mind",
    "name": "meru-mind",
    "title": "meru-mind",
    "description": "Keep shared agent knowledge in a local versioned store.",
    "category": "Writing, Publishing & Knowledge",
    "categoryIds": [
      "writing",
      "ai"
    ],
    "art": "notes",
    "repo": "Matthewoho/meru-mind",
    "source": "https://github.com/Matthewoho/meru-mind",
    "origin": "github",
    "keywords": [
      "knowledge",
      "agent memory",
      "SQLite"
    ],
    "possibilities": [
      "Keep shared agent knowledge in a local versioned store."
    ],
    "requirements": "SQLite-based infrastructure for developer workflows.",
    "license": "MIT",
    "vetted": true,
    "effort": "setup",
    "kind": "library"
  },
  {
    "id": "github:bjarneo/quire",
    "name": "Quire",
    "title": "Quire",
    "description": "Write and organize Markdown notes stored in ordinary folders.",
    "category": "Writing, Publishing & Knowledge",
    "categoryIds": [
      "writing"
    ],
    "art": "notes",
    "repo": "bjarneo/quire",
    "source": "https://github.com/bjarneo/quire",
    "homepage": "https://bjarneo.github.io/quire/",
    "origin": "github",
    "keywords": [
      "notes",
      "Markdown",
      "Android",
      "writing"
    ],
    "possibilities": [
      "Write and organize Markdown notes stored in ordinary folders."
    ],
    "requirements": "Desktop and Android downloads.",
    "license": "MIT",
    "vetted": true,
    "effort": "install",
    "kind": "software",
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/bjarneo/quire/main/site/assets/editor-light.png",
      "creditUrl": "https://github.com/bjarneo/quire#readme",
      "creditLabel": "Project preview · bjarneo/quire",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:rigel-cms/rigel",
    "name": "Rigel CMS",
    "title": "Rigel CMS",
    "description": "Edit and preview an Astro site visually, then publish changes through GitHub.",
    "category": "Run a Project, Business or Site",
    "categoryIds": [
      "business",
      "writing"
    ],
    "art": "web",
    "repo": "rigel-cms/rigel",
    "source": "https://github.com/rigel-cms/rigel",
    "homepage": "https://rigelcms.dev",
    "origin": "github",
    "keywords": [
      "website",
      "Astro",
      "CMS",
      "publishing"
    ],
    "possibilities": [
      "Edit and preview an Astro site visually, then publish changes through GitHub."
    ],
    "requirements": "Requires an Astro site and GitHub setup.",
    "license": "Apache-2.0",
    "vetted": true,
    "effort": "setup",
    "kind": "software"
  },
  {
    "id": "github:rsaturns/backuparr",
    "name": "Backuparr",
    "title": "Backuparr",
    "description": "Schedule encrypted backups for self-hosted apps and restore them from a web dashboard.",
    "category": "Your Stuff, Your Way",
    "categoryIds": [
      "privacy"
    ],
    "art": "host",
    "repo": "rsaturns/backuparr",
    "source": "https://github.com/rsaturns/backuparr",
    "homepage": "https://backuparr.com",
    "origin": "github",
    "keywords": [
      "backups",
      "restore",
      "homelab",
      "Docker"
    ],
    "possibilities": [
      "Schedule encrypted backups for self-hosted apps and restore them from a web dashboard."
    ],
    "requirements": "Self-hosted server setup.",
    "license": "AGPL-3.0",
    "vetted": true,
    "effort": "server",
    "kind": "software",
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/rsaturns/backuparr/main/docs/screenshots/overview.png",
      "creditUrl": "https://github.com/rsaturns/backuparr#readme",
      "creditLabel": "Project preview · rsaturns/backuparr",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:altic-dev/fluidvoice",
    "name": "FluidVoice",
    "title": "FluidVoice",
    "description": "Dictate text into desktop apps using local speech recognition.",
    "category": "Accessibility & Utilities",
    "categoryIds": [
      "accessibility"
    ],
    "art": "audio",
    "repo": "altic-dev/FluidVoice",
    "source": "https://github.com/altic-dev/FluidVoice",
    "homepage": "https://altic.dev/fluid",
    "origin": "github",
    "keywords": [
      "dictation",
      "voice typing",
      "speech-to-text"
    ],
    "possibilities": [
      "Dictate text into desktop apps using local speech recognition."
    ],
    "requirements": "Check platform and model support. Optional components can have separate terms.",
    "license": "GPL-3.0",
    "vetted": true,
    "effort": "install",
    "kind": "software"
  },
  {
    "id": "github:cjpais/handy",
    "name": "Handy",
    "title": "Handy",
    "description": "Use a shortcut to dictate text anywhere on your desktop.",
    "category": "Accessibility & Utilities",
    "categoryIds": [
      "accessibility",
      "music"
    ],
    "art": "audio",
    "repo": "cjpais/Handy",
    "source": "https://github.com/cjpais/Handy",
    "homepage": "https://handy.computer",
    "origin": "github",
    "keywords": [
      "dictation",
      "offline",
      "transcription"
    ],
    "possibilities": [
      "Use a shortcut to dictate text anywhere on your desktop."
    ],
    "requirements": "Desktop install and a local speech model.",
    "license": "MIT",
    "vetted": true,
    "effort": "install",
    "kind": "software"
  },
  {
    "id": "github:fatihmcicek/learn-3d-anything",
    "name": "Learn 3D Anything",
    "title": "Learn 3D Anything",
    "description": "Explore math concepts with interactive 3D models.",
    "category": "Learn & Teach",
    "categoryIds": [
      "learn"
    ],
    "art": "data",
    "repo": "fatihmcicek/learn-3d-anything",
    "source": "https://github.com/fatihmcicek/learn-3d-anything",
    "homepage": "https://fatihmcicek.github.io/learn-3d-anything/",
    "origin": "github",
    "keywords": [
      "math",
      "education",
      "classroom",
      "geometry"
    ],
    "possibilities": [
      "Explore math concepts with interactive 3D models."
    ],
    "requirements": "Opens in a browser.",
    "license": "MIT",
    "vetted": true,
    "effort": "browser",
    "kind": "software"
  },
  {
    "id": "github:hiroki-abe-58/comfyui-pixrestore",
    "name": "ComfyUI-PixRestore",
    "title": "ComfyUI-PixRestore",
    "description": "Reduce noise, blur, and compression artifacts with a ComfyUI restoration node.",
    "category": "Photography",
    "categoryIds": [
      "photography",
      "ai"
    ],
    "art": "design",
    "repo": "hiroki-abe-58/ComfyUI-PixRestore",
    "source": "https://github.com/hiroki-abe-58/ComfyUI-PixRestore",
    "origin": "github",
    "keywords": [
      "photo restoration",
      "denoise",
      "deblur",
      "ComfyUI"
    ],
    "possibilities": [
      "Reduce noise, blur, and compression artifacts with a ComfyUI restoration node."
    ],
    "requirements": "ComfyUI and model setup. Check upstream code and weights separately.",
    "license": "MIT",
    "vetted": true,
    "effort": "setup",
    "kind": "library"
  },
  {
    "id": "github:heribertg/klacks.api",
    "name": "Klacks",
    "title": "Klacks",
    "description": "Plan shifts and rosters for teams.",
    "category": "Communities & Communication",
    "categoryIds": [
      "community",
      "business"
    ],
    "art": "work",
    "repo": "HeribertG/Klacks.Api",
    "source": "https://github.com/HeribertG/Klacks.Api",
    "homepage": "https://klacks-software.ch",
    "origin": "github",
    "keywords": [
      "shift scheduling",
      "roster",
      "staffing"
    ],
    "possibilities": [
      "Plan shifts and rosters for teams."
    ],
    "requirements": "Self-hosted workforce scheduling. Volunteer signup and offline check-in are unverified.",
    "license": "AGPL-3.0",
    "vetted": true,
    "effort": "server",
    "kind": "software"
  },
  {
    "id": "github:marcinz606/negpy",
    "name": "NegPy",
    "title": "NegPy",
    "description": "Convert scanned film negatives and correct their color locally.",
    "category": "Photography",
    "categoryIds": [
      "photography"
    ],
    "art": "design",
    "repo": "marcinz606/NegPy",
    "source": "https://github.com/marcinz606/NegPy",
    "homepage": "https://marcinzawalski.cc/software",
    "origin": "github",
    "keywords": [
      "film",
      "negative inversion",
      "scan",
      "dust removal"
    ],
    "possibilities": [
      "Convert scanned film negatives and correct their color locally."
    ],
    "requirements": "Desktop setup. Infrared dust removal requires scans with an infrared channel.",
    "license": "GPL-3.0",
    "vetted": true,
    "effort": "install",
    "kind": "software",
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/marcinz606/NegPy/main/docs/media/0680.webp",
      "creditUrl": "https://github.com/marcinz606/NegPy#readme",
      "creditLabel": "Project preview · marcinz606/NegPy",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:vidakhoshpey22/dumirror_robo",
    "name": "Dumirror_Robo",
    "title": "Dumirror_Robo",
    "description": "Animate a small OLED screen as a robot face.",
    "category": "Weird & Experimental",
    "categoryIds": [
      "experimental",
      "physical"
    ],
    "art": "build",
    "repo": "VIDAKHOSHPEY22/Dumirror_Robo",
    "source": "https://github.com/VIDAKHOSHPEY22/Dumirror_Robo",
    "origin": "github",
    "keywords": [
      "Arduino",
      "robot",
      "OLED",
      "animation"
    ],
    "possibilities": [
      "Animate a small OLED screen as a robot face."
    ],
    "requirements": "Requires an Arduino-compatible board and supported SSD1306 display.",
    "license": "MIT",
    "vetted": true,
    "effort": "setup",
    "kind": "library",
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/VIDAKHOSHPEY22/Dumirror_Robo/main/images/animations/sneeze.gif",
      "creditUrl": "https://github.com/VIDAKHOSHPEY22/Dumirror_Robo#readme",
      "creditLabel": "Project preview · VIDAKHOSHPEY22/Dumirror_Robo",
      "kind": "screenshot",
      "animated": true
    }
  },
  {
    "id": "github:kajisho5/ffmpeg-skill",
    "name": "ffmpeg-skill",
    "title": "ffmpeg-skill",
    "description": "Use a coding assistant to cut, caption, and reframe videos with FFmpeg.",
    "category": "Video, Film & Animation",
    "categoryIds": [
      "video",
      "ai"
    ],
    "art": "media",
    "repo": "kajisho5/ffmpeg-skill",
    "source": "https://github.com/kajisho5/ffmpeg-skill",
    "homepage": "https://kajisho5.github.io/ffmpeg-skill/",
    "origin": "github",
    "keywords": [
      "video editing",
      "FFmpeg",
      "captions",
      "reframe"
    ],
    "possibilities": [
      "Use a coding assistant to cut, caption, and reframe videos with FFmpeg."
    ],
    "requirements": "Requires FFmpeg and a compatible coding assistant.",
    "license": "MIT",
    "vetted": true,
    "effort": "setup",
    "kind": "library",
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/kajisho5/ffmpeg-skill/main/docs/demos/captions_pop_karaoke.gif",
      "creditUrl": "https://github.com/kajisho5/ffmpeg-skill#readme",
      "creditLabel": "Project preview · kajisho5/ffmpeg-skill",
      "kind": "screenshot",
      "animated": true
    }
  },
  {
    "id": "github:orama-interactive/pixelorama",
    "name": "Pixelorama",
    "title": "Pixelorama",
    "description": "Feature for making sprites and tiles.",
    "category": "Make Art & Design",
    "categoryIds": [
      "art",
      "games",
      "video"
    ],
    "art": "design",
    "repo": "Orama-Interactive/Pixelorama",
    "source": "https://github.com/Orama-Interactive/Pixelorama",
    "homepage": "https://orama-interactive.github.io/Pixelorama/",
    "origin": "github",
    "keywords": [
      "pixelorama",
      "pixel",
      "art",
      "games",
      "video"
    ],
    "possibilities": [
      "Visit Pixelorama at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Make Art & Design, Games & Interactive Experiences, Video, Film & Animation."
    ],
    "requirements": "Feature for making sprites and tiles. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true,
    "thumbnail": {
      "url": "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2779170/ss_54395040c25b243cb82a3bd68778e19e04b43ade.1920x1080.jpg?t=1719424898",
      "creditUrl": "https://github.com/Orama-Interactive/Pixelorama/blob/efa7baef2b2029b993cf9df28f32211cb5309e04/README.md",
      "creditLabel": "Screenshot · Orama-Interactive/Pixelorama",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:piskelapp/piskel",
    "name": "Piskel",
    "title": "Piskel",
    "description": "Animate sprites in a browser.",
    "category": "Make Art & Design",
    "categoryIds": [
      "art"
    ],
    "art": "design",
    "repo": "piskelapp/piskel",
    "source": "https://github.com/piskelapp/piskel",
    "homepage": "https://www.piskelapp.com/",
    "origin": "github",
    "keywords": [
      "piskel",
      "pixel",
      "art"
    ],
    "possibilities": [
      "Visit Piskel at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Make Art & Design."
    ],
    "requirements": "Animate sprites in a browser. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "Apache-2.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://www.piskelapp.com/assets/home/screenshot.png",
      "creditUrl": "https://www.piskelapp.com/",
      "creditLabel": "Screenshot · piskelapp.com",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:libresprite/libresprite",
    "name": "LibreSprite",
    "title": "LibreSprite",
    "description": "Desktop sprite animation.",
    "category": "Make Art & Design",
    "categoryIds": [
      "art",
      "video"
    ],
    "art": "design",
    "repo": "LibreSprite/LibreSprite",
    "source": "https://github.com/LibreSprite/LibreSprite",
    "homepage": "https://libresprite.github.io/",
    "origin": "github",
    "keywords": [
      "libresprite",
      "pixel",
      "art",
      "video"
    ],
    "possibilities": [
      "Visit LibreSprite at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Make Art & Design, Video, Film & Animation."
    ],
    "requirements": "Desktop sprite animation. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "GPL-2.0",
    "vetted": true
  },
  {
    "id": "github:tezumie/image-to-pixel",
    "name": "Image-to-Pixel",
    "title": "Image-to-Pixel",
    "description": "Convert images with dithering and palettes. MIT library, Apache-2.0 app.",
    "category": "Make Art & Design",
    "categoryIds": [
      "art"
    ],
    "art": "design",
    "repo": "Tezumie/Image-to-Pixel",
    "source": "https://github.com/Tezumie/Image-to-Pixel",
    "homepage": "https://tezumie.github.io/Image-to-Pixel/",
    "origin": "github",
    "keywords": [
      "image",
      "pixel",
      "art"
    ],
    "possibilities": [
      "Visit Image-to-Pixel at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Make Art & Design."
    ],
    "requirements": "Convert images with dithering and palettes. MIT library, Apache-2.0 app. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": null,
    "vetted": true
  },
  {
    "id": "github:pencil2d/pencil",
    "name": "Pencil2D",
    "title": "Pencil2D",
    "description": "Feature for frame-by-frame drawing.",
    "category": "Video, Film & Animation",
    "categoryIds": [
      "video",
      "art"
    ],
    "art": "media",
    "repo": "pencil2d/pencil",
    "source": "https://github.com/pencil2d/pencil",
    "homepage": "https://www.pencil2d.org/",
    "origin": "github",
    "keywords": [
      "pencil2d",
      "2d",
      "animation",
      "video",
      "art"
    ],
    "possibilities": [
      "Visit Pencil2D at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Video, Film & Animation, Make Art & Design."
    ],
    "requirements": "Feature for frame-by-frame drawing. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "GPL-2.0",
    "vetted": true
  },
  {
    "id": "github:tahoma2d/tahoma2d",
    "name": "Tahoma2D",
    "title": "Tahoma2D",
    "description": "Make 2D and stop-motion shorts. Modified BSD with exceptions for third-party files and brushes.",
    "category": "Video, Film & Animation",
    "categoryIds": [
      "video",
      "art"
    ],
    "art": "media",
    "repo": "tahoma2d/tahoma2d",
    "source": "https://github.com/tahoma2d/tahoma2d",
    "homepage": "https://tahoma2d.org/",
    "origin": "github",
    "keywords": [
      "tahoma2d",
      "2d",
      "animation",
      "video",
      "art"
    ],
    "possibilities": [
      "Visit Tahoma2D at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Video, Film & Animation, Make Art & Design."
    ],
    "requirements": "Make 2D and stop-motion shorts. Modified BSD with exceptions for third-party files and brushes. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": null,
    "vetted": true,
    "thumbnail": {
      "url": "https://tahoma2d.org/media/screenshots/brushs.png",
      "creditUrl": "https://tahoma2d.org/",
      "creditLabel": "Screenshot · tahoma2d.org",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:friction2d/friction",
    "name": "Friction",
    "title": "Friction",
    "description": "Make motion graphics.",
    "category": "Video, Film & Animation",
    "categoryIds": [
      "video",
      "art"
    ],
    "art": "media",
    "repo": "friction2d/friction",
    "source": "https://github.com/friction2d/friction",
    "homepage": "https://friction.graphics/",
    "origin": "github",
    "keywords": [
      "friction",
      "2d",
      "animation",
      "video",
      "art"
    ],
    "possibilities": [
      "Visit Friction at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Video, Film & Animation, Make Art & Design."
    ],
    "requirements": "Make motion graphics. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "GPL-3.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://friction.graphics/assets/screenshots/friction-multiple-scenes.jpg",
      "creditUrl": "https://friction.graphics/",
      "creditLabel": "Screenshot · friction.graphics",
      "kind": "screenshot"
    }
  },
  {
    "id": "curated:glaxnimate",
    "name": "Glaxnimate",
    "title": "Glaxnimate",
    "description": "Make animated SVG and Lottie graphics.",
    "category": "Video, Film & Animation",
    "categoryIds": [
      "video",
      "art"
    ],
    "art": "media",
    "repo": "graphics",
    "source": "https://invent.kde.org/graphics/glaxnimate",
    "homepage": "https://glaxnimate.org/",
    "keywords": [
      "glaxnimate",
      "2d",
      "animation",
      "video",
      "art"
    ],
    "possibilities": [
      "Visit Glaxnimate at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Video, Film & Animation, Make Art & Design."
    ],
    "requirements": "Make animated SVG and Lottie graphics. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "GPL-3.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://glaxnimate.org/images/screenshots/main_window/main_window.png",
      "creditUrl": "https://glaxnimate.org/",
      "creditLabel": "Screenshot · glaxnimate.org",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:inochi2d/inochi-creator",
    "name": "Inochi Creator",
    "title": "Inochi Creator",
    "description": "Rig live 2D puppets. Preview artwork rights need checking.",
    "category": "Video, Film & Animation",
    "categoryIds": [
      "video",
      "art"
    ],
    "art": "media",
    "repo": "Inochi2D/inochi-creator",
    "source": "https://github.com/Inochi2D/inochi-creator",
    "homepage": "https://inochi2d.com/",
    "origin": "github",
    "keywords": [
      "inochi",
      "creator",
      "2d",
      "animation",
      "video",
      "art"
    ],
    "possibilities": [
      "Visit Inochi Creator at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Video, Film & Animation, Make Art & Design."
    ],
    "requirements": "Rig live 2D puppets. Preview artwork rights need checking. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "BSD",
    "vetted": true,
    "thumbnail": {
      "url": "https://user-images.githubusercontent.com/7032834/194462402-74c4a3e0-50ca-4b50-8e8d-164d97371f5a.png",
      "creditUrl": "https://github.com/Inochi2D/inochi-creator/blob/dba60811cff224f8cc9ce367b1d9291bfa5f7640/README.md",
      "creditLabel": "Project media · Inochi2D/inochi-creator",
      "kind": "media"
    }
  },
  {
    "id": "github:squiggythings/wavetracker",
    "name": "WaveTracker",
    "title": "WaveTracker",
    "description": "Draw soundwaves and make chiptunes on Windows.",
    "category": "Make Music & Audio",
    "categoryIds": [
      "music"
    ],
    "art": "audio",
    "repo": "squiggythings/WaveTracker",
    "source": "https://github.com/squiggythings/WaveTracker",
    "homepage": "https://wavetracker.org/",
    "origin": "github",
    "keywords": [
      "wavetracker",
      "music",
      "production"
    ],
    "possibilities": [
      "Visit WaveTracker at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Make Music & Audio."
    ],
    "requirements": "Draw soundwaves and make chiptunes on Windows. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true,
    "thumbnail": {
      "url": "https://wavetracker.org/drawing_wave.gif",
      "creditUrl": "https://wavetracker.org/",
      "creditLabel": "Screenshot · wavetracker.org",
      "kind": "screenshot",
      "animated": true
    }
  },
  {
    "id": "github:schollz/collidertracker",
    "name": "Collidertracker",
    "title": "Collidertracker",
    "description": "Sequence audio in a terminal using SuperCollider.",
    "category": "Make Music & Audio",
    "categoryIds": [
      "music",
      "experimental"
    ],
    "art": "audio",
    "repo": "schollz/collidertracker",
    "source": "https://github.com/schollz/collidertracker",
    "origin": "github",
    "keywords": [
      "collidertracker",
      "music",
      "production",
      "experimental"
    ],
    "possibilities": [
      "Visit Collidertracker at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Make Music & Audio, Weird & Experimental."
    ],
    "requirements": "Sequence audio in a terminal using SuperCollider. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true,
    "thumbnail": {
      "url": "https://github.com/user-attachments/assets/7d4c36c0-bd28-4611-a41b-ddf864af045c",
      "creditUrl": "https://github.com/schollz/collidertracker/blob/8c7e03d49c6381156fd02eb7e0b4bdda62fdb2b2/README.md",
      "creditLabel": "Project media · schollz/collidertracker",
      "kind": "media"
    }
  },
  {
    "id": "github:juzzlin/noteahead",
    "name": "Noteahead",
    "title": "Noteahead",
    "description": "Sequence MIDI gear on Linux.",
    "category": "Make Music & Audio",
    "categoryIds": [
      "music"
    ],
    "art": "audio",
    "repo": "juzzlin/Noteahead",
    "source": "https://github.com/juzzlin/Noteahead",
    "origin": "github",
    "keywords": [
      "noteahead",
      "music",
      "production"
    ],
    "possibilities": [
      "Visit Noteahead at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Make Music & Audio."
    ],
    "requirements": "Sequence MIDI gear on Linux. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "GPL-3.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/juzzlin/Noteahead/f3bf0a2add41fcbdcbea9467d1f537697476da4f/screenshots/7.0.0/Noteahead.png",
      "creditUrl": "https://github.com/juzzlin/Noteahead/blob/f3bf0a2add41fcbdcbea9467d1f537697476da4f/README.md",
      "creditLabel": "Screenshot · juzzlin/Noteahead",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:hiroi-sora/umi-ocr",
    "name": "Umi-OCR",
    "title": "Umi-OCR",
    "description": "Copy text from images offline.",
    "category": "Accessibility & Utilities",
    "categoryIds": [
      "accessibility"
    ],
    "art": "notes",
    "repo": "hiroi-sora/Umi-OCR",
    "source": "https://github.com/hiroi-sora/Umi-OCR",
    "origin": "github",
    "keywords": [
      "umi",
      "ocr",
      "accessibility",
      "utilities"
    ],
    "possibilities": [
      "Visit Umi-OCR at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Accessibility & Utilities."
    ],
    "requirements": "Copy text from images offline. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true
  },
  {
    "id": "github:ocrmypdf/ocrmypdf",
    "name": "OCRmyPDF",
    "title": "OCRmyPDF",
    "description": "Make scanned PDFs searchable using the command line.",
    "category": "Accessibility & Utilities",
    "categoryIds": [
      "accessibility"
    ],
    "art": "notes",
    "repo": "ocrmypdf/OCRmyPDF",
    "source": "https://github.com/ocrmypdf/OCRmyPDF",
    "homepage": "https://ocrmypdf.readthedocs.io/",
    "origin": "github",
    "keywords": [
      "ocrmypdf",
      "accessibility",
      "utilities"
    ],
    "possibilities": [
      "Visit OCRmyPDF at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Accessibility & Utilities."
    ],
    "requirements": "Make scanned PDFs searchable using the command line. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MPL-2.0",
    "vetted": true
  },
  {
    "id": "github:open-subs/opensubs",
    "name": "OpenSubs",
    "title": "OpenSubs",
    "description": "Caption videos. AGPL-3.0-or-later with named component exceptions.",
    "category": "Accessibility & Utilities",
    "categoryIds": [
      "accessibility",
      "video"
    ],
    "art": "notes",
    "repo": "open-subs/opensubs",
    "source": "https://github.com/open-subs/opensubs",
    "origin": "github",
    "keywords": [
      "opensubs",
      "accessibility",
      "utilities",
      "video"
    ],
    "possibilities": [
      "Visit OpenSubs at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Accessibility & Utilities, Video, Film & Animation."
    ],
    "requirements": "Caption videos. AGPL-3.0-or-later with named component exceptions. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": null,
    "vetted": true
  },
  {
    "id": "curated:orca",
    "name": "Orca",
    "title": "Orca",
    "description": "Use the desktop with keyboard navigation, speech and braille.",
    "category": "Accessibility & Utilities",
    "categoryIds": [
      "accessibility"
    ],
    "art": "notes",
    "repo": "GNOME",
    "source": "https://gitlab.gnome.org/GNOME/orca",
    "homepage": "https://orca.gnome.org/",
    "keywords": [
      "orca",
      "accessibility",
      "utilities"
    ],
    "possibilities": [
      "Visit Orca at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Accessibility & Utilities."
    ],
    "requirements": "Use the desktop with keyboard navigation, speech and braille. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "LGPL-2.1",
    "vetted": true
  },
  {
    "id": "curated:opendyslexic",
    "name": "OpenDyslexic",
    "title": "OpenDyslexic",
    "description": "Openly licensed typeface design with weighted bottoms. Cross-listed under Free Assets.",
    "category": "Accessibility & Utilities",
    "categoryIds": [
      "accessibility",
      "assets"
    ],
    "art": "notes",
    "repo": "opendyslexic.org",
    "source": "https://opendyslexic.org/",
    "keywords": [
      "opendyslexic",
      "accessibility",
      "utilities",
      "assets"
    ],
    "possibilities": [
      "Visit OpenDyslexic at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Accessibility & Utilities, Free Assets."
    ],
    "requirements": "Openly licensed typeface design with weighted bottoms. Cross-listed under Free Assets. Verify individual asset license terms on the official site before reuse.",
    "license": null,
    "vetted": true,
    "kind": "assets",
    "thumbnail": {
      "url": "https://opendyslexic.org/assets/img/banfff.jpg",
      "creditUrl": "https://opendyslexic.org/",
      "creditLabel": "Project header · opendyslexic.org (OpenDyslexic)",
      "kind": "header"
    }
  },
  {
    "id": "github:shpigford/studio",
    "name": "Studio",
    "title": "Studio",
    "description": "Browser-based generative art.",
    "category": "Weird & Experimental",
    "categoryIds": [
      "experimental",
      "art"
    ],
    "art": "world",
    "repo": "Shpigford/studio",
    "source": "https://github.com/Shpigford/studio",
    "homepage": "https://studio.neato.fun/",
    "origin": "github",
    "keywords": [
      "studio",
      "odd",
      "sorts",
      "experimental",
      "art"
    ],
    "possibilities": [
      "Visit Studio at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Weird & Experimental, Make Art & Design."
    ],
    "requirements": "Browser-based generative art. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/Shpigford/studio/24d22c4ed0394b44b3ccc7612cc9bb70c8faf635/public/ui.jpg",
      "creditUrl": "https://github.com/Shpigford/studio/blob/24d22c4ed0394b44b3ccc7612cc9bb70c8faf635/README.md",
      "creditLabel": "Screenshot · Shpigford/studio",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:openpetshq/openpets",
    "name": "OpenPets",
    "title": "OpenPets",
    "description": "Animated desktop companions. MIT code; gallery rights unchecked.",
    "category": "Weird & Experimental",
    "categoryIds": [
      "experimental"
    ],
    "art": "world",
    "repo": "OpenPetsHQ/openpets",
    "source": "https://github.com/OpenPetsHQ/openpets",
    "origin": "github",
    "keywords": [
      "openpets",
      "odd",
      "sorts",
      "experimental"
    ],
    "possibilities": [
      "Visit OpenPets at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Weird & Experimental."
    ],
    "requirements": "Animated desktop companions. MIT code; gallery rights unchecked. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/OpenPetsHQ/openpets/2f02bb04d872dec6923a47572343305235c63482/assets/openpets.png",
      "creditUrl": "https://github.com/OpenPetsHQ/openpets/blob/2f02bb04d872dec6923a47572343305235c63482/README.md",
      "creditLabel": "Screenshot · OpenPetsHQ/openpets",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:reindernijhoff/turtletoy-package",
    "name": "Turtletoy package",
    "title": "Turtletoy package",
    "description": "Make generative line art. MIT applies to the package.",
    "category": "Weird & Experimental",
    "categoryIds": [
      "experimental",
      "art"
    ],
    "art": "world",
    "repo": "reindernijhoff/turtletoy-package",
    "source": "https://github.com/reindernijhoff/turtletoy-package",
    "homepage": "https://turtletoy.net/",
    "origin": "github",
    "keywords": [
      "turtletoy",
      "package",
      "odd",
      "sorts",
      "experimental",
      "art"
    ],
    "possibilities": [
      "Visit Turtletoy package at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Weird & Experimental, Make Art & Design."
    ],
    "requirements": "Make generative line art. MIT applies to the package. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/reindernijhoff/turtletoy-package/eac8e6dc5cde421ed4dc9aa5babb827523d17a38/docs/screenshot.png",
      "creditUrl": "https://github.com/reindernijhoff/turtletoy-package/blob/eac8e6dc5cde421ed4dc9aa5babb827523d17a38/README.md",
      "creditLabel": "Screenshot · reindernijhoff/turtletoy-package",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:d3cod3/mosaic",
    "name": "Mosaic",
    "title": "Mosaic",
    "description": "Visual programming environment for creative coding; check license.",
    "category": "Weird & Experimental",
    "categoryIds": [
      "experimental",
      "art",
      "music"
    ],
    "art": "world",
    "repo": "d3cod3/Mosaic",
    "source": "https://github.com/d3cod3/Mosaic",
    "homepage": "https://mosaic.d3cod3.org/",
    "origin": "github",
    "keywords": [
      "mosaic",
      "odd",
      "sorts",
      "experimental",
      "art",
      "music"
    ],
    "possibilities": [
      "Visit Mosaic at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Weird & Experimental, Make Art & Design, Make Music & Audio."
    ],
    "requirements": "Visual programming environment for creative coding; check license. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/d3cod3/Mosaic/master/process/img/31_sintax03.jpg",
      "creditUrl": "https://github.com/d3cod3/Mosaic/blob/09f83674781af3f82ac5e54119ac972985f008db/README.md",
      "creditLabel": "Project media · d3cod3/Mosaic",
      "kind": "media"
    }
  },
  {
    "id": "github:brick-a-brack/eagle-animation",
    "name": "Eagle Animation",
    "title": "Eagle Animation",
    "description": "Stop-motion animation studio.",
    "category": "Video, Film & Animation",
    "categoryIds": [
      "video"
    ],
    "art": "media",
    "repo": "brick-a-brack/eagle-animation",
    "source": "https://github.com/brick-a-brack/eagle-animation",
    "homepage": "https://eagle-animation.com/",
    "origin": "github",
    "keywords": [
      "eagle",
      "animation",
      "video",
      "film"
    ],
    "possibilities": [
      "Visit Eagle Animation at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Video, Film & Animation."
    ],
    "requirements": "Stop-motion animation studio. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "GPL-3.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/brick-a-brack/eagle-animation/fa367b9da60412cde5f6413b08dec6c43c678632/docs/banner.jpg",
      "creditUrl": "https://github.com/brick-a-brack/eagle-animation/blob/fa367b9da60412cde5f6413b08dec6c43c678632/README.md",
      "creditLabel": "Project header · brick-a-brack/eagle-animation",
      "kind": "header"
    }
  },
  {
    "id": "github:subtitleedit/subtitleedit",
    "name": "Subtitle Edit",
    "title": "Subtitle Edit",
    "description": "Fix and time subtitles.",
    "category": "Video, Film & Animation",
    "categoryIds": [
      "video",
      "accessibility"
    ],
    "art": "media",
    "repo": "SubtitleEdit/subtitleedit",
    "source": "https://github.com/SubtitleEdit/subtitleedit",
    "homepage": "https://www.nikse.dk/subtitleedit",
    "origin": "github",
    "keywords": [
      "subtitle",
      "edit",
      "video",
      "film",
      "animation",
      "accessibility"
    ],
    "possibilities": [
      "Visit Subtitle Edit at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Video, Film & Animation, Accessibility & Utilities."
    ],
    "requirements": "Fix and time subtitles. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true
  },
  {
    "id": "github:jub0t/concat",
    "name": "Concat",
    "title": "Concat",
    "description": "Edit video locally. Check LICENSING.md.",
    "category": "Video, Film & Animation",
    "categoryIds": [
      "video"
    ],
    "art": "media",
    "repo": "jub0t/Concat",
    "source": "https://github.com/jub0t/Concat",
    "origin": "github",
    "keywords": [
      "concat",
      "video",
      "film",
      "animation"
    ],
    "possibilities": [
      "Visit Concat at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Video, Film & Animation."
    ],
    "requirements": "Edit video locally. Check LICENSING.md. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": null,
    "vetted": true
  },
  {
    "id": "github:frankshan001/cutvoke",
    "name": "CutVoke",
    "title": "CutVoke",
    "description": "Edit a timeline with an AI assistant.",
    "category": "Video, Film & Animation",
    "categoryIds": [
      "video",
      "ai"
    ],
    "art": "media",
    "repo": "frankShan001/CutVoke",
    "source": "https://github.com/frankShan001/CutVoke",
    "origin": "github",
    "keywords": [
      "cutvoke",
      "video",
      "film",
      "animation",
      "ai"
    ],
    "possibilities": [
      "Visit CutVoke at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Video, Film & Animation, AI Tools for Creatives."
    ],
    "requirements": "Edit a timeline with an AI assistant. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/frankShan001/CutVoke/704d12c0ec194cb78f7606baafd7db9fd3e2e1d2/docs/images/readme/en/editor-overview.png",
      "creditUrl": "https://github.com/frankShan001/CutVoke/blob/704d12c0ec194cb78f7606baafd7db9fd3e2e1d2/README.md",
      "creditLabel": "Screenshot · frankShan001/CutVoke",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:karailker/restorax",
    "name": "RestoraX",
    "title": "RestoraX",
    "description": "Restore old video and audio. Needs setup; model terms unchecked.",
    "category": "Video, Film & Animation",
    "categoryIds": [
      "video",
      "ai"
    ],
    "art": "media",
    "repo": "karailker/restorax",
    "source": "https://github.com/karailker/restorax",
    "origin": "github",
    "keywords": [
      "restorax",
      "video",
      "film",
      "animation",
      "ai"
    ],
    "possibilities": [
      "Visit RestoraX at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Video, Film & Animation, AI Tools for Creatives."
    ],
    "requirements": "Restore old video and audio. Needs setup; model terms unchecked. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/karailker/restorax/7ea090e15c7af64c7488178bd5fe0590ca448065/docs/assets/restorations/sr_real_esrgan_before.png",
      "creditUrl": "https://github.com/karailker/restorax/blob/7ea090e15c7af64c7488178bd5fe0590ca448065/README.md",
      "creditLabel": "Project media · karailker/restorax",
      "kind": "media"
    }
  },
  {
    "id": "github:cybertimon/rapidraw",
    "name": "RapidRAW",
    "title": "RapidRAW",
    "description": "Develop RAW photos.",
    "category": "Photography",
    "categoryIds": [
      "photography"
    ],
    "art": "photos",
    "repo": "CyberTimon/RapidRAW",
    "source": "https://github.com/CyberTimon/RapidRAW",
    "origin": "github",
    "keywords": [
      "rapidraw",
      "photography"
    ],
    "possibilities": [
      "Visit RapidRAW at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Photography."
    ],
    "requirements": "Develop RAW photos. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "AGPL-3.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/CyberTimon/RapidRAW/assets/.github/assets/editor_view.jpg",
      "creditUrl": "https://github.com/CyberTimon/RapidRAW/blob/b468d840372be19f01d2ae01f62ed5a11c64dfef/README.md",
      "creditLabel": "Screenshot · CyberTimon/RapidRAW",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:pch/rawmakase",
    "name": "RAWmakase",
    "title": "RAWmakase",
    "description": "Develop RAW photos and import Lightroom catalogs.",
    "category": "Photography",
    "categoryIds": [
      "photography"
    ],
    "art": "photos",
    "repo": "pch/rawmakase",
    "source": "https://github.com/pch/rawmakase",
    "origin": "github",
    "keywords": [
      "rawmakase",
      "photography"
    ],
    "possibilities": [
      "Visit RAWmakase at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Photography."
    ],
    "requirements": "Develop RAW photos and import Lightroom catalogs. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/pch/rawmakase/3f6109cb50c372b32639cf02dee67e7bad3e2de2/docs/images/screenshot-2026-11-27-1441.png",
      "creditUrl": "https://github.com/pch/rawmakase/blob/3f6109cb50c372b32639cf02dee67e7bad3e2de2/README.md",
      "creditLabel": "Screenshot · pch/rawmakase",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:krupkat/xpano",
    "name": "Xpano",
    "title": "Xpano",
    "description": "Stitch panoramas.",
    "category": "Photography",
    "categoryIds": [
      "photography"
    ],
    "art": "photos",
    "repo": "krupkat/xpano",
    "source": "https://github.com/krupkat/xpano",
    "homepage": "https://krupkat.github.io/xpano/",
    "origin": "github",
    "keywords": [
      "xpano",
      "photography"
    ],
    "possibilities": [
      "Visit Xpano at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Photography."
    ],
    "requirements": "Stitch panoramas. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "GPL-3.0",
    "vetted": true
  },
  {
    "id": "github:upscayl/upscayl",
    "name": "Upscayl",
    "title": "Upscayl",
    "description": "Enlarge low-resolution photos. Vulkan GPU required; model terms unchecked.",
    "category": "Photography",
    "categoryIds": [
      "photography",
      "art",
      "ai"
    ],
    "art": "photos",
    "repo": "upscayl/upscayl",
    "source": "https://github.com/upscayl/upscayl",
    "homepage": "https://upscayl.org/",
    "origin": "github",
    "keywords": [
      "upscayl",
      "photography",
      "art",
      "ai"
    ],
    "possibilities": [
      "Visit Upscayl at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Photography, Make Art & Design, AI Tools for Creatives."
    ],
    "requirements": "Enlarge low-resolution photos. Vulkan GPU required; model terms unchecked. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "AGPL-3.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://upscayl.org/home/desktop.png",
      "creditUrl": "https://upscayl.org/",
      "creditLabel": "Screenshot · upscayl.org",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:virgilvox/zine-maker",
    "name": "Zeenster",
    "title": "Zeenster",
    "description": "Create printable zines in a browser.",
    "category": "Writing, Publishing & Knowledge",
    "categoryIds": [
      "writing"
    ],
    "art": "notes",
    "repo": "virgilvox/zine-maker",
    "source": "https://github.com/virgilvox/zine-maker",
    "homepage": "https://zeenster.com/",
    "origin": "github",
    "keywords": [
      "zeenster",
      "writing",
      "publishing",
      "knowledge"
    ],
    "possibilities": [
      "Visit Zeenster at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Writing, Publishing & Knowledge."
    ],
    "requirements": "Create printable zines in a browser. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/virgilvox/zine-maker/27fb9c3e1366d223eb6247feca1c0ebfd5fed9b7/docs/screenshots/template-selector.png",
      "creditUrl": "https://github.com/virgilvox/zine-maker/blob/27fb9c3e1366d223eb6247feca1c0ebfd5fed9b7/README.md",
      "creditLabel": "Screenshot · virgilvox/zine-maker",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:vkbo/novelwriter",
    "name": "novelWriter",
    "title": "novelWriter",
    "description": "Write a novel scene by scene.",
    "category": "Writing, Publishing & Knowledge",
    "categoryIds": [
      "writing"
    ],
    "art": "notes",
    "repo": "vkbo/novelWriter",
    "source": "https://github.com/vkbo/novelWriter",
    "homepage": "https://novelwriter.io/",
    "origin": "github",
    "keywords": [
      "novelwriter",
      "writing",
      "publishing",
      "knowledge"
    ],
    "possibilities": [
      "Visit novelWriter at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Writing, Publishing & Knowledge."
    ],
    "requirements": "Write a novel scene by scene. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "GPL-3.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/saga-soft/novelWriter/main/setup/screenshot.png",
      "creditUrl": "https://github.com/vkbo/novelWriter/blob/c9b05bec171a27ceae175360af88b52125cfb4df/README.md",
      "creditLabel": "Screenshot · vkbo/novelWriter",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:jabref/jabref",
    "name": "JabRef",
    "title": "JabRef",
    "description": "Organize and cite research.",
    "category": "Writing, Publishing & Knowledge",
    "categoryIds": [
      "writing",
      "learn"
    ],
    "art": "notes",
    "repo": "JabRef/jabref",
    "source": "https://github.com/JabRef/jabref",
    "homepage": "https://www.jabref.org/",
    "origin": "github",
    "keywords": [
      "jabref",
      "writing",
      "publishing",
      "knowledge",
      "learn"
    ],
    "possibilities": [
      "Visit JabRef at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Writing, Publishing & Knowledge, Learn & Teach."
    ],
    "requirements": "Organize and cite research. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true,
    "thumbnail": {
      "url": "https://www.jabref.org/assets/jabref-mainscreen.png",
      "creditUrl": "https://www.jabref.org/",
      "creditLabel": "Screenshot · jabref.org",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:kareadita/kavita",
    "name": "Kavita",
    "title": "Kavita",
    "description": "Host an ebook and comics library.",
    "category": "Writing, Publishing & Knowledge",
    "categoryIds": [
      "writing",
      "privacy"
    ],
    "art": "notes",
    "repo": "Kareadita/Kavita",
    "source": "https://github.com/Kareadita/Kavita",
    "homepage": "https://www.kavitareader.com/",
    "origin": "github",
    "keywords": [
      "kavita",
      "writing",
      "publishing",
      "knowledge",
      "privacy"
    ],
    "possibilities": [
      "Visit Kavita at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Writing, Publishing & Knowledge, Your Stuff, Your Way."
    ],
    "requirements": "Host an ebook and comics library. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "GPL-3.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://github.com/user-attachments/assets/f016b34f-3c4c-4f07-8e72-12cd6f4e71ea",
      "creditUrl": "https://github.com/Kareadita/Kavita/blob/7fcf1085a5355a8c592d17adcfbb28b69276ae40/README.md",
      "creditLabel": "Project media · Kareadita/Kavita",
      "kind": "media"
    }
  },
  {
    "id": "github:yarnspinnertool/yarnspinner",
    "name": "Yarn Spinner",
    "title": "Yarn Spinner",
    "description": "Write branching game dialogue. Core/Unity MIT; Godot/Unreal YSPL.",
    "category": "Writing, Publishing & Knowledge",
    "categoryIds": [
      "writing",
      "games"
    ],
    "art": "notes",
    "repo": "YarnSpinnerTool/YarnSpinner",
    "source": "https://github.com/YarnSpinnerTool/YarnSpinner",
    "homepage": "https://www.yarnspinner.dev/",
    "origin": "github",
    "keywords": [
      "yarn",
      "spinner",
      "writing",
      "publishing",
      "knowledge",
      "games"
    ],
    "possibilities": [
      "Visit Yarn Spinner at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Writing, Publishing & Knowledge, Games & Interactive Experiences."
    ],
    "requirements": "Write branching game dialogue. Core/Unity MIT; Godot/Unreal YSPL. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": null,
    "vetted": true,
    "thumbnail": {
      "url": "https://yarnspinner.dev/images/social-default_hu_f38fa5f85bd55b3f.webp",
      "creditUrl": "https://www.yarnspinner.dev/",
      "creditLabel": "Project header · yarnspinner.dev (YarnSpinnerTool/YarnSpinner)",
      "kind": "header"
    }
  },
  {
    "id": "github:deepnight/ldtk",
    "name": "LDtk",
    "title": "LDtk",
    "description": "Build 2D game levels.",
    "category": "Games & Interactive Experiences",
    "categoryIds": [
      "games"
    ],
    "art": "game",
    "repo": "deepnight/ldtk",
    "source": "https://github.com/deepnight/ldtk",
    "homepage": "https://ldtk.io/",
    "origin": "github",
    "keywords": [
      "ldtk",
      "games",
      "interactive",
      "experiences"
    ],
    "possibilities": [
      "Visit LDtk at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Games & Interactive Experiences."
    ],
    "requirements": "Build 2D game levels. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/deepnight/ldtk/master/app/assets/appIcon.png",
      "creditUrl": "https://github.com/deepnight/ldtk/blob/2b7b5512f2f88fa281cb6492debbb26ead7838d4/README.md",
      "creditLabel": "Project media · deepnight/ldtk",
      "kind": "media"
    }
  },
  {
    "id": "github:openwebgal/webgal",
    "name": "WebGAL",
    "title": "WebGAL",
    "description": "Create visual novels.",
    "category": "Games & Interactive Experiences",
    "categoryIds": [
      "games",
      "writing"
    ],
    "art": "game",
    "repo": "OpenWebGAL/WebGAL",
    "source": "https://github.com/OpenWebGAL/WebGAL",
    "homepage": "https://openwebgal.com/",
    "origin": "github",
    "keywords": [
      "webgal",
      "games",
      "interactive",
      "experiences",
      "writing"
    ],
    "possibilities": [
      "Visit WebGAL at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Games & Interactive Experiences, Writing, Publishing & Knowledge."
    ],
    "requirements": "Create visual novels. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MPL-2.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://openwebgal.com/images/opengraph-image.png",
      "creditUrl": "https://www.openwebgal.com/",
      "creditLabel": "Project header · openwebgal.com (OpenWebGAL/WebGAL)",
      "kind": "header"
    }
  },
  {
    "id": "github:mapeditor/tiled",
    "name": "Tiled",
    "title": "Tiled",
    "description": "Design isometric and hex maps. License by component.",
    "category": "Games & Interactive Experiences",
    "categoryIds": [
      "games"
    ],
    "art": "game",
    "repo": "mapeditor/tiled",
    "source": "https://github.com/mapeditor/tiled",
    "homepage": "https://www.mapeditor.org/",
    "origin": "github",
    "keywords": [
      "tiled",
      "games",
      "interactive",
      "experiences"
    ],
    "possibilities": [
      "Visit Tiled at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Games & Interactive Experiences."
    ],
    "requirements": "Design isometric and hex maps. License by component. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": null,
    "vetted": true,
    "thumbnail": {
      "url": "https://www.mapeditor.org/img/screenshot-front.png",
      "creditUrl": "https://www.mapeditor.org/",
      "creditLabel": "Screenshot · mapeditor.org",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:luanti-org/luanti",
    "name": "Luanti",
    "title": "Luanti",
    "description": "Play and mod voxel games. ContentDB games and mods have individual terms.",
    "category": "Games & Interactive Experiences",
    "categoryIds": [
      "games"
    ],
    "art": "game",
    "repo": "luanti-org/luanti",
    "source": "https://github.com/luanti-org/luanti",
    "homepage": "https://www.luanti.org/",
    "origin": "github",
    "keywords": [
      "luanti",
      "games",
      "interactive",
      "experiences"
    ],
    "possibilities": [
      "Visit Luanti at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Games & Interactive Experiences."
    ],
    "requirements": "Play and mod voxel games. ContentDB games and mods have individual terms. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": null,
    "vetted": true
  },
  {
    "id": "github:voidmatrixheathcliff/voidnovelengine",
    "name": "VoidNovelEngine",
    "title": "VoidNovelEngine",
    "description": "Build branching stories with a node graph. Sample assets unchecked.",
    "category": "Games & Interactive Experiences",
    "categoryIds": [
      "games",
      "writing"
    ],
    "art": "game",
    "repo": "VoidmatrixHeathcliff/VoidNovelEngine",
    "source": "https://github.com/VoidmatrixHeathcliff/VoidNovelEngine",
    "origin": "github",
    "keywords": [
      "voidnovelengine",
      "games",
      "interactive",
      "experiences",
      "writing"
    ],
    "possibilities": [
      "Visit VoidNovelEngine at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Games & Interactive Experiences, Writing, Publishing & Knowledge."
    ],
    "requirements": "Build branching stories with a node graph. Sample assets unchecked. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/VoidmatrixHeathcliff/VoidNovelEngine/ac52d62e713fabbeaa9742ce1cb86c82687674cb/doc/img/snapshots/snapshot_1.png",
      "creditUrl": "https://github.com/VoidmatrixHeathcliff/VoidNovelEngine/blob/ac52d62e713fabbeaa9742ce1cb86c82687674cb/README.md",
      "creditLabel": "Project media · VoidmatrixHeathcliff/VoidNovelEngine",
      "kind": "media"
    }
  },
  {
    "id": "github:vycdev/kromacut",
    "name": "Kromacut",
    "title": "Kromacut",
    "description": "Turn pictures into multicolor 3D prints.",
    "category": "Make Physical Things",
    "categoryIds": [
      "physical",
      "art"
    ],
    "art": "lights",
    "repo": "vycdev/Kromacut",
    "source": "https://github.com/vycdev/Kromacut",
    "homepage": "https://kromacut.com/",
    "origin": "github",
    "keywords": [
      "kromacut",
      "make",
      "physical",
      "things",
      "art"
    ],
    "possibilities": [
      "Visit Kromacut at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Make Physical Things, Make Art & Design."
    ],
    "requirements": "Turn pictures into multicolor 3D prints. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "AGPL-3.0",
    "vetted": true
  },
  {
    "id": "github:inkstitch/inkstitch",
    "name": "Ink/Stitch",
    "title": "Ink/Stitch",
    "description": "Turn vector art into machine embroidery.",
    "category": "Make Physical Things",
    "categoryIds": [
      "physical",
      "art"
    ],
    "art": "lights",
    "repo": "inkstitch/inkstitch",
    "source": "https://github.com/inkstitch/inkstitch",
    "homepage": "https://inkstitch.org/",
    "origin": "github",
    "keywords": [
      "ink",
      "stitch",
      "make",
      "physical",
      "things",
      "art"
    ],
    "possibilities": [
      "Visit Ink/Stitch at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Make Physical Things, Make Art & Design."
    ],
    "requirements": "Turn vector art into machine embroidery. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "GPL-3.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://inkstitch.org/assets/images/thread_banner_dark.jpg",
      "creditUrl": "https://inkstitch.org/",
      "creditLabel": "Project header · inkstitch.org (inkstitch/inkstitch)",
      "kind": "header"
    }
  },
  {
    "id": "github:dcelfving/led_art_panel",
    "name": "LED Art Panel",
    "title": "LED Art Panel",
    "description": "Build an LED display. Author declares CC0; hardware required.",
    "category": "Make Physical Things",
    "categoryIds": [
      "physical",
      "home"
    ],
    "art": "lights",
    "repo": "DCElfving/LED_Art_Panel",
    "source": "https://github.com/DCElfving/LED_Art_Panel",
    "origin": "github",
    "keywords": [
      "led",
      "art",
      "panel",
      "make",
      "physical",
      "things",
      "home"
    ],
    "possibilities": [
      "Visit LED Art Panel at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Make Physical Things, Smart Home & Gadgets."
    ],
    "requirements": "Build an LED display. Author declares CC0; hardware required. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "CC0-1.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/DCElfving/LED_Art_Panel/d46ab706fb1fed792e9ef0d52f62b8b62a1887bb/docs/images/demo-poster.jpg",
      "creditUrl": "https://github.com/DCElfving/LED_Art_Panel/blob/d46ab706fb1fed792e9ef0d52f62b8b62a1887bb/README.md",
      "creditLabel": "Screenshot · DCElfving/LED_Art_Panel",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:tscircuit/tscircuit",
    "name": "tscircuit",
    "title": "tscircuit",
    "description": "Design electronic circuits with code.",
    "category": "Make Physical Things",
    "categoryIds": [
      "physical"
    ],
    "art": "lights",
    "repo": "tscircuit/tscircuit",
    "source": "https://github.com/tscircuit/tscircuit",
    "homepage": "https://tscircuit.com/",
    "origin": "github",
    "keywords": [
      "tscircuit",
      "make",
      "physical",
      "things"
    ],
    "possibilities": [
      "Visit tscircuit at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Make Physical Things."
    ],
    "requirements": "Design electronic circuits with code. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/tscircuit/tscircuit/4cfdf735bfe1d2a73da618da913029c7fc5e9939/docs/showcase/rp2040-motor-controller-pcb.png",
      "creditUrl": "https://github.com/tscircuit/tscircuit/blob/4cfdf735bfe1d2a73da618da913029c7fc5e9939/README.md",
      "creditLabel": "Screenshot · tscircuit/tscircuit",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:sjls27/openburn",
    "name": "OpenBurn",
    "title": "OpenBurn",
    "description": "Design for a GRBL-compatible laser cutter.",
    "category": "Make Physical Things",
    "categoryIds": [
      "physical"
    ],
    "art": "lights",
    "repo": "SJLS27/openburn",
    "source": "https://github.com/SJLS27/openburn",
    "origin": "github",
    "keywords": [
      "openburn",
      "make",
      "physical",
      "things"
    ],
    "possibilities": [
      "Visit OpenBurn at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Make Physical Things."
    ],
    "requirements": "Design for a GRBL-compatible laser cutter. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/SJLS27/openburn/d630b82a6719f8c05917b86936b52132c0090762/docs/screenshots/nodes-snapping.png",
      "creditUrl": "https://github.com/SJLS27/openburn/blob/d630b82a6719f8c05917b86936b52132c0090762/README.md",
      "creditLabel": "Screenshot · SJLS27/openburn",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:esphome/esphome",
    "name": "ESPHome",
    "title": "ESPHome",
    "description": "Build smart sensors and lights. C++ GPLv3 and Python MIT.",
    "category": "Smart Home & Gadgets",
    "categoryIds": [
      "home",
      "physical"
    ],
    "art": "home",
    "repo": "esphome/esphome",
    "source": "https://github.com/esphome/esphome",
    "homepage": "https://esphome.io/",
    "origin": "github",
    "keywords": [
      "esphome",
      "smart",
      "home",
      "gadgets",
      "physical"
    ],
    "possibilities": [
      "Visit ESPHome at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Smart Home & Gadgets, Make Physical Things."
    ],
    "requirements": "Build smart sensors and lights. C++ GPLv3 and Python MIT. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": null,
    "vetted": true,
    "thumbnail": {
      "url": "https://esphome.io/images/og.webp",
      "creditUrl": "https://esphome.io/",
      "creditLabel": "Project header · esphome.io (esphome/esphome)",
      "kind": "header"
    }
  },
  {
    "id": "github:meshtastic/firmware",
    "name": "Meshtastic",
    "title": "Meshtastic",
    "description": "Send messages off-grid with LoRa hardware.",
    "category": "Smart Home & Gadgets",
    "categoryIds": [
      "home",
      "community"
    ],
    "art": "home",
    "repo": "meshtastic/firmware",
    "source": "https://github.com/meshtastic/firmware",
    "homepage": "https://meshtastic.org/",
    "origin": "github",
    "keywords": [
      "meshtastic",
      "smart",
      "home",
      "gadgets",
      "community"
    ],
    "possibilities": [
      "Visit Meshtastic at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Smart Home & Gadgets, Communities & Communication."
    ],
    "requirements": "Send messages off-grid with LoRa hardware. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "GPL-3.0",
    "vetted": true
  },
  {
    "id": "github:jibrilsharafi/energyme-home",
    "name": "EnergyMe-Home",
    "title": "EnergyMe-Home",
    "description": "Monitor home energy. GPL-3.0 and CERN-OHL-S-2.0 are component-specific.",
    "category": "Smart Home & Gadgets",
    "categoryIds": [
      "home",
      "physical"
    ],
    "art": "home",
    "repo": "jibrilsharafi/EnergyMe-Home",
    "source": "https://github.com/jibrilsharafi/EnergyMe-Home",
    "homepage": "https://demo-energyme-home.energyme.net/",
    "origin": "github",
    "keywords": [
      "energyme",
      "home",
      "smart",
      "gadgets",
      "physical"
    ],
    "possibilities": [
      "Visit EnergyMe-Home at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Smart Home & Gadgets, Make Physical Things."
    ],
    "requirements": "Monitor home energy. GPL-3.0 and CERN-OHL-S-2.0 are component-specific. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": null,
    "vetted": true
  },
  {
    "id": "github:openenergymonitor/emonpi2",
    "name": "OpenEnergyMonitor",
    "title": "OpenEnergyMonitor",
    "description": "Raspberry Pi home energy monitor.",
    "category": "Smart Home & Gadgets",
    "categoryIds": [
      "home",
      "physical"
    ],
    "art": "home",
    "repo": "openenergymonitor/emonpi2",
    "source": "https://github.com/openenergymonitor/emonpi2",
    "homepage": "https://openenergymonitor.org/",
    "origin": "github",
    "keywords": [
      "openenergymonitor",
      "smart",
      "home",
      "gadgets",
      "physical"
    ],
    "possibilities": [
      "Visit OpenEnergyMonitor at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Smart Home & Gadgets, Make Physical Things."
    ],
    "requirements": "Raspberry Pi home energy monitor. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "GPL-3.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/openenergymonitor/emonpi2/cd3fd55c51e7b5f0bf3f0e6c802f00b7c4f960e6/docs/img/emonPi2_board.png",
      "creditUrl": "https://github.com/openenergymonitor/emonpi2/blob/cd3fd55c51e7b5f0bf3f0e6c802f00b7c4f960e6/README.md",
      "creditLabel": "Project media · openenergymonitor/emonpi2",
      "kind": "media"
    }
  },
  {
    "id": "github:paperless-ngx/paperless-ngx",
    "name": "Paperless-ngx",
    "title": "Paperless-ngx",
    "description": "Turn scans and paperwork into a searchable archive. Needs a server.",
    "category": "Your Stuff, Your Way",
    "categoryIds": [
      "privacy",
      "accessibility"
    ],
    "art": "home",
    "repo": "paperless-ngx/paperless-ngx",
    "source": "https://github.com/paperless-ngx/paperless-ngx",
    "homepage": "https://docs.paperless-ngx.com/",
    "origin": "github",
    "keywords": [
      "paperless",
      "ngx",
      "your",
      "stuff",
      "way",
      "privacy",
      "accessibility"
    ],
    "possibilities": [
      "Visit Paperless-ngx at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Your Stuff, Your Way, Accessibility & Utilities."
    ],
    "requirements": "Turn scans and paperwork into a searchable archive. Needs a server. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "GPL-3.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/paperless-ngx/paperless-ngx/main/docs/assets/screenshots/documents-smallcards.png",
      "creditUrl": "https://github.com/paperless-ngx/paperless-ngx/blob/1655a844e3c42c7bf4502a955e52959ce30040a3/README.md",
      "creditLabel": "Screenshot · paperless-ngx/paperless-ngx",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:navidrome/navidrome",
    "name": "Navidrome",
    "title": "Navidrome",
    "description": "Stream your own music library. Needs a server.",
    "category": "Your Stuff, Your Way",
    "categoryIds": [
      "privacy",
      "music"
    ],
    "art": "home",
    "repo": "navidrome/navidrome",
    "source": "https://github.com/navidrome/navidrome",
    "homepage": "https://www.navidrome.org/",
    "origin": "github",
    "keywords": [
      "navidrome",
      "your",
      "stuff",
      "way",
      "privacy",
      "music"
    ],
    "possibilities": [
      "Visit Navidrome at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Your Stuff, Your Way, Make Music & Audio."
    ],
    "requirements": "Stream your own music library. Needs a server. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "GPL-3.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/navidrome/navidrome/master/.github/screenshots/ss-desktop-player.png",
      "creditUrl": "https://github.com/navidrome/navidrome/blob/42c7046e9f77b5ef089a0dddba24c9f05d4db4e6/README.md",
      "creditLabel": "Screenshot · navidrome/navidrome",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:rclone/rclone",
    "name": "rclone",
    "title": "rclone",
    "description": "Move and sync files between cloud services and local storage.",
    "category": "Your Stuff, Your Way",
    "categoryIds": [
      "privacy",
      "accessibility"
    ],
    "art": "home",
    "repo": "rclone/rclone",
    "source": "https://github.com/rclone/rclone",
    "homepage": "https://rclone.org/",
    "origin": "github",
    "keywords": [
      "rclone",
      "your",
      "stuff",
      "way",
      "privacy",
      "accessibility"
    ],
    "possibilities": [
      "Visit rclone at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Your Stuff, Your Way, Accessibility & Utilities."
    ],
    "requirements": "Move and sync files between cloud services and local storage. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true,
    "thumbnail": {
      "url": "https://rclone.org/img/rclone-1200x630.png",
      "creditUrl": "https://rclone.org/",
      "creditLabel": "Project header · rclone.org (rclone/rclone)",
      "kind": "header"
    }
  },
  {
    "id": "github:dani-garcia/vaultwarden",
    "name": "Vaultwarden",
    "title": "Vaultwarden",
    "description": "Self-host an unofficial Bitwarden-compatible password server.",
    "category": "Your Stuff, Your Way",
    "categoryIds": [
      "privacy"
    ],
    "art": "home",
    "repo": "dani-garcia/vaultwarden",
    "source": "https://github.com/dani-garcia/vaultwarden",
    "origin": "github",
    "keywords": [
      "vaultwarden",
      "your",
      "stuff",
      "way",
      "privacy"
    ],
    "possibilities": [
      "Visit Vaultwarden at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Your Stuff, Your Way."
    ],
    "requirements": "Self-host an unofficial Bitwarden-compatible password server. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "AGPL-3.0",
    "vetted": true
  },
  {
    "id": "github:knadh/listmonk",
    "name": "listmonk",
    "title": "listmonk",
    "description": "Run a self-hosted newsletter and mailing list manager. Needs PostgreSQL.",
    "category": "Communities & Communication",
    "categoryIds": [
      "community",
      "business"
    ],
    "art": "notes",
    "repo": "knadh/listmonk",
    "source": "https://github.com/knadh/listmonk",
    "homepage": "https://listmonk.app/",
    "origin": "github",
    "keywords": [
      "listmonk",
      "communities",
      "communication",
      "community",
      "business"
    ],
    "possibilities": [
      "Visit listmonk at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Communities & Communication, Run a Project, Business or Site."
    ],
    "requirements": "Run a self-hosted newsletter and mailing list manager. Needs PostgreSQL. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "AGPL-3.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://github.com/user-attachments/assets/689b5fbb-dd25-4956-a36f-e3226a65f9c4",
      "creditUrl": "https://github.com/knadh/listmonk/blob/f3cd0ee6e4432c0f16db8a88d791ec6c10398abb/README.md",
      "creditLabel": "Screenshot · knadh/listmonk",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:owncast/owncast",
    "name": "Owncast",
    "title": "Owncast",
    "description": "Host a live video stream with chat. Needs a server.",
    "category": "Communities & Communication",
    "categoryIds": [
      "community",
      "video"
    ],
    "art": "notes",
    "repo": "owncast/owncast",
    "source": "https://github.com/owncast/owncast",
    "homepage": "https://owncast.online/",
    "origin": "github",
    "keywords": [
      "owncast",
      "communities",
      "communication",
      "community",
      "video"
    ],
    "possibilities": [
      "Visit Owncast at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Communities & Communication, Video, Film & Animation."
    ],
    "requirements": "Host a live video stream with chat. Needs a server. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true,
    "thumbnail": {
      "url": "https://owncast.online/images/owncast-splash.png",
      "creditUrl": "https://github.com/owncast/owncast/blob/b8e5c4b019f7fb7d264df0c140a4ea439e93ef50/README.md",
      "creditLabel": "Project media · owncast/owncast",
      "kind": "media"
    }
  },
  {
    "id": "github:chocobozzz/peertube",
    "name": "PeerTube",
    "title": "PeerTube",
    "description": "Host a federated video library and live streams. Needs a server.",
    "category": "Communities & Communication",
    "categoryIds": [
      "community",
      "video"
    ],
    "art": "notes",
    "repo": "Chocobozzz/PeerTube",
    "source": "https://github.com/Chocobozzz/PeerTube",
    "homepage": "https://joinpeertube.org/",
    "origin": "github",
    "keywords": [
      "peertube",
      "communities",
      "communication",
      "community",
      "video"
    ],
    "possibilities": [
      "Visit PeerTube at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Communities & Communication, Video, Film & Animation."
    ],
    "requirements": "Host a federated video library and live streams. Needs a server. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "AGPL-3.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://joinpeertube.org/img/brand.png",
      "creditUrl": "https://github.com/Chocobozzz/PeerTube/blob/604198c043bb3783360c0b6e77b3ffaa6151e2b6/README.md",
      "creditLabel": "Project header · joinpeertube.org",
      "kind": "header"
    }
  },
  {
    "id": "github:zulip/zulip",
    "name": "Zulip",
    "title": "Zulip",
    "description": "Organize group chat by topic. Server setup.",
    "category": "Communities & Communication",
    "categoryIds": [
      "community"
    ],
    "art": "notes",
    "repo": "zulip/zulip",
    "source": "https://github.com/zulip/zulip",
    "homepage": "https://zulip.com/",
    "origin": "github",
    "keywords": [
      "zulip",
      "communities",
      "communication",
      "community"
    ],
    "possibilities": [
      "Visit Zulip at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Communities & Communication."
    ],
    "requirements": "Organize group chat by topic. Server setup. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "Apache-2.0",
    "vetted": true
  },
  {
    "id": "github:flarum/flarum",
    "name": "Flarum",
    "title": "Flarum",
    "description": "Run a discussion forum. Needs a server.",
    "category": "Communities & Communication",
    "categoryIds": [
      "community"
    ],
    "art": "notes",
    "repo": "flarum/flarum",
    "source": "https://github.com/flarum/flarum",
    "homepage": "https://flarum.org/",
    "origin": "github",
    "keywords": [
      "flarum",
      "communities",
      "communication",
      "community"
    ],
    "possibilities": [
      "Visit Flarum at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Communities & Communication."
    ],
    "requirements": "Run a discussion forum. Needs a server. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true,
    "thumbnail": {
      "url": "https://flarum.org/assets/img/home-screenshot-new.png",
      "creditUrl": "https://flarum.org/",
      "creditLabel": "Screenshot · flarum.org",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:h5p/h5p-php-library",
    "name": "H5P",
    "title": "H5P",
    "description": "Build interactive quizzes, videos, and lessons. Software and content terms differ by component.",
    "category": "Learn & Teach",
    "categoryIds": [
      "learn"
    ],
    "art": "notes",
    "repo": "h5p/h5p-php-library",
    "source": "https://github.com/h5p/h5p-php-library",
    "homepage": "https://h5p.org/",
    "origin": "github",
    "keywords": [
      "h5p",
      "learn",
      "teach"
    ],
    "possibilities": [
      "Visit H5P at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Learn & Teach."
    ],
    "requirements": "Build interactive quizzes, videos, and lessons. Software and content terms differ by component. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": null,
    "vetted": true,
    "thumbnail": {
      "url": "https://h5p.org/sites/all/themes/professional_themec/images/canvas.png",
      "creditUrl": "https://h5p.org/",
      "creditLabel": "Screenshot · h5p.org",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:mnemosyne-proj/mnemosyne",
    "name": "Mnemosyne",
    "title": "Mnemosyne",
    "description": "Study with spaced-repetition flashcards. AGPLv3 app and LGPLv3 sync component.",
    "category": "Learn & Teach",
    "categoryIds": [
      "learn"
    ],
    "art": "notes",
    "repo": "mnemosyne-proj/mnemosyne",
    "source": "https://github.com/mnemosyne-proj/mnemosyne",
    "homepage": "https://mnemosyne-proj.org/",
    "origin": "github",
    "keywords": [
      "mnemosyne",
      "learn",
      "teach"
    ],
    "possibilities": [
      "Visit Mnemosyne at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Learn & Teach."
    ],
    "requirements": "Study with spaced-repetition flashcards. AGPLv3 app and LGPLv3 sync component. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": null,
    "vetted": true
  },
  {
    "id": "github:stackblitz/tutorialkit",
    "name": "TutorialKit",
    "title": "TutorialKit",
    "description": "Build lessons with runnable code in the browser. MIT toolkit; WebContainer API terms separate.",
    "category": "Learn & Teach",
    "categoryIds": [
      "learn"
    ],
    "art": "notes",
    "repo": "stackblitz/tutorialkit",
    "source": "https://github.com/stackblitz/tutorialkit",
    "homepage": "https://tutorialkit.dev/",
    "origin": "github",
    "keywords": [
      "tutorialkit",
      "learn",
      "teach"
    ],
    "possibilities": [
      "Visit TutorialKit at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Learn & Teach."
    ],
    "requirements": "Build lessons with runnable code in the browser. MIT toolkit; WebContainer API terms separate. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true
  },
  {
    "id": "github:infamousvague/libre.academy",
    "name": "Libre Academy",
    "title": "Libre Academy",
    "description": "Learn to code through books and guided exercises. Verify content terms separately.",
    "category": "Learn & Teach",
    "categoryIds": [
      "learn"
    ],
    "art": "notes",
    "repo": "InfamousVague/Libre.academy",
    "source": "https://github.com/InfamousVague/Libre.academy",
    "homepage": "https://libre.academy/",
    "origin": "github",
    "keywords": [
      "libre",
      "academy",
      "learn",
      "teach"
    ],
    "possibilities": [
      "Visit Libre Academy at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Learn & Teach."
    ],
    "requirements": "Learn to code through books and guided exercises. Verify content terms separately. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/InfamousVague/Libre.academy/a16171e76bb8fd9df74769b43ab88b60ae629ba4/.github/assets/hero.png",
      "creditUrl": "https://github.com/InfamousVague/Libre.academy/blob/a16171e76bb8fd9df74769b43ab88b60ae629ba4/README.md",
      "creditLabel": "Project header · InfamousVague/Libre.academy",
      "kind": "header"
    }
  },
  {
    "id": "github:thu-maic/openmaic",
    "name": "OpenMAIC",
    "title": "OpenMAIC",
    "description": "Turn materials into an AI classroom. Self-host setup with model configuration.",
    "category": "Learn & Teach",
    "categoryIds": [
      "learn",
      "ai"
    ],
    "art": "notes",
    "repo": "THU-MAIC/OpenMAIC",
    "source": "https://github.com/THU-MAIC/OpenMAIC",
    "origin": "github",
    "keywords": [
      "openmaic",
      "learn",
      "teach",
      "ai"
    ],
    "possibilities": [
      "Visit OpenMAIC at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Learn & Teach, AI Tools for Creatives."
    ],
    "requirements": "Turn materials into an AI classroom. Self-host setup with model configuration. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true
  },
  {
    "id": "github:linuxsunil/courseframe",
    "name": "CourseFrame",
    "title": "CourseFrame",
    "description": "Follow-up lead for course building.",
    "category": "Learn & Teach",
    "categoryIds": [
      "learn"
    ],
    "art": "notes",
    "repo": "linuxsunil/courseframe",
    "source": "https://github.com/linuxsunil/courseframe",
    "origin": "github",
    "keywords": [
      "courseframe",
      "learn",
      "teach"
    ],
    "possibilities": [
      "Visit CourseFrame at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Learn & Teach."
    ],
    "requirements": "Follow-up lead for course building. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/linuxsunil/courseframe/f1bd2bc533d497b1b4098f5db96a780a53d925e4/docs/screenshot.png",
      "creditUrl": "https://github.com/linuxsunil/courseframe/blob/f1bd2bc533d497b1b4098f5db96a780a53d925e4/README.md",
      "creditLabel": "Screenshot · linuxsunil/courseframe",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:steveberardi/starplot",
    "name": "Starplot",
    "title": "Starplot",
    "description": "Make star charts for a time and place. Python setup.",
    "category": "Explore Science, Maps & Data",
    "categoryIds": [
      "science"
    ],
    "art": "world",
    "repo": "steveberardi/starplot",
    "source": "https://github.com/steveberardi/starplot",
    "homepage": "https://starplot.dev/",
    "origin": "github",
    "keywords": [
      "astronomy",
      "space",
      "starplot",
      "explore",
      "science",
      "maps",
      "data"
    ],
    "possibilities": [
      "Visit Starplot at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Explore Science, Maps & Data."
    ],
    "requirements": "Make star charts for a time and place. Python setup. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true,
    "thumbnail": {
      "url": "https://starplot.dev/images/examples/star_chart_basic.png",
      "creditUrl": "https://github.com/steveberardi/starplot/blob/5c1bfeecaa8a0ec24a33b50ecd814120ff45dd31/README.md",
      "creditLabel": "Project media · steveberardi/starplot",
      "kind": "media"
    }
  },
  {
    "id": "github:opengeos/leafmap",
    "name": "leafmap",
    "title": "leafmap",
    "description": "Build interactive maps from your own data in Python/Jupyter.",
    "category": "Explore Science, Maps & Data",
    "categoryIds": [
      "science"
    ],
    "art": "world",
    "repo": "opengeos/leafmap",
    "source": "https://github.com/opengeos/leafmap",
    "homepage": "https://leafmap.org/",
    "origin": "github",
    "keywords": [
      "leafmap",
      "explore",
      "science",
      "maps",
      "data"
    ],
    "possibilities": [
      "Visit leafmap at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Explore Science, Maps & Data."
    ],
    "requirements": "Build interactive maps from your own data in Python/Jupyter. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true
  },
  {
    "id": "github:dstndstn/astrometry.net",
    "name": "Astrometry.net",
    "title": "Astrometry.net",
    "description": "Identify where a night-sky photo points. Check license & index terms by component.",
    "category": "Explore Science, Maps & Data",
    "categoryIds": [
      "science"
    ],
    "art": "world",
    "repo": "dstndstn/astrometry.net",
    "source": "https://github.com/dstndstn/astrometry.net",
    "homepage": "https://astrometry.net/",
    "origin": "github",
    "keywords": [
      "astronomy",
      "space",
      "astrometry",
      "net",
      "explore",
      "science",
      "maps",
      "data"
    ],
    "possibilities": [
      "Visit Astrometry.net at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Explore Science, Maps & Data."
    ],
    "requirements": "Identify where a night-sky photo points. Check license & index terms by component. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": null,
    "vetted": true
  },
  {
    "id": "github:ortk95/planetmapper",
    "name": "PlanetMapper",
    "title": "PlanetMapper",
    "description": "Map telescope images of planets. Python GUI with SPICE data requirements.",
    "category": "Explore Science, Maps & Data",
    "categoryIds": [
      "science"
    ],
    "art": "world",
    "repo": "ortk95/planetmapper",
    "source": "https://github.com/ortk95/planetmapper",
    "homepage": "https://planetmapper.readthedocs.io/",
    "origin": "github",
    "keywords": [
      "astronomy",
      "space",
      "planetmapper",
      "explore",
      "science",
      "maps",
      "data"
    ],
    "possibilities": [
      "Visit PlanetMapper at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Explore Science, Maps & Data."
    ],
    "requirements": "Map telescope images of planets. Python GUI with SPICE data requirements. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/ortk95/planetmapper/47f8c5c7df77a7cb92f3bf87fc045364bc092215/docs/images/gui.png",
      "creditUrl": "https://github.com/ortk95/planetmapper/blob/47f8c5c7df77a7cb92f3bf87fc045364bc092215/README.md",
      "creditLabel": "Screenshot · ortk95/planetmapper",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:marimo-team/marimo",
    "name": "marimo",
    "title": "marimo",
    "description": "Analyze data in an interactive Python notebook and share as an app.",
    "category": "Explore Science, Maps & Data",
    "categoryIds": [
      "science"
    ],
    "art": "world",
    "repo": "marimo-team/marimo",
    "source": "https://github.com/marimo-team/marimo",
    "homepage": "https://marimo.io/",
    "origin": "github",
    "keywords": [
      "marimo",
      "explore",
      "science",
      "maps",
      "data"
    ],
    "possibilities": [
      "Visit marimo at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Explore Science, Maps & Data."
    ],
    "requirements": "Analyze data in an interactive Python notebook and share as an app. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "Apache-2.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/marimo-team/marimo/main/docs/_static/readme-ui.gif",
      "creditUrl": "https://github.com/marimo-team/marimo/blob/906e4c2f4aa22c8630f0081a3e4ca6f56c311b8f/README.md",
      "creditLabel": "Screenshot · marimo-team/marimo",
      "kind": "screenshot",
      "animated": true
    }
  },
  {
    "id": "github:invoke-ai/invokeai",
    "name": "InvokeAI",
    "title": "InvokeAI",
    "description": "Generate and edit images on a canvas. Apache-2.0 app; model terms vary.",
    "category": "AI Tools for Creatives",
    "categoryIds": [
      "ai",
      "art"
    ],
    "art": "design",
    "repo": "invoke-ai/InvokeAI",
    "source": "https://github.com/invoke-ai/InvokeAI",
    "homepage": "https://invoke.ai/",
    "origin": "github",
    "keywords": [
      "invokeai",
      "ai",
      "tools",
      "for",
      "creatives",
      "art"
    ],
    "possibilities": [
      "Visit InvokeAI at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: AI Tools for Creatives, Make Art & Design."
    ],
    "requirements": "Generate and edit images on a canvas. Apache-2.0 app; model terms vary. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "Apache-2.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://invoke.ai/_astro/invoke-webui-canvas.C95hAGI9_Z1aQRGy.webp",
      "creditUrl": "https://invoke.ai/",
      "creditLabel": "Screenshot · invoke.ai",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:hexgrad/kokoro",
    "name": "Kokoro-82M",
    "title": "Kokoro-82M",
    "description": "Turn text into spoken narration. Apache-2.0 model weights.",
    "category": "AI Tools for Creatives",
    "categoryIds": [
      "ai",
      "music"
    ],
    "art": "design",
    "repo": "hexgrad/kokoro",
    "source": "https://github.com/hexgrad/kokoro",
    "homepage": "https://huggingface.co/hexgrad/Kokoro-82M",
    "origin": "github",
    "keywords": [
      "kokoro",
      "82m",
      "ai",
      "tools",
      "for",
      "creatives",
      "music"
    ],
    "possibilities": [
      "Visit Kokoro-82M at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: AI Tools for Creatives, Make Music & Audio."
    ],
    "requirements": "Turn text into spoken narration. Apache-2.0 model weights. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "Apache-2.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://cdn-thumbnails.huggingface.co/social-thumbnails/models/hexgrad/Kokoro-82M.png",
      "creditUrl": "https://huggingface.co/hexgrad/Kokoro-82M",
      "creditLabel": "Project header · huggingface.co (hexgrad/kokoro)",
      "kind": "header"
    }
  },
  {
    "id": "github:systran/faster-whisper",
    "name": "faster-whisper",
    "title": "faster-whisper",
    "description": "Transcribe recordings locally (Python package). MIT package; model terms separate.",
    "category": "AI Tools for Creatives",
    "categoryIds": [
      "ai",
      "music",
      "accessibility"
    ],
    "art": "design",
    "repo": "SYSTRAN/faster-whisper",
    "source": "https://github.com/SYSTRAN/faster-whisper",
    "origin": "github",
    "keywords": [
      "faster",
      "whisper",
      "ai",
      "tools",
      "for",
      "creatives",
      "music",
      "accessibility"
    ],
    "possibilities": [
      "Visit faster-whisper at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: AI Tools for Creatives, Make Music & Audio, Accessibility & Utilities."
    ],
    "requirements": "Transcribe recordings locally (Python package). MIT package; model terms separate. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true
  },
  {
    "id": "github:ollama/ollama",
    "name": "Ollama",
    "title": "Ollama",
    "description": "Run language models on your own computer. MIT software; check each model's terms.",
    "category": "AI Tools for Creatives",
    "categoryIds": [
      "ai"
    ],
    "art": "design",
    "repo": "ollama/ollama",
    "source": "https://github.com/ollama/ollama",
    "homepage": "https://ollama.com/",
    "origin": "github",
    "keywords": [
      "ollama",
      "ai",
      "tools",
      "for",
      "creatives"
    ],
    "possibilities": [
      "Visit Ollama at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: AI Tools for Creatives."
    ],
    "requirements": "Run language models on your own computer. MIT software; check each model's terms. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true,
    "thumbnail": {
      "url": "https://ollama.com/public/og.png",
      "creditUrl": "https://ollama.com/",
      "creditLabel": "Project header · ollama.com (ollama/ollama)",
      "kind": "header"
    }
  },
  {
    "id": "github:lllyasviel/fooocus",
    "name": "Fooocus",
    "title": "Fooocus",
    "description": "Generate images with a simple interface. GPL-3.0 code; limited long-term support reported.",
    "category": "AI Tools for Creatives",
    "categoryIds": [
      "ai",
      "art"
    ],
    "art": "design",
    "repo": "lllyasviel/Fooocus",
    "source": "https://github.com/lllyasviel/Fooocus",
    "origin": "github",
    "keywords": [
      "fooocus",
      "ai",
      "tools",
      "for",
      "creatives",
      "art"
    ],
    "possibilities": [
      "Visit Fooocus at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: AI Tools for Creatives, Make Art & Design."
    ],
    "requirements": "Generate images with a simple interface. GPL-3.0 code; limited long-term support reported. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "GPL-3.0",
    "vetted": true
  },
  {
    "id": "github:kittendevv/invio",
    "name": "Invio",
    "title": "Invio",
    "description": "Create and share invoices. Self-host with Docker; Unlicense.",
    "category": "Run a Project, Business or Site",
    "categoryIds": [
      "business"
    ],
    "art": "notes",
    "repo": "kittendevv/Invio",
    "source": "https://github.com/kittendevv/Invio",
    "homepage": "https://invio.dev/",
    "origin": "github",
    "keywords": [
      "invio",
      "run",
      "project",
      "business",
      "site"
    ],
    "possibilities": [
      "Visit Invio at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Run a Project, Business or Site."
    ],
    "requirements": "Create and share invoices. Self-host with Docker; Unlicense. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "Unlicense",
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/kittendevv/Invio/refs/heads/main/assets/banner-default.png",
      "creditUrl": "https://github.com/kittendevv/Invio/blob/47402cc19019e7ff433d9d375fe87b066759aa56/README.md",
      "creditLabel": "Project header · kittendevv/Invio",
      "kind": "header"
    }
  },
  {
    "id": "github:alextselegidis/easyappointments",
    "name": "Easy!Appointments",
    "title": "Easy!Appointments",
    "description": "Let clients book appointments. Code and content terms documented separately.",
    "category": "Run a Project, Business or Site",
    "categoryIds": [
      "business"
    ],
    "art": "notes",
    "repo": "alextselegidis/easyappointments",
    "source": "https://github.com/alextselegidis/easyappointments",
    "homepage": "https://easyappointments.org/",
    "origin": "github",
    "keywords": [
      "easy",
      "appointments",
      "run",
      "project",
      "business",
      "site"
    ],
    "possibilities": [
      "Visit Easy!Appointments at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Run a Project, Business or Site."
    ],
    "requirements": "Let clients book appointments. Code and content terms documented separately. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": null,
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/alextselegidis/easyappointments/b81e68d732db079dea595b3a94cdb3ad2420c340/screenshot.png",
      "creditUrl": "https://github.com/alextselegidis/easyappointments/blob/b81e68d732db079dea595b3a94cdb3ad2420c340/README.md",
      "creditLabel": "Screenshot · alextselegidis/easyappointments",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:opnform/opnform",
    "name": "OpnForm",
    "title": "OpnForm",
    "description": "Build and embed forms. AGPLv3 core with separate Enterprise terms.",
    "category": "Run a Project, Business or Site",
    "categoryIds": [
      "business"
    ],
    "art": "notes",
    "repo": "OpnForm/OpnForm",
    "source": "https://github.com/OpnForm/OpnForm",
    "homepage": "https://opnform.com/",
    "origin": "github",
    "keywords": [
      "opnform",
      "run",
      "project",
      "business",
      "site"
    ],
    "possibilities": [
      "Visit OpnForm at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Run a Project, Business or Site."
    ],
    "requirements": "Build and embed forms. AGPLv3 core with separate Enterprise terms. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": null,
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/OpnForm/OpnForm/main/client/public/img/social-preview.jpg",
      "creditUrl": "https://github.com/OpnForm/OpnForm/blob/c0d9dde214f4ee7890ffd9ebb4cf5f1c92fbe718/README.md",
      "creditLabel": "Screenshot · OpnForm/OpnForm",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:go-vikunja/vikunja",
    "name": "Vikunja",
    "title": "Vikunja",
    "description": "Organize work with lists, boards, and timelines. Server setup; desktop/images have separate terms.",
    "category": "Run a Project, Business or Site",
    "categoryIds": [
      "business"
    ],
    "art": "notes",
    "repo": "go-vikunja/vikunja",
    "source": "https://github.com/go-vikunja/vikunja",
    "homepage": "https://vikunja.io/",
    "origin": "github",
    "keywords": [
      "vikunja",
      "run",
      "project",
      "business",
      "site"
    ],
    "possibilities": [
      "Visit Vikunja at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Run a Project, Business or Site."
    ],
    "requirements": "Organize work with lists, boards, and timelines. Server setup; desktop/images have separate terms. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": null,
    "vetted": true,
    "thumbnail": {
      "url": "https://vikunja.io/_astro/01-task-overview.C06F5JRi_1iEUW6.png",
      "creditUrl": "https://vikunja.io/",
      "creditLabel": "Screenshot · vikunja.io",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:shopnex-ai/shopnex",
    "name": "Shopnex",
    "title": "Shopnex",
    "description": "Run an online store. Node and PostgreSQL setup.",
    "category": "Run a Project, Business or Site",
    "categoryIds": [
      "business"
    ],
    "art": "notes",
    "repo": "shopnex-ai/shopnex",
    "source": "https://github.com/shopnex-ai/shopnex",
    "homepage": "https://shopnex.ai/",
    "origin": "github",
    "keywords": [
      "shopnex",
      "run",
      "project",
      "business",
      "site"
    ],
    "possibilities": [
      "Visit Shopnex at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Run a Project, Business or Site."
    ],
    "requirements": "Run an online store. Node and PostgreSQL setup. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true,
    "thumbnail": {
      "url": "https://shopnex.ai/og.png",
      "creditUrl": "https://shopnex.ai/",
      "creditLabel": "Project header · shopnex.ai (shopnex-ai/shopnex)",
      "kind": "header"
    }
  },
  {
    "id": "curated:poly-haven",
    "name": "Poly Haven",
    "title": "Poly Haven",
    "description": "Download CC0 textures, HDRIs, and 3D models.",
    "category": "Free Assets",
    "categoryIds": [
      "assets",
      "art"
    ],
    "art": "design",
    "repo": "polyhaven.com",
    "source": "https://polyhaven.com/",
    "keywords": [
      "poly",
      "haven",
      "free",
      "assets",
      "art"
    ],
    "possibilities": [
      "Visit Poly Haven at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Free Assets, Make Art & Design."
    ],
    "requirements": "Download CC0 textures, HDRIs, and 3D models. Verify individual asset license terms on the official site before reuse.",
    "license": null,
    "vetted": true,
    "kind": "assets",
    "thumbnail": {
      "url": "https://cdn.polyhaven.com/site_images/home/window_rend.jpg?width=630&quality=95&v=61684774",
      "creditUrl": "https://polyhaven.com/",
      "creditLabel": "Project header · polyhaven.com (Poly Haven)",
      "kind": "header"
    }
  },
  {
    "id": "curated:ambientcg",
    "name": "ambientCG",
    "title": "ambientCG",
    "description": "Find CC0 seamless materials and lighting environments.",
    "category": "Free Assets",
    "categoryIds": [
      "assets",
      "art"
    ],
    "art": "design",
    "repo": "ambientcg.com",
    "source": "https://ambientcg.com/",
    "keywords": [
      "ambientcg",
      "free",
      "assets",
      "art"
    ],
    "possibilities": [
      "Visit ambientCG at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Free Assets, Make Art & Design."
    ],
    "requirements": "Find CC0 seamless materials and lighting environments. Verify individual asset license terms on the official site before reuse.",
    "license": null,
    "vetted": true,
    "kind": "assets"
  },
  {
    "id": "curated:cgbookcase",
    "name": "cgbookcase",
    "title": "cgbookcase",
    "description": "Find PBR textures and preview how they tile.",
    "category": "Free Assets",
    "categoryIds": [
      "assets",
      "art"
    ],
    "art": "design",
    "repo": "cgbookcase.com",
    "source": "https://www.cgbookcase.com/textures/",
    "keywords": [
      "cgbookcase",
      "free",
      "assets",
      "art"
    ],
    "possibilities": [
      "Visit cgbookcase at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Free Assets, Make Art & Design."
    ],
    "requirements": "Find PBR textures and preview how they tile. Verify individual asset license terms on the official site before reuse.",
    "license": null,
    "vetted": true,
    "kind": "assets"
  },
  {
    "id": "curated:3dtexel",
    "name": "3DTexel Free Library",
    "title": "3DTexel Free Library",
    "description": "Handmade free CC0 materials, models, HDRIs, decals, and light profiles. Check premium/AI terms separately.",
    "category": "Free Assets",
    "categoryIds": [
      "assets",
      "art"
    ],
    "art": "design",
    "repo": "3dtexel.com",
    "source": "https://3dtexel.com/free-library/",
    "keywords": [
      "3dtexel",
      "free",
      "library",
      "assets",
      "art"
    ],
    "possibilities": [
      "Visit 3DTexel Free Library at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Free Assets, Make Art & Design."
    ],
    "requirements": "Handmade free CC0 materials, models, HDRIs, decals, and light profiles. Check premium/AI terms separately. Verify individual asset license terms on the official site before reuse.",
    "license": null,
    "vetted": true,
    "kind": "assets",
    "thumbnail": {
      "url": "https://3dtexel.com/wp-content/uploads/2026/09/og-3dtexel-default.jpg",
      "creditUrl": "https://3dtexel.com/free-library/",
      "creditLabel": "Project header · 3dtexel.com (3DTexel Free Library)",
      "kind": "header"
    }
  },
  {
    "id": "curated:freesound",
    "name": "Freesound",
    "title": "Freesound",
    "description": "Audition and download sound effects and samples. Check each sound's individual license.",
    "category": "Free Assets",
    "categoryIds": [
      "assets",
      "music"
    ],
    "art": "design",
    "repo": "freesound.org",
    "source": "https://freesound.org/",
    "keywords": [
      "freesound",
      "free",
      "assets",
      "music"
    ],
    "possibilities": [
      "Visit Freesound at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Free Assets, Make Music & Audio."
    ],
    "requirements": "Audition and download sound effects and samples. Check each sound's individual license. Verify individual asset license terms on the official site before reuse.",
    "license": null,
    "vetted": true,
    "kind": "assets"
  },
  {
    "id": "github:pixieditor/pixieditor",
    "name": "PixiEditor",
    "title": "PixiEditor",
    "description": "Follow-up lead: universal 2D graphics & pixel art editor.",
    "category": "Make Art & Design",
    "categoryIds": [
      "art"
    ],
    "art": "design",
    "repo": "PixiEditor/PixiEditor",
    "source": "https://github.com/PixiEditor/PixiEditor",
    "homepage": "https://pixieditor.net/",
    "origin": "github",
    "keywords": [
      "pixieditor",
      "pixel",
      "art"
    ],
    "possibilities": [
      "Visit PixiEditor at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Make Art & Design."
    ],
    "requirements": "Follow-up lead: universal 2D graphics & pixel art editor. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "LGPL-3.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/nnakocaj/supreme-train/main/interface.png",
      "creditUrl": "https://github.com/PixiEditor/PixiEditor/blob/14e9caadfa5fb0ee05c4a1d127bbea55372dcbab/README.md",
      "creditLabel": "Screenshot · PixiEditor/PixiEditor",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:makew0rld/didder",
    "name": "didder",
    "title": "didder",
    "description": "Follow-up lead: extensive command-line image dithering tool.",
    "category": "Make Art & Design",
    "categoryIds": [
      "art"
    ],
    "art": "design",
    "repo": "makew0rld/didder",
    "source": "https://github.com/makew0rld/didder",
    "origin": "github",
    "keywords": [
      "didder",
      "pixel",
      "art"
    ],
    "possibilities": [
      "Visit didder at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Make Art & Design."
    ],
    "requirements": "Follow-up lead: extensive command-line image dithering tool. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "GPL-3.0",
    "vetted": true
  },
  {
    "id": "github:synfig/synfig",
    "name": "Synfig Studio",
    "title": "Synfig Studio",
    "description": "Follow-up lead: 2D vector and timeline animation.",
    "category": "Video, Film & Animation",
    "categoryIds": [
      "video",
      "art"
    ],
    "art": "media",
    "repo": "synfig/synfig",
    "source": "https://github.com/synfig/synfig",
    "homepage": "https://www.synfig.org/",
    "origin": "github",
    "keywords": [
      "synfig",
      "studio",
      "2d",
      "animation",
      "video",
      "art"
    ],
    "possibilities": [
      "Visit Synfig Studio at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Video, Film & Animation, Make Art & Design."
    ],
    "requirements": "Follow-up lead: 2D vector and timeline animation. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "GPL-3.0",
    "vetted": true
  },
  {
    "id": "github:surge-synthesizer/surge",
    "name": "Surge XT",
    "title": "Surge XT",
    "description": "Follow-up lead: hybrid open-source synthesizer.",
    "category": "Make Music & Audio",
    "categoryIds": [
      "music"
    ],
    "art": "audio",
    "repo": "surge-synthesizer/surge",
    "source": "https://github.com/surge-synthesizer/surge",
    "homepage": "https://surge-synthesizer.github.io/",
    "origin": "github",
    "keywords": [
      "surge",
      "xt",
      "music",
      "production"
    ],
    "possibilities": [
      "Visit Surge XT at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Make Music & Audio."
    ],
    "requirements": "Follow-up lead: hybrid open-source synthesizer. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "GPL-3.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://surge-synthesizer.github.io/images/og_image.png",
      "creditUrl": "https://surge-synthesizer.github.io/",
      "creditLabel": "Project header · surge-synthesizer.github.io (surge-synthesizer/surge)",
      "kind": "header"
    }
  },
  {
    "id": "github:rhasspy/piper",
    "name": "Piper",
    "title": "Piper",
    "description": "Follow-up lead: fast local neural text-to-speech.",
    "category": "AI Tools for Creatives",
    "categoryIds": [
      "ai",
      "music",
      "accessibility"
    ],
    "art": "design",
    "repo": "rhasspy/piper",
    "source": "https://github.com/rhasspy/piper",
    "origin": "github",
    "keywords": [
      "piper",
      "ai",
      "tools",
      "for",
      "creatives",
      "music",
      "accessibility"
    ],
    "possibilities": [
      "Visit Piper at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: AI Tools for Creatives, Make Music & Audio, Accessibility & Utilities."
    ],
    "requirements": "Follow-up lead: fast local neural text-to-speech. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "MIT",
    "vetted": true
  },
  {
    "id": "curated:krita",
    "name": "Krita",
    "title": "Krita",
    "description": "Broad first pass + 2D animation follow-up: digital painting & 2D animation.",
    "category": "Make Art & Design",
    "categoryIds": [
      "art",
      "video"
    ],
    "art": "design",
    "repo": "graphics",
    "source": "https://invent.kde.org/graphics/krita",
    "homepage": "https://krita.org/",
    "keywords": [
      "krita",
      "make",
      "art",
      "design",
      "video"
    ],
    "possibilities": [
      "Visit Krita at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Make Art & Design, Video, Film & Animation."
    ],
    "requirements": "Broad first pass + 2D animation follow-up: digital painting & 2D animation. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "GPL-3.0",
    "vetted": true
  },
  {
    "id": "curated:gimp",
    "name": "GIMP",
    "title": "GIMP",
    "description": "Broad first pass: GNU Image Manipulation Program.",
    "category": "Make Art & Design",
    "categoryIds": [
      "art",
      "photography"
    ],
    "art": "design",
    "repo": "GNOME",
    "source": "https://gitlab.gnome.org/GNOME/gimp",
    "homepage": "https://www.gimp.org/",
    "keywords": [
      "gimp",
      "make",
      "art",
      "design",
      "photography"
    ],
    "possibilities": [
      "Visit GIMP at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Make Art & Design, Photography."
    ],
    "requirements": "Broad first pass: GNU Image Manipulation Program. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "GPL-3.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://www.gimp.org/images/frontpage/wilber-big.png",
      "creditUrl": "https://www.gimp.org/",
      "creditLabel": "Project header · gimp.org (GIMP)",
      "kind": "header"
    }
  },
  {
    "id": "github:obsproject/obs-studio",
    "name": "OBS Studio",
    "title": "OBS Studio",
    "description": "Record your screen, capture cameras or games, and livestream with custom scenes and audio mixing.",
    "category": "Video, Film & Animation",
    "categoryIds": [
      "video"
    ],
    "art": "media",
    "repo": "obsproject/obs-studio",
    "source": "https://github.com/obsproject/obs-studio",
    "homepage": "https://obsproject.com/",
    "origin": "github",
    "keywords": [
      "obs",
      "studio",
      "video",
      "screen recorder",
      "screen recording",
      "livestream",
      "community livestream",
      "film",
      "animation"
    ],
    "possibilities": [
      "Visit OBS Studio at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Video, Film & Animation."
    ],
    "requirements": "Broad first pass: video recording and live streaming. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "GPL-2.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://obsproject.com/assets/images/features-new/hero_32_1_1.png",
      "creditUrl": "https://obsproject.com/",
      "creditLabel": "Screenshot · obsproject.com",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:comfyanonymous/comfyui",
    "name": "ComfyUI",
    "title": "ComfyUI",
    "description": "Broad first pass: modular visual AI workflow engine.",
    "category": "AI Tools for Creatives",
    "categoryIds": [
      "ai",
      "art"
    ],
    "art": "design",
    "repo": "comfyanonymous/ComfyUI",
    "source": "https://github.com/comfyanonymous/ComfyUI",
    "homepage": "https://www.comfy.org/",
    "origin": "github",
    "keywords": [
      "comfyui",
      "ai",
      "tools",
      "for",
      "creatives",
      "art"
    ],
    "possibilities": [
      "Visit ComfyUI at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: AI Tools for Creatives, Make Art & Design."
    ],
    "requirements": "Broad first pass: modular visual AI workflow engine. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "GPL-3.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://github.com/user-attachments/assets/59232d56-277e-4144-9a77-9fc972925874",
      "creditUrl": "https://github.com/comfyanonymous/ComfyUI/blob/a1ee298cce9c4de5a4f2b19d81b48b2086d2d293/README.md",
      "creditLabel": "Project media · comfyanonymous/ComfyUI",
      "kind": "media"
    }
  },
  {
    "id": "github:corentinth/it-tools",
    "name": "IT-Tools",
    "title": "IT-Tools",
    "description": "Broad first pass: handy offline-capable web utilities.",
    "category": "Accessibility & Utilities",
    "categoryIds": [
      "accessibility"
    ],
    "art": "notes",
    "repo": "CorentinTh/it-tools",
    "source": "https://github.com/CorentinTh/it-tools",
    "homepage": "https://it-tools.tech/",
    "origin": "github",
    "keywords": [
      "tools",
      "accessibility",
      "utilities"
    ],
    "possibilities": [
      "Visit IT-Tools at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Accessibility & Utilities."
    ],
    "requirements": "Broad first pass: handy offline-capable web utilities. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "GPL-3.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://it-tools.tech/banner.png?v=2",
      "creditUrl": "https://it-tools.tech/",
      "creditLabel": "Project header · it-tools.tech (CorentinTh/it-tools)",
      "kind": "header"
    }
  },
  {
    "id": "github:nextcloud/server",
    "name": "Nextcloud",
    "title": "Nextcloud",
    "description": "Broad first pass: self-hosted personal cloud.",
    "category": "Your Stuff, Your Way",
    "categoryIds": [
      "privacy"
    ],
    "art": "home",
    "repo": "nextcloud/server",
    "source": "https://github.com/nextcloud/server",
    "homepage": "https://nextcloud.com/",
    "origin": "github",
    "keywords": [
      "nextcloud",
      "your",
      "stuff",
      "way",
      "privacy"
    ],
    "possibilities": [
      "Visit Nextcloud at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Your Stuff, Your Way."
    ],
    "requirements": "Broad first pass: self-hosted personal cloud. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "AGPL-3.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://raw.githubusercontent.com/nextcloud/screenshots/master/nextcloud-hub-25-files.png",
      "creditUrl": "https://github.com/nextcloud/server/blob/0e4cdc51e6114ef9c5557bc5a0c2a9c42e35d1f5/README.md",
      "creditLabel": "Screenshot · nextcloud/server",
      "kind": "screenshot"
    }
  },
  {
    "id": "github:formbricks/formbricks",
    "name": "Formbricks",
    "title": "Formbricks",
    "description": "Broad first pass: open-source experience & form platform.",
    "category": "Run a Project, Business or Site",
    "categoryIds": [
      "business"
    ],
    "art": "notes",
    "repo": "formbricks/formbricks",
    "source": "https://github.com/formbricks/formbricks",
    "homepage": "https://formbricks.com/",
    "origin": "github",
    "keywords": [
      "formbricks",
      "run",
      "project",
      "business",
      "site"
    ],
    "possibilities": [
      "Visit Formbricks at its original maker or canonical repository to inspect releases and setup.",
      "Cross-listed in: Run a Project, Business or Site."
    ],
    "requirements": "Broad first pass: open-source experience & form platform. Review repository license files, dependencies, and any bundled media or model terms before reuse.",
    "license": "AGPL-3.0",
    "vetted": true,
    "thumbnail": {
      "url": "https://formbricks.com/og/og-image.png",
      "creditUrl": "https://formbricks.com/",
      "creditLabel": "Project header · formbricks.com (formbricks/formbricks)",
      "kind": "header"
    }
  }
];

export const grokCuratedCatalog: Project[] = [...rawGrokCatalog, ...agentSkillsCatalog].map((project) => ({
  ...project,
  editorialSources: [editorialSourcesCatalog["grok-verified-catalog"]],
}));
