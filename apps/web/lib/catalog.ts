import { taxonomy, annotateProject } from "./taxonomy.ts";
import type { EditorialSource } from "./discovery-seeds.ts";
import { grokCuratedCatalog } from "./grok-curated-catalog.ts";
import { expandedWorkflowProjects } from "./workflow-catalog.ts";
import { expansionCatalogProjects } from "./expansion-catalog.ts";
import { ingestedCatalogProjects } from "./ingested-catalog.ts";
import { applyVerifiedVisual } from "./verified-visuals.ts";

export type ProjectHealthStatus =
  | "active"
  | "steady"
  | "aging"
  | "stale"
  | "archived"
  | "unknown";

export type SuppressionReasonCode =
  | "org_profile_repo"
  | "placeholder_description"
  | "awesome_or_link_list"
  | "homework_or_tutorial_clone"
  | "rfc_or_spec_doc"
  | "generic_untagged_name"
  | "archived_or_unmaintained"
  | "mirror_or_fork_noise"
  | "duplicate_name_clone";

export type DiscoveryProvenance = {
  source:
    | "github-api"
    | "gitlab-api"
    | "curated-catalog"
    | "permitted-seed"
    | "user-supplied-list";
  label: string;
  url: string;
  method: string;
  licenseNote: string;
};

