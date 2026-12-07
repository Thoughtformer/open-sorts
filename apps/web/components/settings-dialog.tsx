"use client";

import { useEffect, useRef, useState } from "react";
import {
  Eye,
  Globe,
  Lock,
  Monitor,
  Moon,
  Palette,
  RefreshCw,
  Shield,
  Sun,
  User,
  X,
} from "lucide-react";
import {
  buildSubmissionAttribution,
  saveAccessibilityPrefs,
  saveLocalProfileSettings,
  validateSafeHttpsImageUrl,
  type AccessibilityPreferences,
  type UserProfileSettings,
} from "@/lib/profile-settings";

type SettingsTab = "theme" | "accessibility" | "privacy" | "account";

type SettingsDialogProps = {
  open: boolean;
  initialTab?: SettingsTab;
  signedIn: boolean;
  profile: UserProfileSettings;
  a11yPrefs: AccessibilityPreferences;
  onChangeProfile: (next: UserProfileSettings) => void;
  onChangeA11yPrefs: (next: AccessibilityPreferences) => void;
  onOpenSync: () => void;
  onResetTips: () => void;
  onReplayGuide: () => void;
  onClose: () => void;
};

type ThemeChoice = "light" | "dark" | "system";

function readThemeChoice(): ThemeChoice {
  try {
    const stored = localStorage.getItem("open-sorts.theme.v1");
    if (stored === "light" || stored === "dark") return stored;
    return "system";
  } catch {
    return "system";
  }
}

