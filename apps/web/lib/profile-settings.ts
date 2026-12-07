import type { AccountProfile } from "./account-profile.ts";

export const profileSettingsStorageKey = "open-sorts.profile.v1";
export const accessibilityPrefsStorageKey = "open-sorts.a11y.v1";

export type ProfileVisibility = "private" | "public";

export type UserProfileSettings = AccountProfile;

export type AccessibilityPreferences = {
  motion: "system" | "reduce";
  textScale: "default" | "large" | "xlarge";
  highContrastFocus: boolean;
};

export type PublicSubmissionAttribution = {
  profileVisibility: ProfileVisibility;
  displayName?: string;
  avatarUrl?: string;
  bio?: string;
  label: string;
};

export const defaultProfileSettings: UserProfileSettings = {
  displayName: "",
  bio: "",
  avatarUrl: "",
  backgroundUrl: "",
  about: "",
  visibility: "private",
};

export const defaultAccessibilityPrefs: AccessibilityPreferences = {
  motion: "system",
  textScale: "default",
  highContrastFocus: false,
};

export function validateSafeHttpsImageUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (trimmed.length > 2048) return null;
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol !== "https:" ||
      parsed.username ||
      parsed.password ||
      parsed.port ||
      !parsed.hostname.includes(".") ||
      parsed.hostname === "localhost" ||
      /\.(?:localhost|local|internal)\.?$/i.test(parsed.hostname) ||
      /^[\d.]+$/.test(parsed.hostname)
    ) {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

export function sanitizeProfileSettings(
  input: Partial<UserProfileSettings> | null | undefined,
): UserProfileSettings {
  const raw = input ?? {};
  const safeAvatar =
    typeof raw.avatarUrl === "string"
      ? (validateSafeHttpsImageUrl(raw.avatarUrl) ?? "")
      : "";
  const safeBg =
    typeof raw.backgroundUrl === "string"
      ? (validateSafeHttpsImageUrl(raw.backgroundUrl) ?? "")
      : "";
  return {
    displayName:
      typeof raw.displayName === "string"
        ? raw.displayName.trim().slice(0, 60)
        : "",
    bio: typeof raw.bio === "string" ? raw.bio.trim().slice(0, 500) : "",
    avatarUrl: safeAvatar,
    backgroundUrl: safeBg,
    about: typeof raw.about === "string" ? raw.about.trim().slice(0, 1500) : "",
    visibility: raw.visibility === "public" ? "public" : "private",
  };
}

export function readLocalProfileSettings(): UserProfileSettings {
  try {
    const raw = localStorage.getItem(profileSettingsStorageKey);
    if (!raw) return { ...defaultProfileSettings };
    return sanitizeProfileSettings(JSON.parse(raw) as Partial<UserProfileSettings>);
  } catch {
    return { ...defaultProfileSettings };
  }
}

export function saveLocalProfileSettings(
  settings: UserProfileSettings,
): UserProfileSettings {
  const clean = sanitizeProfileSettings(settings);
  try {
    localStorage.setItem(profileSettingsStorageKey, JSON.stringify(clean));
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
  return clean;
}

/**
 * Computes public submission attribution strictly respecting the user's profile
 * privacy setting. Private profiles NEVER expose displayName, avatarUrl, or bio.
 */
export function buildSubmissionAttribution(
  profile: UserProfileSettings,
  repoSlug: string,
): PublicSubmissionAttribution {
  const clean = sanitizeProfileSettings(profile);
  if (clean.visibility !== "public") {
    return {
      profileVisibility: "private",
      label: `Private profile · attributed only to repository (${repoSlug})`,
    };
  }
  const name = clean.displayName || "OpenSorts member";
  return {
    profileVisibility: "public",
    displayName: name,
    ...(clean.avatarUrl ? { avatarUrl: clean.avatarUrl } : {}),
    ...(clean.bio ? { bio: clean.bio } : {}),
    label: `Public profile · attributed to ${name}`,
  };
}

export function readAccessibilityPrefs(): AccessibilityPreferences {
  try {
    const raw = localStorage.getItem(accessibilityPrefsStorageKey);
    if (!raw) return { ...defaultAccessibilityPrefs };
    const parsed = JSON.parse(raw) as Partial<AccessibilityPreferences>;
    return {
      motion: parsed.motion === "reduce" ? "reduce" : "system",
      textScale:
        parsed.textScale === "large" || parsed.textScale === "xlarge"
          ? parsed.textScale
          : "default",
      highContrastFocus: Boolean(parsed.highContrastFocus),
    };
  } catch {
    return { ...defaultAccessibilityPrefs };
  }
}

export function saveAccessibilityPrefs(
  prefs: AccessibilityPreferences,
): AccessibilityPreferences {
  const clean: AccessibilityPreferences = {
    motion: prefs.motion === "reduce" ? "reduce" : "system",
    textScale:
      prefs.textScale === "large" || prefs.textScale === "xlarge"
        ? prefs.textScale
        : "default",
    highContrastFocus: Boolean(prefs.highContrastFocus),
  };
  try {
    localStorage.setItem(accessibilityPrefsStorageKey, JSON.stringify(clean));
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
  return clean;
}

export function applyAccessibilityPrefsToDocument(
  prefs: AccessibilityPreferences,
): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (prefs.motion === "reduce") {
    root.setAttribute("data-a11y-motion", "reduce");
  } else {
    root.removeAttribute("data-a11y-motion");
  }
  if (prefs.textScale !== "default") {
    root.setAttribute("data-a11y-text", prefs.textScale);
  } else {
    root.removeAttribute("data-a11y-text");
  }
  if (prefs.highContrastFocus) {
    root.setAttribute("data-a11y-focus", "strong");
  } else {
    root.removeAttribute("data-a11y-focus");
  }
}