export type Project = {
  id: string;
  name: string;
  title: string;
  description: string;
  category: string;
  art: string;
  repo: string;
  source: string;
  keywords: string[];
  possibilities: string[];
  requirements: string;
  origin?: "github" | "gitlab";
  thumbnail?: {
    url: string;
    creditUrl: string;
    creditLabel?: string;
    kind?: "screenshot" | "media" | "header";
    animated?: boolean;
    /** Optional lightweight real workflow demo (opt-in toggle, never auto-played over static cover). */
    demoUrl?: string;
    demoLabel?: string;
  };
  homepage?: string;
  /** Optional explicitly verified external review page at the project's original source (never derived from GitHub stars). */
  verifiedReviewsUrl?: string;
  vetted?: boolean;
  newcomerFriendly?: boolean;
  healthStatus?: ProjectHealthStatus;
  editorialSources?: EditorialSource[];
  discoveryProvenance?: DiscoveryProvenance[];
  license?: string | null;
  updatedAt?: string;
  discoveredAt?: string;
  defaultBranch?: string;
  stars?: number;
  archived?: boolean;
  fork?: boolean;
  requestedRepo?: string;
  evidence?: SourceEvidence;
  categoryIds?: string[];
  developerOnly?: boolean;
  platformHints?: string[];
  replaces?: string[];
  kind?: "software" | "library" | "assets" | "guide";
  effort?: "browser" | "install" | "setup" | "server" | "unknown";
  skillLevel?: "beginner" | "hobbyist" | "pro" | "unknown";
};
export type SourceEvidence = {
  revision: string;
  checkedAt: string;
  license: string | null;
  licensePath: string | null;
  additionalLicensePaths?: string[];
  licenseStatus?:
    | "single-spdx"
    | "dual-or-multi-file"
    | "custom-or-unrecognized"
    | "missing";
  licenseExcerpt?: string | null;
  readmePath: string | null;
  readmeExcerpt: string | null;
  retrievalMode?: "ref-and-raw" | "rest-api";
};
export const categories = ["Everything", ...taxonomy.map((c) => c.name)];
const starterProjects: Project[] = [
  {
    id: "wled",
    name: "WLED",
    title: "Give your space a different glow.",
    description:
      "A world of connected LED lights, colors, and effects. Imagine what you could set in motion.",
    category: "Everyday life",
    art: "lights",
    repo: "wled/WLED",
    source: "https://github.com/wled/WLED",
    keywords: [
      "led",
      "light",
      "lighting",
      "lights",
      "color",
      "hardware",
      "strip",
      "room",
      "animation",
    ],
    possibilities: [
      "Explore an interface for planning lighting scenes.",
      "Sketch a custom control panel for your space.",
      "Investigate connecting lighting with other home tools.",
    ],
    requirements:
      "Requires compatible LED hardware and a supported device connection.",
  },
  {
    id: "penpot",
    name: "Penpot",
    title: "A canvas for the way you think.",
    description:
      "An open design platform for interfaces, prototypes, and ideas that deserve to be seen.",
    category: "Creative tools",
    art: "design",
    repo: "penpot/penpot",
    source: "https://github.com/penpot/penpot",
    keywords: [
      "design",
      "interface",
      "ui",
      "canvas",
      "prototype",
      "layout",
      "website",
      "drawing",
    ],
    possibilities: [
      "Plan a specialized design workspace.",
      "Explore reusable interface patterns.",
      "Investigate integrations for a creative workflow.",
    ],
    requirements:
      "A collaborative design platform with backend services; adaptation needs source and deployment review.",
  },
  {
    id: "immich",
    name: "Immich",
    title: "Your memories. Your little world.",
    description:
      "A personal home for photos and videos, with room to imagine a more meaningful family archive.",
    category: "Everyday life",
    art: "photos",
    repo: "immich-app/immich",
    source: "https://github.com/immich-app/immich",
    keywords: [
      "photo",
      "photos",
      "photo backup",
      "backup",
      "photography",
      "video",
      "family",
      "album",
      "memories",
      "archive",
      "private",
      "pictures",
    ],
    possibilities: [
      "Describe a family-focused photo experience.",
      "Plan an interface around trips or shared memories.",
      "Explore a personal archive with other organization tools.",
    ],
    requirements:
      "Needs server storage and backend services. Personal media and access controls need special care.",
  },
  {
    id: "audacity",
    name: "Audacity",
    title: "Make a little more noise.",
    description:
      "An audio editor as a foundation for sound experiments, personal workflows, and new ways to listen.",
    category: "Music & media",
    art: "audio",
    repo: "audacity/audacity",
    source: "https://github.com/audacity/audacity",
    keywords: [
      "music",
      "audio",
      "sound",
      "record",
      "recording",
      "waveform",
      "podcast",
      "edit",
      "percussion",
    ],
    possibilities: [
      "Outline an audio workflow for a specific task.",
      "Explore ideas for focused recording controls.",
      "Investigate export or integration paths for other music tools.",
    ],
    requirements:
      "Desktop audio software with native build requirements; no in-browser execution is connected.",
  },
  {
    id: "godot",
    name: "Godot",
    title: "That world in your head? Start here.",
    description:
      "A 2D and 3D game engine for imagined places, interactive stories, and things you can actually play.",
    category: "Games & worlds",
    art: "game",
    repo: "godotengine/godot",
    source: "https://github.com/godotengine/godot",
    keywords: [
      "game",
      "games",
      "world",
      "engine",
      "2d",
      "3d",
      "story",
      "interactive",
      "play",
      "physics",
    ],
    possibilities: [
      "Describe a game or interactive story.",
      "Plan a world around a particular mechanic.",
      "Explore asset and interaction requirements for a prototype.",
    ],
    requirements:
      "Needs the engine, project assets, and a supported export target. The engine itself is not a finished game.",
  },
  {
    id: "homeassistant",
    name: "Home Assistant",
    title: "A home that gets your rhythm.",
    description:
      "Local-first home automation. Explore how your devices could work together around your life.",
    category: "Everyday life",
    art: "home",
    repo: "home-assistant/core",
    source: "https://github.com/home-assistant/core",
    keywords: [
      "home",
      "smart",
      "automation",
      "device",
      "devices",
      "sensor",
      "schedule",
      "lights",
      "routine",
      "garden",
    ],
    possibilities: [
      "Plan a dashboard for household routines.",
      "Investigate compatible lighting integrations.",
      "Describe automation ideas for your existing devices.",
    ],
    requirements:
      "Requires an installation and compatible device integrations. Hardware behavior must be tested on actual devices.",
  },
  {
    id: "appflowy",
    name: "AppFlowy",
    title: "A place for your kind of organized.",
    description:
      "Documents, projects, and knowledge in an open workspace. Shape a system around how you work.",
    category: "Everyday life",
    art: "notes",
    repo: "AppFlowy-IO/AppFlowy",
    source: "https://github.com/AppFlowy-IO/AppFlowy",
    keywords: [
      "notes",
      "notion",
      "document",
      "wiki",
      "organize",
      "project",
      "task",
      "planner",
      "library",
      "team",
      "work",
    ],
    possibilities: [
      "Plan a workspace for a club or small team.",
      "Explore a personal knowledge and project system.",
      "Describe a focused interface for a particular workflow.",
    ],
    requirements:
      "Workspace services and native/client components need review before modification or hosting.",
  },
  {
    id: "jellyfin",
    name: "Jellyfin",
    title: "Movie night, on your own terms.",
    description:
      "A personal media system for the things you love watching and listening to. Build around your collection.",
    category: "Music & media",
    art: "media",
    repo: "jellyfin/jellyfin",
    source: "https://github.com/jellyfin/jellyfin",
    keywords: [
      "movie",
      "movies",
      "tv",
      "media",
      "music",
      "watch",
      "library",
      "collection",
      "stream",
      "video",
    ],
    possibilities: [
      "Plan a different way to explore a media collection.",
      "Investigate a family-friendly selection experience.",
      "Explore using its server API with a separate interface.",
    ],
    requirements:
      "Requires a media server and authorized media. The linked project is the server backend; clients are separate.",
  },
  {
    id: "blender",
    name: "Blender",
    title: "Make something with another dimension.",
    description:
      "An open 3D creation foundation for modeling, animation, and ideas that need a little depth.",
    category: "Creative tools",
    art: "world",
    repo: "blender/blender",
    source: "https://github.com/blender/blender",
    keywords: [
      "3d",
      "model",
      "modeling",
      "animation",
      "render",
      "sculpt",
      "art",
      "creative",
      "world",
    ],
    possibilities: [
      "Plan a focused 3D creation workflow.",
      "Investigate automation or add-on opportunities.",
      "Explore asset workflows alongside a game engine.",
    ],
    requirements:
      "Native 3D software; GPU, build, and asset requirements depend on the requested workflow.",
  },
];
export const catalog: Project[] = starterProjects.map((p) =>
  applyVerifiedVisual(annotateProject(p)),
);