function applyThemeChoice(choice: ThemeChoice) {
  try {
    if (choice === "system") {
      localStorage.removeItem("open-sorts.theme.v1");
      const dark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
      document.documentElement.dataset.theme = dark ? "dark" : "light";
    } else {
      localStorage.setItem("open-sorts.theme.v1", choice);
      document.documentElement.dataset.theme = choice;
    }
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
}

function readManagedAccessToken(): string | null {
  try {
    const raw = localStorage.getItem("opensorts-managed-auth");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { access_token?: string };
    return typeof parsed?.access_token === "string" ? parsed.access_token : null;
  } catch {
    return null;
  }
}

export function SettingsDialog({
  open,
  initialTab = "theme",
  signedIn,
  profile,
  a11yPrefs,
  onChangeProfile,
  onChangeA11yPrefs,
  onOpenSync,
  onResetTips,
  onReplayGuide,
  onClose,
}: SettingsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [themeChoice, setThemeChoice] = useState<ThemeChoice>("system");

  // Account form draft state
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [bio, setBio] = useState(profile.bio);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl);
  const [backgroundUrl, setBackgroundUrl] = useState(profile.backgroundUrl);
  const [about, setAbout] = useState(profile.about);
  const [visibility, setVisibility] = useState<"private" | "public">(profile.visibility);
  const [accountError, setAccountError] = useState("");
  const [accountStatus, setAccountStatus] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setTab(initialTab);
      setThemeChoice(readThemeChoice());
      setDisplayName(profile.displayName);
      setBio(profile.bio);
      setAvatarUrl(profile.avatarUrl);
      setBackgroundUrl(profile.backgroundUrl);
      setAbout(profile.about);
      setVisibility(profile.visibility);
      setAccountError("");
      setAccountStatus("");
    });
    return () => {
      active = false;
    };
  }, [open, initialTab, profile]);

  async function handleSaveAccount(e: React.FormEvent) {
    e.preventDefault();
    setAccountError("");
    setAccountStatus("");

    if (visibility === "public" && !displayName.trim()) {
      setAccountError("Enter a display name for your public profile.");
      return;
    }

    const validAvatar = validateSafeHttpsImageUrl(avatarUrl);
    if (validAvatar === null) {
      setAccountError("Profile photo URL must be a valid public https:// image link (or leave empty).");
      return;
    }
    const validBg = validateSafeHttpsImageUrl(backgroundUrl);
    if (validBg === null) {
      setAccountError("Background URL must be a valid public https:// image link (or leave empty).");
      return;
    }

    const next = {
      displayName,
      bio,
      avatarUrl: validAvatar,
      backgroundUrl: validBg,
      about,
      visibility,
    };

    if (!signedIn) {
      onChangeProfile(saveLocalProfileSettings(next));
      setAccountStatus("Saved in this browser. Sign in to sync your profile to your account.");
      return;
    }

    setSavingProfile(true);
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      const token = readManagedAccessToken();
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers,
        body: JSON.stringify(next),
      });
      const data = (await res.json().catch(() => ({}))) as {
        profile?: UserProfileSettings;
        error?: string;
      };
      if (res.ok && data.profile) {
        const synced = data.profile;
        onChangeProfile(synced);
        setAccountStatus("Saved to your account profile.");
      } else {
        setAccountError(data.error || "Could not save your account profile. Its visibility has not changed.");
      }
    } catch {
      setAccountError("Could not confirm your profile update. Reopen settings to check its visibility.");
    } finally {
      setSavingProfile(false);
    }
  }

  const attributionPreview = buildSubmissionAttribution(
    {
      displayName,
      bio,
      avatarUrl: validateSafeHttpsImageUrl(avatarUrl) ?? "",
      backgroundUrl: validateSafeHttpsImageUrl(backgroundUrl) ?? "",
      about,
      visibility,
    },
    "owner/project",
  );

  const safeAvatarPreview = validateSafeHttpsImageUrl(avatarUrl);
  const safeBgPreview = validateSafeHttpsImageUrl(backgroundUrl);

  return (
    <dialog
      ref={dialogRef}
      className="info-dialog settings-dialog"
      aria-labelledby="settings-dialog-title"
      data-testid="settings-dialog"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <button
        type="button"
        className="dialog-close"
        aria-label="Close settings"
        onClick={onClose}
      >
        <X size={20} aria-hidden="true" />
      </button>

      <div className="settings-head">
        <span className="eyebrow">
          Preferences
        </span>
        <h2 id="settings-dialog-title">Settings</h2>
      </div>

      <div className="settings-tabs" role="tablist" aria-label="Settings sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "theme"}
          className={`settings-tab-btn ${tab === "theme" ? "is-active" : ""}`}
          data-testid="settings-tab-theme"
          onClick={() => setTab("theme")}
        >
          <Palette size={15} aria-hidden="true" />
          <span>Theme</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "accessibility"}
          className={`settings-tab-btn ${tab === "accessibility" ? "is-active" : ""}`}
          data-testid="settings-tab-accessibility"
          onClick={() => setTab("accessibility")}
        >
          <Eye size={15} aria-hidden="true" />
          <span>Accessibility</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "privacy"}
          className={`settings-tab-btn ${tab === "privacy" ? "is-active" : ""}`}
          data-testid="settings-tab-privacy"
          onClick={() => setTab("privacy")}
        >
          <Shield size={15} aria-hidden="true" />
          <span>Privacy</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "account"}
          className={`settings-tab-btn ${tab === "account" ? "is-active" : ""}`}
          data-testid="settings-tab-account"
          onClick={() => setTab("account")}
        >
          <User size={15} aria-hidden="true" />
          <span>Account</span>
        </button>
      </div>

      {tab === "theme" && (
        <div className="settings-panel" role="tabpanel" data-testid="settings-panel-theme">
          <p className="settings-desc">
            Choose how OpenSorts looks on this device. Your palette and typography stay consistent in both themes.
          </p>
          <div className="settings-choice-grid" role="group" aria-label="Color theme">
            {(
              [
                { id: "light", label: "Light", icon: Sun },
                { id: "dark", label: "Dark", icon: Moon },
                { id: "system", label: "System", icon: Monitor },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className={`settings-choice-card ${themeChoice === id ? "is-selected" : ""}`}
                aria-pressed={themeChoice === id}
                data-testid={`theme-choice-${id}`}
                onClick={() => {
                  setThemeChoice(id);
                  applyThemeChoice(id);
                }}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {tab === "accessibility" && (
        <div className="settings-panel" role="tabpanel" data-testid="settings-panel-accessibility">
          <div className="settings-field-group">
            <span className="settings-field-label">Motion</span>
            <div className="settings-choice-row" role="group" aria-label="Motion preference">
              <button
                type="button"
                className={`outline-button compact-btn ${a11yPrefs.motion === "system" ? "is-active-choice" : ""}`}
                aria-pressed={a11yPrefs.motion === "system"}
                onClick={() => {
                  const next = saveAccessibilityPrefs({ ...a11yPrefs, motion: "system" });
                  onChangeA11yPrefs(next);
                }}
              >
                Follow system
              </button>
              <button
                type="button"
                className={`outline-button compact-btn ${a11yPrefs.motion === "reduce" ? "is-active-choice" : ""}`}
                aria-pressed={a11yPrefs.motion === "reduce"}
                data-testid="a11y-reduce-motion-btn"
                onClick={() => {
                  const next = saveAccessibilityPrefs({ ...a11yPrefs, motion: "reduce" });
                  onChangeA11yPrefs(next);
                }}
              >
                Reduce motion
              </button>
            </div>
          </div>

          <div className="settings-field-group">
            <span className="settings-field-label">Text size comfort</span>
            <div className="settings-choice-row" role="group" aria-label="Text size">
              {(
                [
                  { id: "default", label: "Default" },
                  { id: "large", label: "Large" },
                  { id: "xlarge", label: "Extra large" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`outline-button compact-btn ${a11yPrefs.textScale === opt.id ? "is-active-choice" : ""}`}
                  aria-pressed={a11yPrefs.textScale === opt.id}
                  onClick={() => {
                    const next = saveAccessibilityPrefs({ ...a11yPrefs, textScale: opt.id });
                    onChangeA11yPrefs(next);
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <label className="check-label">
            <input
              type="checkbox"
              checked={a11yPrefs.highContrastFocus}
              onChange={(e) => {
                const next = saveAccessibilityPrefs({
                  ...a11yPrefs,
                  highContrastFocus: e.target.checked,
                });
                onChangeA11yPrefs(next);
              }}
            />
            <span>Extra-visible keyboard focus outline</span>
          </label>
        </div>
      )}

      {tab === "privacy" && (
        <div className="settings-panel" role="tabpanel" data-testid="settings-panel-privacy">
          <div className="settings-status-card">
            <strong>
              {signedIn
                ? "Private · Synced to your account"
                : "Private · Saved only on this device"}
            </strong>
            <p>
              Notes, boards, saved folders, and private repositories stay private by default. OpenSorts never changes repository visibility on GitHub or GitLab and never sends exports automatically.
            </p>
          </div>
          <div className="settings-action-row">
            <button
              type="button"
              className="outline-button compact-btn"
              onClick={() => {
                onClose();
                onOpenSync();
              }}
            >
              <RefreshCw size={15} aria-hidden="true" />
              Sync &amp; sign-in options
            </button>
            <button
              type="button"
              className="ghost-button compact-btn"
              onClick={() => {
                onResetTips();
                onClose();
              }}
            >
              Reset inline tips
            </button>
            <button
              type="button"
              className="ghost-button compact-btn"
              onClick={() => {
                onClose();
                onReplayGuide();
              }}
            >
              Replay quick guide
            </button>
          </div>
        </div>
      )}

      {tab === "account" && (
        <form
          className="settings-panel settings-account-form"
          role="tabpanel"
          data-testid="settings-panel-account"
          onSubmit={handleSaveAccount}
        >
          {(safeBgPreview || safeAvatarPreview) && (
            <div
              className="account-preview-banner"
              style={
                safeBgPreview
                  ? { backgroundImage: `url(${safeBgPreview})` }
                  : undefined
              }
            >
              {safeAvatarPreview && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={safeAvatarPreview}
                  alt="Profile photo preview"
                  className="account-preview-avatar"
                  referrerPolicy="no-referrer"
                />
              )}
            </div>
          )}

          <div className="settings-field-group">
            <span className="settings-field-label">Profile visibility</span>
            <div className="settings-choice-row" role="group" aria-label="Profile visibility">
              <button
                type="button"
                className={`outline-button compact-btn ${visibility === "private" ? "is-active-choice" : ""}`}
                aria-pressed={visibility === "private"}
                data-testid="profile-visibility-private"
                onClick={() => setVisibility("private")}
              >
                <Lock size={14} aria-hidden="true" />
                Private (default)
              </button>
              <button
                type="button"
                className={`outline-button compact-btn ${visibility === "public" ? "is-active-choice" : ""}`}
                aria-pressed={visibility === "public"}
                data-testid="profile-visibility-public"
                onClick={() => setVisibility("public")}
              >
                <Globe size={14} aria-hidden="true" />
                Public
              </button>
            </div>
            <small className="settings-hint" data-testid="profile-attribution-preview">
              Public project submissions: {attributionPreview.label}.
            </small>
          </div>

          <label className="settings-input-label">
            Display name
            <input
              type="text"
              value={displayName}
              maxLength={60}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Required when profile is Public"
              data-testid="profile-display-name"
            />
          </label>

          <label className="settings-input-label">
            Bio
            <textarea
              rows={2}
              value={bio}
              maxLength={500}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Short bio (shown only when profile is Public)"
              data-testid="profile-bio"
            />
          </label>

          <label className="settings-input-label">
            Profile photo URL
            <input
              type="url"
              value={avatarUrl}
              maxLength={2048}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://example.com/avatar.png"
              data-testid="profile-photo-url"
            />
          </label>

          <label className="settings-input-label">
            Background URL
            <input
              type="url"
              value={backgroundUrl}
              maxLength={2048}
              onChange={(e) => setBackgroundUrl(e.target.value)}
              placeholder="https://example.com/banner.jpg"
              data-testid="profile-background-url"
            />
          </label>

          <label className="settings-input-label">
            About
            <textarea
              rows={3}
              value={about}
              maxLength={1500}
              onChange={(e) => setAbout(e.target.value)}
              placeholder="What you build, tools you enjoy, or links you choose to share"
              data-testid="profile-about"
            />
          </label>

          {accountError && (
            <p className="board-name-error" role="alert">
              {accountError}
            </p>
          )}
          {accountStatus && (
            <p className="settings-status-note" role="status" data-testid="profile-save-status">
              {accountStatus}
            </p>
          )}

          <div className="settings-action-row">
            <button
              type="submit"
              className="primary-button compact-btn"
              disabled={savingProfile}
              data-testid="save-profile-btn"
            >
              {savingProfile ? "Saving…" : "Save profile"}
            </button>
            {!signedIn && (
              <button
                type="button"
                className="outline-button compact-btn"
                onClick={() => {
                  onClose();
                  onOpenSync();
                }}
              >
                Sign In to sync
              </button>
            )}
          </div>
        </form>
      )}
    </dialog>
  );
}
