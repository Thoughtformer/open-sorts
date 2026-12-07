export type AccountProfile = {
  displayName: string;
  bio: string;
  avatarUrl: string;
  backgroundUrl: string;
  about: string;
  visibility: "private" | "public";
};

export const emptyAccountProfile: AccountProfile = {
  displayName: "",
  bio: "",
  avatarUrl: "",
  backgroundUrl: "",
  about: "",
  visibility: "private",
};

function imageUrl(value: unknown): string | null {
  if (value === undefined || value === "") return "";
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      !url.username && !url.password && !url.port &&
      url.hostname.includes(".") &&
      !/^[\d.]+$/.test(url.hostname) &&
      !/\.(?:localhost|local|internal)\.?$/i.test(url.hostname)
      ? url.href
      : null;
  } catch {
    return null;
  }
}

export function parseAccountProfile(value: unknown): AccountProfile | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const data = value as Record<string, unknown>;
  if (data.visibility !== "private" && data.visibility !== "public") return null;
  const avatarUrl = imageUrl(data.avatarUrl);
  const backgroundUrl = imageUrl(data.backgroundUrl);
  if (avatarUrl === null || backgroundUrl === null) return null;

  return {
    displayName: typeof data.displayName === "string" ? data.displayName.trim().slice(0, 60) : "",
    bio: typeof data.bio === "string" ? data.bio.trim().slice(0, 500) : "",
    about: typeof data.about === "string" ? data.about.trim().slice(0, 1500) : "",
    avatarUrl,
    backgroundUrl,
    visibility: data.visibility,
  };
}

export function publicAccountProfile(payload: string | null | undefined): AccountProfile | null {
  if (!payload) return null;
  const profile = parseAccountProfile(JSON.parse(payload));
  return profile?.visibility === "public" ? profile : null;
}

export function projectAuthor(payload: string | null | undefined, projectId: string) {
  const profile = publicAccountProfile(payload);
  if (!profile) return undefined;
  return {
    displayName: profile.displayName || "OpenSorts member",
    avatarUrl: profile.avatarUrl,
    profileUrl: "/api/profile?projectId=" + encodeURIComponent(projectId),
  };
}
