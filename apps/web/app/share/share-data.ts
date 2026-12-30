import { catalog, curatedCatalog } from "@/lib/catalog";
import { safeShareRepoUrl, verifiedShareCover } from "@/lib/share-links";

export type ShareQuery = {
  source?: string | string[];
  cover?: string | string[];
};
export type Props = { searchParams: Promise<ShareQuery> };
export const pitch = "Discover - Brainstorm - Export - Repeat";

export async function resolveShareFromQuery(query: ShareQuery) {
  const { source, cover } = query;
  if (typeof source !== "string" || source.length > 2048) return null;
  const url = safeShareRepoUrl(source);
  if (!url) return null;
  const project = [...curatedCatalog, ...catalog].find(
    (entry) => entry.source.toLowerCase() === url.toLowerCase(),
  );
  const parsed = new URL(url);
  const pieces = parsed.pathname.split("/").filter(Boolean);
  const isForge = parsed.hostname === "github.com" || parsed.hostname === "gitlab.com";
  if (!project && (!isForge || pieces.length < 2 || parsed.search || parsed.hash ||
    !pieces.every((piece) => /^[\w.-]+$/.test(piece)) ||
    (parsed.hostname === "github.com" && pieces.length !== 2))) return null;

  return {
    url,
    name: project?.name ?? pieces.at(-1) ?? parsed.hostname,
    description: project?.description ?? "",
    cover: project?.thumbnail?.url ?? verifiedShareCover(url, typeof cover === "string" ? cover : undefined),
    credit: project?.thumbnail?.creditUrl,
  };
}

export async function resolveShare({ searchParams }: Props) {
  return resolveShareFromQuery(await searchParams);
}
