import { taxonomy, annotateProject } from "./taxonomy.ts";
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
  thumbnail?: { url: string; creditUrl: string };
  license?: string | null;
  updatedAt?: string;
  discoveredAt?: string;
  defaultBranch?: string;
  stars?: number;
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
  readmePath: string | null;
  readmeExcerpt: string | null;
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
export const catalog: Project[] = starterProjects.map(annotateProject);
export function findProjects(query: string): Project[] {
  const words =
    query
      .toLowerCase()
      .match(/[a-z0-9]+/g)
      ?.filter(
        (w) =>
          ![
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
            "of",
            "software",
            "something",
            "could",
            "how",
            "these",
            "projects",
          ].includes(w),
      ) ?? [];
  if (!words.length) return query.trim() ? [] : [...catalog];
  return catalog
    .map((p, index) => {
      const tokens =
        `${p.name} ${p.title} ${p.description}`
          .toLowerCase()
          .match(/[a-z0-9]+/g) ?? [];
      return {
        p,
        index,
        score: words.reduce(
          (score, w) =>
            score +
            (p.keywords.some(
              (k) =>
                k === w ||
                (w.length > 2 && (k.startsWith(w) || w.startsWith(k))),
            )
              ? 3
              : 0) +
            (tokens.some((t) => t === w || (w.length > 2 && t.startsWith(w)))
              ? 1
              : 0),
          0,
        ),
      };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((x) => x.p);
}
