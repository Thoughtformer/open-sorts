export function safeThumbnailUrl(value: string): string | null {
  try {
    const url = new URL(value);
    const approved =
      url.hostname === "raw.githubusercontent.com" ||
      url.hostname === "user-images.githubusercontent.com" ||
      (url.hostname === "github.com" &&
        url.pathname.startsWith("/user-attachments/assets/"));
    return url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      approved
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}
export function findThumbnail(
  markdown: string,
  repo: string,
  revision: string,
  readmePath: string,
): { url: string; creditUrl: string } | undefined {
  const candidates: { alt: string; src: string }[] = [];
  for (const match of markdown.matchAll(
    /!\[([^\]]*)\]\(([^\s)]+)(?:\s+[^)]*)?\)/g,
  ))
    candidates.push({ alt: match[1], src: match[2] });
  for (const match of markdown.matchAll(/<img\b[^>]*>/gi)) {
    const src = match[0].match(/\bsrc=["']([^"']+)["']/i)?.[1],
      alt = match[0].match(/\balt=["']([^"']*)["']/i)?.[1] ?? "";
    if (src) candidates.push({ src, alt });
  }
  const folder = readmePath
    .split("/")
    .slice(0, -1)
    .map(encodeURIComponent)
    .join("/");
  const base = `https://raw.githubusercontent.com/${repo}/${revision}/${folder ? folder + "/" : ""}`;
  for (const candidate of candidates) {
    const context = `${candidate.alt} ${candidate.src}`;
    if (
      /badge|shield|logo|icon|avatar|sponsor|tracking|pixel|analytics/i.test(
        context,
      ) ||
      !/screenshot|screen-shot|preview|dashboard|interface|demo\.(png|jpe?g|webp|gif)/i.test(
        context,
      )
    )
      continue;
    try {
      const url = safeThumbnailUrl(new URL(candidate.src, base).toString());
      if (url)
        return {
          url,
          creditUrl: `https://github.com/${repo}/blob/${revision}/${readmePath.split("/").map(encodeURIComponent).join("/")}`,
        };
    } catch {
      /* Unsupported image links use an illustration instead. */
    }
  }
}
