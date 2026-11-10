import type { Project } from "./catalog.ts";
type Subcategory = { id: string; name: string; search: string };
type Category = {
  id: string;
  name: string;
  search: string;
  description: string;
  pattern: RegExp;
  subcategories: Subcategory[];
};
const sub = (id: string, name: string, search: string): Subcategory => ({
  id,
  name,
  search,
});
export const taxonomy: Category[] = [
  {
    id: "art",
    name: "Make Art & Design",
    search: "design",
    description: "Paint, illustrate, model, and give your ideas a visual form.",
    pattern:
      /\b(gimp|krita|inkscape|blender|penpot|pixelorama|libresprite|fontforge)\b|digital paint|vector|illustration|graphic design|pixel art|typography|3d model/,
    subcategories: [
      sub("painting", "Photo editing & painting", "digital painting"),
      sub("vector", "Vector & illustration", "vector illustration"),
      sub("modeling", "3D modeling & sculpting", "3d modeling"),
      sub("ui", "UI & graphic design", "design"),
      sub("pixel", "Pixel art", "pixel art"),
      sub("fonts", "Fonts & typography", "font"),
    ],
  },
  {
    id: "music",
    name: "Make Music & Audio",
    search: "music",
    description: "Produce tracks, record voices, and experiment with sound.",
    pattern:
      /\b(ardour|lmms|surge|musescore|audacity|sonic pi|tidalcycles)\b|music|audio|synth|notation|podcast|recording/,
    subcategories: [
      sub("production", "Music production", "music production"),
      sub("synths", "Synths & effects", "synthesizer"),
      sub("notation", "Sheet music & notation", "music notation"),
      sub("recording", "Recording & podcasts", "audio recording"),
      sub("live-coding", "Live coding music", "live coding music"),
    ],
  },
  {
    id: "video",
    name: "Video, Film & Animation",
    search: "video",
    description: "Edit footage, animate stories, and share what’s on screen.",
    pattern:
      /\b(kdenlive|shotcut|obs|synfig|opentoonz|natron|handbrake|blender)\b|video edit|screen record|compositing|animation|visual effects|streaming/,
    subcategories: [
      sub("editing", "Video editing", "video editor"),
      sub("streaming", "Streaming & screen recording", "screen recording"),
      sub("animation", "2D & 3D animation", "animation"),
      sub("vfx", "Visual effects & compositing", "compositing"),
      sub("conversion", "Video conversion", "video converter"),
    ],
  },
  {
    id: "photography",
    name: "Photography",
    search: "photo",
    description: "Develop, organize, and rediscover your photographs.",
    pattern:
      /\b(darktable|rawtherapee|digikam|immich|photoprism)\b|photo|photograph|panorama|raw processing|\bhdr\b/,
    subcategories: [
      sub("raw", "RAW processing", "raw photo"),
      sub("library", "Photo libraries", "photo management"),
      sub("panorama", "Panoramas & HDR", "panorama"),
    ],
  },
  {
    id: "writing",
    name: "Writing, Publishing & Knowledge",
    search: "notes",
    description:
      "Write, publish, organize knowledge, and keep track of research.",
    pattern:
      /\b(joplin|logseq|zettlr|scribus|calibre|twine|bookstack|mediawiki|zotero|appflowy|trilium|memos)\b|note.taking|knowledge base|ebook|e.book|citation|interactive fiction|page layout/,
    subcategories: [
      sub("notes", "Writing & notes", "note taking"),
      sub("layout", "Page layout & zines", "desktop publishing"),
      sub("ebooks", "E-books & libraries", "ebook"),
      sub("fiction", "Interactive fiction", "interactive fiction"),
      sub("wikis", "Wikis & documentation", "wiki"),
      sub("research", "Research & citations", "reference manager"),
    ],
  },
  {
    id: "games",
    name: "Games & Interactive Experiences",
    search: "game",
    description:
      "Build worlds, tell interactive stories, or find something to play.",
    pattern:
      /\b(godot|ren.?py|scratch|twine|wesnoth|luanti|blender)\b|\bgame\b|\bgames\b|gaming|visual novel|interactive fiction|0 a\.d\./,
    subcategories: [
      sub("creation", "Make games", "game engine"),
      sub("stories", "Visual novels & storytelling", "visual novel"),
      sub("play", "Play open-source games", "game"),
      sub("assets", "Game assets & mods", "game assets"),
    ],
  },
  {
    id: "physical",
    name: "Make Physical Things",
    search: "fabrication",
    description: "Bring digital ideas into the physical world.",
    pattern:
      /\b(prusaslicer|cura|freecad|openscad|kicad|arduino|wled|blender)\b|3d print|fabrication|\bcad\b|\bcnc\b|embroidery|ink.?stitch|laser cut|wearable|electronics/,
    subcategories: [
      sub("printing", "3D printing", "3d printing"),
      sub("cad", "CAD & fabrication", "cad"),
      sub("circuits", "Electronics & circuits", "electronics"),
      sub("textiles", "Laser, CNC & textiles", "embroidery"),
      sub("leds", "Wearables & LEDs", "led"),
    ],
  },
  {
    id: "home",
    name: "Smart Home & Gadgets",
    search: "home automation",
    description: "Connect your home, devices, radios, and small computers.",
    pattern:
      /home assistant|esphome|meshtastic|raspberry pi|\bwled\b|home automation|smart home|\biot\b|off.grid|\blora\b/,
    subcategories: [
      sub("automation", "Home automation", "home automation"),
      sub("radio", "Off-grid & radio", "meshtastic"),
      sub("pi", "Raspberry Pi projects", "raspberry pi"),
    ],
  },
  {
    id: "privacy",
    name: "Your Stuff, Your Way",
    search: "self-hosted",
    description:
      "Privacy, personal clouds, self-hosting, and control of your own data.",
    pattern:
      /\b(nextcloud|syncthing|jellyfin|bitwarden|paperless|firefox|thunderbird)\b|self.host|privacy|personal cloud|file sync|password manager|media server/,
    subcategories: [
      sub("cloud", "Personal cloud & file sync", "file sync"),
      sub("media", "Media servers", "media server"),
      sub("passwords", "Password managers", "password manager"),
      sub("archives", "Scanning & document archives", "document management"),
      sub("internet", "Browsers, email & VPNs", "privacy"),
    ],
  },
  {
    id: "community",
    name: "Communities & Communication",
    search: "community",
    description: "Bring people together and keep conversations going.",
    pattern:
      /\b(mastodon|pixelfed|peertube|matrix|element|jitsi|discourse|ghost)\b|social network|video calls|forum|newsletter|community platform|instant messag/,
    subcategories: [
      sub("social", "Social networks", "social network"),
      sub("chat", "Chat & video calls", "video conference"),
      sub("forums", "Forums & membership", "forum"),
      sub("publishing", "Newsletters & blogs", "newsletter"),
    ],
  },
  {
    id: "learn",
    name: "Learn & Teach",
    search: "education",
    description:
      "Study something new, teach a class, or explore at your own pace.",
    pattern:
      /\b(anki|moodle|kiwix|scratch)\b|education|flashcard|classroom|offline knowledge|coding for beginners|processing foundation/,
    subcategories: [
      sub("study", "Flashcards & study", "flashcards"),
      sub("classrooms", "Courses & classrooms", "learning management"),
      sub("offline", "Offline knowledge", "kiwix"),
      sub("beginners", "Coding for beginners", "scratch"),
    ],
  },
  {
    id: "science",
    name: "Explore Science, Maps & Data",
    search: "visualization",
    description: "Explore places, understand patterns, and ask new questions.",
    pattern:
      /openstreetmap|\b(qgis|stellarium|gephi|plotly|jupyter)\b|geograph|astronomy|data visual|scientific|notebook|\bgis\b/,
    subcategories: [
      sub("maps", "Maps & geography", "gis"),
      sub("space", "Astronomy", "astronomy"),
      sub("visualization", "Data visualization", "data visualization"),
      sub("analysis", "Notebooks & analysis", "jupyter"),
    ],
  },
  {
    id: "ai",
    name: "AI Tools for Creatives",
    search: "creative ai",
    description: "Explore tools for images, voices, writing, and local AI.",
    pattern:
      /comfyui|stable diffusion|\b(whisper|piper|ollama)\b|open.webui|open webui|image generation|text.to.speech|transcription|hugging face|diffusion model/,
    subcategories: [
      sub("images", "Image generation", "image generation"),
      sub("voice", "Voice & transcription", "transcription"),
      sub("assistants", "Chat & writing assistants", "ollama"),
      sub("hubs", "Models & demo hubs", "huggingface"),
    ],
  },
  {
    id: "business",
    name: "Run a Project, Business or Site",
    search: "productivity",
    description:
      "Launch a site, organize a team, or run the practical side of a project.",
    pattern:
      /\b(wordpress|hugo|woocommerce|medusa|planka|vikunja|plausible)\b|invoice ninja|actual budget|cal\.com|calcom|invoic|accounting|budget|scheduling|project management|task board|portfolio|ecommerce|e.commerce|website builder/,
    subcategories: [
      sub("websites", "Websites & portfolios", "website builder"),
      sub("shops", "Online shops", "ecommerce"),
      sub("money", "Invoicing & budgets", "accounting"),
      sub("scheduling", "Scheduling & forms", "scheduling"),
      sub("boards", "Task & project boards", "project management"),
      sub("analytics", "Analytics", "analytics"),
    ],
  },
  {
    id: "assets",
    name: "Free Assets",
    search: "cc0 assets",
    description:
      "Fonts, icons, textures, models, sample packs, and art. Check each asset’s license.",
    pattern:
      /poly haven|opengameart|google fonts|font collection|icon set|textures|3d assets|sample pack|cc0 art/,
    subcategories: [
      sub("fonts", "Fonts & icons", "fonts"),
      sub("textures", "Textures & materials", "textures"),
      sub("models", "3D models", "3d assets"),
      sub("samples", "Sample packs & sound", "sample pack"),
      sub("art", "CC0 art", "cc0 art"),
    ],
  },
  {
    id: "experimental",
    name: "Weird & Experimental",
    search: "creative coding",
    description:
      "Find a happy accident, an odd idea, or something you didn’t know you wanted.",
    pattern:
      /creative coding|generative art|esolang|art installation|experimental art|weird/,
    subcategories: [
      sub("generative", "Generative art & creative coding", "generative art"),
      sub("bots", "Playful bots", "creative bot"),
      sub("languages", "Experimental languages", "esolang"),
      sub("installations", "Art installations", "art installation"),
    ],
  },
  {
    id: "accessibility",
    name: "Accessibility & Utilities",
    search: "accessibility",
    description: "Make everyday tasks easier and software more accessible.",
    pattern:
      /\btesseract\b|\bnvda\b|\bocr\b|screen reader|accessibility|file conver|assistive/,
    subcategories: [
      sub("reading", "OCR & screen readers", "screen reader"),
      sub("conversion", "File converters", "file converter"),
      sub("utilities", "Small useful tools", "utility"),
    ],
  },
];
export function categoryByName(name: string) {
  return taxonomy.find((c) => c.name === name);
}
export function categorySearch(name: string, subcategory = "") {
  const category = categoryByName(name);
  if (subcategory && !category?.subcategories.some((s) => s.id === subcategory))
    throw new Error("Choose a subcategory within the selected category.");
  return subcategory
    ? category!.subcategories.find((s) => s.id === subcategory)!.search
    : (category?.search ?? "");
}
export function inferTaxonomy(
  name: string,
  description: string,
  keywords: string[] = [],
) {
  const text =
    `${name.replace(/[-_]/g, " ")} ${description} ${keywords.join(" ")}`.toLowerCase();
  const matches = taxonomy.filter((c) => c.pattern.test(text));
  const developerOnly =
    /\b(sdk|devops|boilerplate|compiler|orm)\b|component library|package manager|ci\/cd|programming language|developer toolkit|web framework|application framework/.test(
      text,
    );
  const platforms = [
    [/\bwindows\b/, "Windows"],
    [/\bmacos\b|\bmac os\b|\bmac\b/, "Mac"],
    [/\blinux\b/, "Linux"],
    [/\bweb app\b|browser.based/, "Web"],
    [/\bandroid\b|\bios\b|mobile app/, "Mobile"],
    [/raspberry pi|\besp32\b|arduino|\bwled\b|kicad/, "Hardware"],
  ] as [RegExp, string][];
  const replacement =
    description.match(/alternative to\s+([^.!;:()]{2,90})/i)?.[1] ??
    description.match(/\b([A-Z][a-zA-Z0-9.+-]{1,30}) alternative\b/)?.[1];
  const replaces = replacement
    ? replacement
        .split(/,|\s+&\s+|\s+and\s+/)
        .map((x) => x.trim().replace(/[. ]+$/g, ""))
        .filter(Boolean)
        .slice(0, 5)
    : [];
  const art = matches.some((c) => c.id === "photography")
    ? "photos"
    : matches.some((c) => c.id === "music")
      ? "audio"
      : matches.some((c) => c.id === "games")
        ? "game"
        : /\bled\b|lighting/.test(text)
          ? "lights"
          : matches.some((c) => c.id === "home")
            ? "home"
            : matches.some((c) => c.id === "video")
              ? "media"
              : /\b3d\b|blender/.test(text)
                ? "world"
                : matches.some((c) => c.id === "art")
                  ? "design"
                  : "notes";
  return {
    category: matches[0]?.name ?? "More possibilities",
    categoryIds: matches.map((c) => c.id),
    art,
    developerOnly,
    platformHints: platforms
      .filter(([pattern]) => pattern.test(text))
      .map(([, platform]) => platform),
    replaces,
    kind: developerOnly
      ? ("library" as const)
      : matches.some((c) => c.id === "assets")
        ? ("assets" as const)
        : /awesome.list|curated list|collection of.*resources/.test(text)
          ? ("guide" as const)
          : ("software" as const),
  };
}
export function annotateProject(project: Project): Project {
  return {
    ...project,
    ...inferTaxonomy(project.name, project.description, project.keywords),
  };
}
export function matchesSubcategory(
  project: Project,
  categoryName: string,
  subcategory: string,
) {
  if (!subcategory) return true;
  const terms =
    categorySearch(categoryName, subcategory)
      .toLowerCase()
      .match(/[a-z0-9]+/g) ?? [];
  const text =
    `${project.name} ${project.description} ${project.keywords.join(" ")}`.toLowerCase();
  return terms.every((term) => text.includes(term));
}
export type FacetFilters = {
  platform: string;
  effort: string;
  skill: string;
  recent: boolean;
  replaces: string;
  tinkerers: boolean;
};
export function matchesFacets(
  project: Project,
  filters: FacetFilters,
  now = Date.now(),
) {
  if (!filters.tinkerers && project.developerOnly) return false;
  if (
    filters.platform !== "any" &&
    !project.platformHints?.includes(filters.platform)
  )
    return false;
  if (
    filters.effort !== "any" &&
    (project.effort ?? "unknown") !== filters.effort
  )
    return false;
  if (
    filters.skill !== "any" &&
    (project.skillLevel ?? "unknown") !== filters.skill
  )
    return false;
  if (
    filters.recent &&
    (!project.updatedAt ||
      !Number.isFinite(Date.parse(project.updatedAt)) ||
      now - Date.parse(project.updatedAt) > 90 * 86400_000)
  )
    return false;
  if (
    filters.replaces &&
    !`${project.replaces?.join(" ") ?? ""} ${project.description}`
      .toLowerCase()
      .includes(filters.replaces.toLowerCase())
  )
    return false;
  return true;
}
export function licenseSummary(license?: string | null) {
  if (!license) return "License not reviewed";
  if (license === "CC0-1.0") return "CC0 dedication · review asset rights";
  if (
    [
      "MIT",
      "Apache-2.0",
      "BSD-2-Clause",
      "BSD-3-Clause",
      "ISC",
      "0BSD",
    ].includes(license)
  )
    return "Permissive · notices and conditions apply";
  if (/^(A?GPL|LGPL|MPL|EPL)/.test(license))
    return "Share-alike conditions may apply";
  return "Read this license’s conditions";
}