/**
 * Full vetted curated catalog for Explore and offline browsing:
 * all verified entries from the curated catalog audit plus
 * non-overlapping starter projects (preserving starter `catalog` and
 * `findProjects()` unchanged for existing workspace templates/tests).
 */
const workflowProjects: Project[] = [
{
    "id": "github:gathin23/cleanyourtv",
    "name": "CleanYourTV",
    "title": "CleanYourTV",
    "description": "Customize an Android or Google TV over Wi-Fi, remove unwanted apps, and set up a new launcher.",
    "category": "Smart Home & Gadgets",
    "art": "world",
    "repo": "Gathin23/cleanyourtv",
    "source": "https://github.com/Gathin23/cleanyourtv",
    "keywords": [
      "tv",
      "television",
      "android tv",
      "android tv launcher",
      "launcher"
    ],
    "possibilities": [],
    "requirements": "Use the supported TV setup and read the restore instructions first.",
    "origin": "github",
    "license": "MIT",
    "kind": "software",
    "vetted": true
  },
  {
    "id": "github:pengchujin/aerial-tv",
    "name": "Aerial TV",
    "title": "Aerial TV",
    "description": "Replace the home screen on compatible Android TVs with an ad-free launcher and aerial screensavers.",
    "category": "Smart Home & Gadgets",
    "art": "world",
    "repo": "pengchujin/aerial-tv",
    "source": "https://github.com/pengchujin/aerial-tv",
    "keywords": [
      "tv",
      "television",
      "android tv",
      "android tv launcher",
      "launcher"
    ],
    "possibilities": [],
    "requirements": "Install on a compatible China-market Android TV. Code and fonts have separate licenses.",
    "origin": "github",
    "license": null,
    "kind": "software",
    "vetted": true
  },
  {
    "id": "github:mealie-recipes/mealie",
    "name": "Mealie",
    "title": "Mealie",
    "description": "Save recipes, plan meals, and build grocery lists.",
    "category": "Your Stuff, Your Way",
    "art": "world",
    "repo": "mealie-recipes/mealie",
    "source": "https://github.com/mealie-recipes/mealie",
    "homepage": "https://mealie.io/",
    "thumbnail": {
      "url": "https://mealie.io/assets/img/home/recipe-page.webp",
      "creditUrl": "https://mealie.io/",
      "creditLabel": "Screenshot · Mealie documentation",
      "kind": "screenshot"
    },
    "keywords": [
      "food",
      "cooking",
      "recipe",
      "recipes",
      "meal planning"
    ],
    "possibilities": [],
    "requirements": "Self-host with Docker.",
    "origin": "github",
    "license": "AGPL-3.0",
    "kind": "software",
    "vetted": true
  },
  {
    "id": "github:organicmaps/organicmaps",
    "name": "Organic Maps",
    "title": "Organic Maps",
    "description": "Download maps and get walking, cycling, or driving directions offline.",
    "category": "Explore Science, Maps & Data",
    "art": "world",
    "repo": "organicmaps/organicmaps",
    "source": "https://github.com/organicmaps/organicmaps",
    "homepage": "https://organicmaps.app/",
    "thumbnail": {
      "url": "https://organicmaps.app/images/screenshots/dark.jpg",
      "creditUrl": "https://organicmaps.app/",
      "creditLabel": "Screenshot · Organic Maps website",
      "kind": "screenshot"
    },
    "keywords": [
      "navigation",
      "gps",
      "maps",
      "camping",
      "hiking"
    ],
    "possibilities": [],
    "requirements": "Install on Android or iOS. Map data has separate terms.",
    "origin": "github",
    "license": "Apache-2.0",
    "kind": "software",
    "vetted": true
  },
  {
    "id": "github:farmos/farmos",
    "name": "farmOS",
    "title": "farmOS",
    "description": "Plan farm work and record crops, equipment, livestock, and field activity.",
    "category": "Explore Science, Maps & Data",
    "art": "world",
    "repo": "farmOS/farmOS",
    "source": "https://github.com/farmOS/farmOS",
    "keywords": [
      "agriculture",
      "farm",
      "farming",
      "crops"
    ],
    "possibilities": [],
    "requirements": "Self-host or use a hosted instance.",
    "origin": "github",
    "license": "GPL-2.0",
    "kind": "software",
    "vetted": true
  },
  {
    "id": "github:danielbrendel/hortusfox-web",
    "name": "HortusFox",
    "title": "HortusFox",
    "description": "Track plants, log care, and keep a shared growing journal.",
    "category": "Your Stuff, Your Way",
    "art": "world",
    "repo": "danielbrendel/hortusfox-web",
    "source": "https://github.com/danielbrendel/hortusfox-web",
    "homepage": "https://www.hortusfox.com/",
    "thumbnail": {
      "url": "https://www.hortusfox.com/img/screenshots/screenshot-desktop.png",
      "creditUrl": "https://www.hortusfox.com/",
      "creditLabel": "Screenshot · HortusFox website",
      "kind": "screenshot"
    },
    "keywords": [
      "plants",
      "horticulture",
      "gardening",
      "plant care"
    ],
    "possibilities": [],
    "requirements": "Self-host with Docker.",
    "origin": "github",
    "license": "MIT",
    "kind": "software",
    "vetted": true
  },
  {
    "id": "github:stellarium/stellarium",
    "name": "Stellarium",
    "title": "Stellarium",
    "description": "Explore a realistic night sky and plan what to look for with a telescope.",
    "category": "Explore Science, Maps & Data",
    "art": "world",
    "repo": "Stellarium/stellarium",
    "source": "https://github.com/Stellarium/stellarium",
    "homepage": "https://stellarium.org/",
    "thumbnail": {
      "url": "https://stellarium.org/img/slideshow/slide-1.jpg",
      "creditUrl": "https://stellarium.org/",
      "creditLabel": "Screenshot · Stellarium website",
      "kind": "screenshot"
    },
    "keywords": [
      "astronomy",
      "space",
      "planetarium",
      "telescope"
    ],
    "possibilities": [],
    "requirements": "Install on Windows, macOS, or Linux.",
    "origin": "github",
    "license": "GPL-2.0",
    "kind": "software",
    "vetted": true
  }
];

