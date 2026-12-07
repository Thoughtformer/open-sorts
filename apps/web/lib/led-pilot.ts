export function isLedIdea(text: string) {
  return /\bleds?\b/i.test(text) ||
    (/\b(light|lights|lighting)\b/i.test(text) &&
      /\b(music|audio|bass|beat|beats|rhythm)\b/i.test(text));
}

export function isLedProject(project: {
  id?: string;
  name?: string;
  repo?: string;
  description?: string;
  art?: string;
  keywords?: string[];
}) {
  if (project.art === "lights") return true;
  const text = [
    project.id ?? "",
    project.name ?? "",
    project.repo ?? "",
    project.description ?? "",
    ...(project.keywords ?? []),
  ].join(" ");
  return /\b(?:wled|ledfx|fastled|neopixel|leds?)\b/i.test(text);
}
