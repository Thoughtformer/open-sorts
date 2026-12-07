import type { PublicationLicense } from "./publish-license.ts";
import { safeOfficialSiteUrl, safeThumbnailUrl } from "./thumbnails.ts";
import { parseForgeRepoInput } from "./connect-repo-server.ts";

/**
 * Strict allowlist for explicitly shared OpenSorts project cards.
 * NEVER accepts or returns OAuth tokens, private repo README contents,
 * browser-local IndexedDB blobs, private board notes, or owner IDs.
 */
export type SharedProjectCardInput = {
  id: string;
  name: string;
  description: string;
  category: string;
  origin: "github" | "gitlab";
  repo: string;
  forgeVisibility: "public" | "private";
  includeSourceLink: boolean;
  homepage?: string;
  coverUrl?: string;
  coverCredit?: string;
  additionalImageUrls?: string[];
  license?: string | null;
};

export type PublicSharedProjectCard = {
  id: string;
  name: string;
  description: string;
  category: string;
  origin: "github" | "gitlab";
  repo: string;
  sourceUrl: string;
  homepage: string | null;
  forgeVisibility: "public";
  coverUrl: string | null;
  coverCredit: string | null;
  additionalImageUrls: string[];
  license: string | null;
  licenseEvidence?: PublicationLicense;
  sharedAt: string;
};

function safePublicImage(url: unknown, homepage?: string): string | null {
  if (typeof url !== "string" || !url.trim()) return null;
  const trimmed = url.trim();
  if (/^(?:data:|blob:|javascript:)/i.test(trimmed)) return null;
  const allowedHost = homepage
    ? (() => {
        try {
          return new URL(homepage).hostname.toLowerCase().replace(/^www\./, "");
        } catch {
          return undefined;
        }
      })()
    : undefined;
  const approved = safeThumbnailUrl(trimmed, { allowedHost });
  if (approved) return approved;
  const site = safeOfficialSiteUrl(trimmed);
  if (site && /\.(?:png|jpe?g|webp|gif|avif)(?:$|\?)/i.test(site)) {
    return site;
  }
  return null;
}

export function sanitizeSharedCardPayload(
  raw: unknown,
): { card: PublicSharedProjectCard } | { error: string } {
  if (!raw || typeof raw !== "object") {
    return { error: "A project payload is required." };
  }
  const obj = raw as Record<string, unknown>;
  const rawId = typeof obj.id === "string" ? obj.id.trim() : "";
  if (
    !/^shared-[a-z0-9-]{4,64}$/i.test(rawId) &&
    !/^cp-[a-z0-9-]{4,64}$/i.test(rawId) &&
    !/^connected:[a-z0-9:._/-]{2,120}$/i.test(rawId)
  ) {
    return { error: "Invalid shared card identifier." };
  }
  const id = rawId.toLowerCase().replace(/[^a-z0-9:-]/g, "-").slice(0, 90);
  const name = typeof obj.name === "string" ? obj.name.trim().slice(0, 100) : "";
  const description =
    typeof obj.description === "string" ? obj.description.trim().slice(0, 1200) : "";
  if (!name || !description) {
    return { error: "Name and description are required to publish a project card." };
  }
  const origin = obj.origin === "gitlab" ? "gitlab" : "github";
  const parsedRepo =
    typeof obj.repo === "string" ? parseForgeRepoInput(obj.repo, origin) : null;
  if (!parsedRepo) {
    return {
      error:
        "Publishing an OpenSorts project card requires a valid publicly accessible GitHub or GitLab repository.",
    };
  }
  if (obj.forgeVisibility === "private") {
    return {
      error:
        "Private repositories cannot be published as public OpenSorts cards. Link a verified publicly accessible repository first.",
    };
  }
  const homepage =
    typeof obj.homepage === "string" ? safeOfficialSiteUrl(obj.homepage) : null;

  // Reject private raw image URLs or data:/blob: URLs if explicitly passed
  if (typeof obj.coverUrl === "string" && obj.coverUrl.trim()) {
    if (/^(?:data:|blob:)/i.test(obj.coverUrl.trim())) {
      return {
        error:
          "Browser-local uploaded images cannot be publicly shared. Choose a public HTTPS image URL or share without a custom cover.",
      };
    }
  }
  const coverUrl = safePublicImage(obj.coverUrl, homepage ?? undefined);
  const coverCredit =
    coverUrl && typeof obj.coverCredit === "string"
      ? obj.coverCredit.trim().slice(0, 120) || null
      : null;

  const additionalImageUrls: string[] = [];
  if (Array.isArray(obj.additionalImageUrls)) {
    for (const item of obj.additionalImageUrls.slice(0, 6)) {
      const clean = safePublicImage(item, homepage ?? undefined);
      if (clean && !additionalImageUrls.includes(clean)) {
        additionalImageUrls.push(clean);
      }
    }
  }

  const category =
    typeof obj.category === "string" && obj.category.trim()
      ? obj.category.trim().slice(0, 80)
      : "Make Art & Design";
  const license =
    typeof obj.license === "string" && obj.license.trim()
      ? obj.license.trim().slice(0, 80)
      : null;

  return {
    card: {
      id,
      name,
      description,
      category,
      origin: parsedRepo.origin,
      repo: parsedRepo.repo,
      sourceUrl: parsedRepo.source,
      homepage,
      forgeVisibility: "public",
      coverUrl,
      coverCredit,
      additionalImageUrls,
      license,
      sharedAt: new Date().toISOString(),
    },
  };
}