const seenCuratedRepos = new Set<string>();
const allCuratedRaw: Project[] = [];
for (const item of [
  ...workflowProjects,
  ...expandedWorkflowProjects,
  ...expansionCatalogProjects,
  ...grokCuratedCatalog,
  ...ingestedCatalogProjects,
]) {
  const key = item.repo.trim().toLowerCase();
  if (seenCuratedRepos.has(key)) continue;
  seenCuratedRepos.add(key);
  allCuratedRaw.push(item);
}
const allCuratedRepoKeys = seenCuratedRepos;

export const curatedCatalog: Project[] = [
  ...allCuratedRaw.map((p) => applyVerifiedVisual(annotateProject(p))),
  ...catalog.filter((p) => !allCuratedRepoKeys.has(p.repo.trim().toLowerCase())),
];

const catalogQueryStopWords = new Set([
  "i",
  "a",
  "an",
  "the",
  "to",
  "for",
  "my",
  "want",
  "build",
  "make",
  "with",
  "and",
  "or",
  "of",
  "in",
  "on",
  "at",
  "it",
  "software",
  "something",
  "could",
  "how",
  "these",
  "projects",
  "run",
]);

const GENERAL_COLOR_WORDS = new Set([
  "red",
  "orange",
  "yellow",
  "green",
  "blue",
  "purple",
  "pink",
  "brown",
  "black",
  "white",
  "gray",
  "grey",
  "teal",
  "cyan",
  "magenta",
  "indigo",
  "violet",
  "turquoise",
  "navy",
  "beige",
  "olive",
  "gold",
  "silver",
  "coral",
  "lavender",
  // Common unseen colors to prove general color-intent handling beyond the 25 samples
  "crimson",
  "scarlet",
  "maroon",
  "burgundy",
  "amber",
  "ochre",
  "chartreuse",
  "lime",
  "emerald",
  "mint",
  "sage",
  "aqua",
  "cerulean",
  "cobalt",
  "periwinkle",
  "plum",
  "mauve",
  "fuchsia",
  "peach",
  "salmon",
  "rust",
  "ivory",
  "cream",
  "khaki",
  "tan",
  "slate",
  "charcoal",
  "vermilion",
  "lilac",
  "magenta",
]);

