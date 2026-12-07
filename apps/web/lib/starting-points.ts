// Maintainer links reviewed for the pilot. These are suggestions, separate from live results.
const startingPoints = [
  { repo: "piskelapp/piskel", goal: /\bpixel[- ]art\b/i, name: "Piskel", setup: "Draw sprites and export a PNG in your browser.", url: "https://www.piskelapp.com/p/create/sprite/", label: "Open the browser editor" },
  { repo: "audacity/audacity", goal: /\bpodcast(?:s|ing)?\b/i, name: "Audacity", setup: "Download the editor for your computer, then record or import audio.", url: "https://www.audacityteam.org/download/", label: "Get Audacity" },
  { repo: "immich-app/immich", goal: /\b(?:organiz\w*|manag\w*|self[- ]host\w*)\b.*\bphotos?\b|\bphoto library\b/i, name: "Immich", setup: "Run it on a server with Docker Compose to manage your photo library.", url: "https://docs.immich.app/install/docker-compose/", label: "Read the server setup guide" },
  { repo: "renpy/renpy", goal: /\bvisual novels?\b/i, name: "Ren’Py", setup: "Download the SDK and start from its tutorial project.", url: "https://www.renpy.org/latest.html", label: "Get Ren’Py" },
  { repo: "freecad/freecad", goal: /\b(?:cad|design\w*)\b.*\b3d[- ]print\w*\b/i, name: "FreeCAD", setup: "Install the desktop app to design parts for 3D printing.", url: "https://github.com/FreeCAD/FreeCAD/releases/latest", label: "Get FreeCAD" },
  { repo: "laurent22/joplin", goal: /\bresearch notes?\b/i, name: "Joplin", setup: "Install the desktop app to organize notes in notebooks and tag them by topic.", url: "https://joplinapp.org/help/install/", label: "See Joplin installation options" },
  { repo: "jellyfin/jellyfin", goal: /\bmedia server\b/i, name: "Jellyfin", setup: "Install Jellyfin Server on a computer that can access your media files.", url: "https://jellyfin.org/docs/general/installation/", label: "Read the server setup guide" },
  { repo: "ankitects/anki", goal: /\bflash[ -]?cards?\b/i, name: "Anki", setup: "Install Anki and create a deck or import one to start studying.", url: "https://apps.ankiweb.net/", label: "Get Anki" },
  { repo: "openai/whisper", goal: /\b(?:transcrib\w*|transcription|speech to text)\b/i, name: "Whisper", setup: "The official tool requires Python and FFmpeg. Use the setup guide if you’re comfortable with a terminal.", url: "https://github.com/openai/whisper#setup", label: "Read Whisper setup" },
  { repo: "actualbudget/actual", goal: /\b(?:household|personal) budget\b/i, name: "Actual Budget", setup: "Choose the desktop app for local use or follow the server guide if you want syncing.", url: "https://actualbudget.org/docs/install/", label: "See Actual Budget installation options" },
];

export function startingPointFor(input: string) {
  const goal = input.trim();
  const matches = startingPoints.filter((entry) => entry.goal.test(goal));
  return matches.length === 1 ? matches[0] : undefined;
}


export function reviewedSetup(repo: string, source: string) {
  const key = repo.toLowerCase();
  if (source.toLowerCase() !== `https://github.com/${key}`) return undefined;
  return startingPoints.find((entry) => entry.repo === key);
}