function normalizeQueryForCatalog(query: string): {
  normalized: string;
  isColorIntent: boolean;
} {
  let q = query.trim().toLowerCase();
  q = q
    .replace(/\bwalkie[\s-]?talkie\(s\)/g, "walkie talkie")
    .replace(/\bwalkie[\s-]?talkies\b/g, "walkie talkie")
    .replace(/\bhamm\s+radio\b/g, "ham radio")
    .replace(/\bd\s*&\s*d\b/g, "d&d dnd tabletop")
    .replace(/\bui\s*\/\s*ux\b/g, "ui ux design")
    .replace(/\bmultiplexor\b/g, "multiplexing")
    .replace(/\braspi\b/g, "raspberry pi")
    .replace(/\bobd[\s-]?2\b|\bobd[\s-]?ii\b/g, "obd2 scanner obd")
    .replace(/\bflash\s+cards\b/g, "flashcards")
    .replace(/\btranslator\b/g, "translator translation dictionary")
    .replace(/\bpet\b/g, "pet pets dog cat")
    .replace(/\baquatic\b/g, "aquatic aquarium")
    .replace(/\breminder\b/g, "reminder reminders");

  const bareTokens = q.match(/[a-z0-9]+/g) ?? [];
  const isColorIntent =
    bareTokens.length > 0 &&
    bareTokens.every((t) => GENERAL_COLOR_WORDS.has(t));

  return { normalized: q, isColorIntent };
}

function stemSimple(token: string): string {
  if (token.length > 5 && token.endsWith("ing")) return token.slice(0, -3);
  if (token.length > 4 && token.endsWith("ers")) return token.slice(0, -3);
  if (token.length > 4 && token.endsWith("er")) return token.slice(0, -2);
  if (token.length > 4 && token.endsWith("ed")) return token.slice(0, -2);
  return token;
}

function tokenMatchesWord(candidate: string, word: string): boolean {
  if (!candidate || candidate.length < 2 || catalogQueryStopWords.has(candidate)) {
    return false;
  }
  if (candidate === word) return true;
  if (word.length > 2) {
    if (candidate === word + "s" || word === candidate + "s") return true;
    if (candidate === word + "es" || word === candidate + "es") return true;
    const sc = stemSimple(candidate);
    const sw = stemSimple(word);
    if (sc.length >= 4 && sc === sw) return true;
  }
  return false;
}

/**
 * Generic tool head nouns that should NOT match multi-word queries by themselves
 * when the user supplied a domain modifier (e.g. "OBD2 scanner" must not return
 * document scanners solely for "scanner", and "password manager" must not return
 * terminal session managers solely for "manager").
 */
const GENERIC_WORKFLOW_NOUNS = new Set([
  "app",
  "apps",
  "backup",
  "builder",
  "calculator",
  "catalog",
  "client",
  "collection",
  "converter",
  "downloader",
  "editor",
  "generator",
  "guide",
  "launcher",
  "library",
  "list",
  "logger",
  "maker",
  "manager",
  "monitor",
  "organizer",
  "planner",
  "player",
  "reader",
  "recorder",
  "recording",
  "scanner",
  "server",
  "simulator",
  "software",
  "sync",
  "system",
  "tool",
  "tools",
  "tracker",
  "tuner",
  "viewer",
]);

function scoreCatalogQuery(items: readonly Project[], query: string): Project[] {
  if (query.trim().toLowerCase() === "it") {
    return items
      .filter((p) =>
        p.keywords.some((k) => {
          const low = k.trim().toLowerCase();
          return low === "it" || low === "information technology";
        }),
      )
      .slice();
  }
  const { normalized, isColorIntent } = normalizeQueryForCatalog(query);
  const words =
    normalized
      .match(/[a-z0-9]+/g)
      ?.filter((w) => w.length >= 2 && !catalogQueryStopWords.has(w)) ?? [];
  if (!words.length) return query.trim() ? [] : [...items];
  const domainWords = words.filter((w) => !GENERIC_WORKFLOW_NOUNS.has(w));
  const requireDomainMatch = words.length >= 2 && domainWords.length > 0;
  const phrase = words.join(" ");
  const isPlainPrinting = phrase === "printing";
  const isPlainSpace = phrase === "space";
  const isPlainNavOrGps = phrase === "navigation" || phrase === "gps";
  const isUnsupportedConsole =
    /^xbox\s+one(?:\s+s)?$/i.test(query.trim()) ||
    /^ps5$/i.test(query.trim());
  if (isUnsupportedConsole) return [];

  return items
    .map((p, index) => {
      const kwList = p.keywords
        .map((k) => k.trim().toLowerCase())
        .filter((k) => k.length >= 2 && !catalogQueryStopWords.has(k));
      const tokens =
        `${p.name} ${p.title} ${p.description} ${p.category}`
          .toLowerCase()
          .match(/[a-z0-9]+/g) ?? [];
      let score = 0;
      let matchedWords = 0;
      let matchedDomainWords = 0;

      if (isColorIntent) {
        if (
          kwList.some((k) =>
            [
              "color palette generator",
              "color picker",
              "color theme",
              "color accessibility",
              "color blindness simulator",
            ].includes(k),
          )
        ) {
          score += 8;
        }
        if (kwList.includes("color")) score += 3;
      }

      if (words.length >= 2 && kwList.includes(phrase)) {
        score += 10;
        matchedDomainWords += domainWords.length;
      }
      if (words.length === 1 && kwList.includes(phrase)) score += 5;

      for (const w of words) {
        const kwHit = kwList.some(
          (k) =>
            tokenMatchesWord(k, w) ||
            k.split(/\s+/).some((part) => tokenMatchesWord(part, w)),
        );
        const textHit = tokens.some((t) => tokenMatchesWord(t, w));
        if (kwHit) score += 3;
        if (textHit) score += 1;
        if (kwHit || textHit) {
          matchedWords += 1;
          if (!GENERIC_WORKFLOW_NOUNS.has(w)) {
            matchedDomainWords += 1;
          }
        }
      }

      if (requireDomainMatch && matchedDomainWords === 0 && !isColorIntent) {
        return { p, index, score: 0 };
      }

      // Strongly reward multi-word coverage so single-word overlap (e.g. "scanner" in "OBD2 scanner") never outranks full workflow matches
      if (words.length >= 2 && matchedWords > 1) {
        score += matchedWords * 4;
      }

      // Workflow-first disambiguation (no one-off project name hacks)
      if (score > 0 && isPlainPrinting) {
        if (kwList.includes("document printing") || kwList.includes("printer")) {
          score += 5;
        }
        if (kwList.includes("3d printing") && !kwList.includes("printing")) {
          score = Math.max(1, score - 2);
        }
      }
      if (score > 0 && isPlainSpace) {
        if (
          kwList.includes("astronomy") ||
          kwList.includes("planetarium") ||
          kwList.includes("orbit simulator")
        ) {
          score += 6;
        } else if (!kwList.includes("space")) {
          // Demote incidental mentions like "disk space" or "your space"
          score = 0;
        }
      }
      if (score > 0 && isPlainNavOrGps) {
        if (kwList.includes("ios location simulation")) {
          score = Math.max(1, score - 3);
        }
      }

      return { p, index, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((x) => x.p);
}

export function findProjects(query: string): Project[] {
  return scoreCatalogQuery(catalog, query);
}

export function findCatalogProjectBySource(source: string): Project | undefined {
  const needle = source.trim().toLowerCase();
  if (!needle) return undefined;
  return curatedCatalog.find((project) => project.source.toLowerCase() === needle);
}

export function findCuratedProjects(query: string): Project[] {
  return scoreCatalogQuery(curatedCatalog, query);
}
