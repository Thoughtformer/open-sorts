"use client";

import { useEffect, useRef, useState } from "react";
import { Lock, User, X } from "lucide-react";
import type { AccountProfile } from "@/lib/account-profile";

type PublicProfileDialogProps = {
  projectId: string | null;
  fallbackName?: string;
  onClose: () => void;
};

export function PublicProfileDialog({
  projectId,
  fallbackName,
  onClose,
}: PublicProfileDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (projectId) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [projectId]);

  useEffect(() => {
    if (!projectId) return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setLoading(true);
      setProfile(null);
      setError("");
    });
    fetch(`/api/profile?projectId=${encodeURIComponent(projectId)}`)
      .then(async (res) => {
        if (!active) return;
        if (res.status === 404) {
          setError("This creator's profile is private.");
          return;
        }
        if (!res.ok) {
          setError("Could not load this creator's public profile right now.");
          return;
        }
        const data = (await res.json().catch(() => ({}))) as {
          profile?: AccountProfile;
        };
        if (data.profile && data.profile.visibility === "public") {
          setProfile(data.profile);
        } else {
          setError("This creator's profile is private.");
        }
      })
      .catch(() => {
        if (active) setError("Could not load this creator's public profile right now.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [projectId]);

  return (
    <dialog
      ref={dialogRef}
      className="info-dialog public-profile-dialog"
      aria-labelledby="public-profile-title"
      data-testid="public-profile-dialog"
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
        aria-label="Close public profile"
        onClick={onClose}
      >
        <X size={20} aria-hidden="true" />
      </button>

      {loading ? (
        <div className="public-profile-body">
          <h2 id="public-profile-title">{fallbackName || "Creator profile"}</h2>
          <p className="settings-desc">Loading public profile…</p>
        </div>
      ) : error || !profile ? (
        <div className="public-profile-body">
          <span className="eyebrow">
            Creator profile
          </span>
          <h2 id="public-profile-title">{fallbackName || "Private profile"}</h2>
          <p className="settings-desc">
            <Lock size={14} aria-hidden="true" style={{ verticalAlign: "middle", marginRight: 6 }} />
            {error || "This creator's profile is private."}
          </p>
        </div>
      ) : (
        <div className="public-profile-body">
          {(profile.backgroundUrl || profile.avatarUrl) && (
            <div
              className="account-preview-banner"
              style={
                profile.backgroundUrl
                  ? { backgroundImage: `url(${profile.backgroundUrl})` }
                  : undefined
              }
            >
              {profile.avatarUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={profile.avatarUrl}
                  alt={`${profile.displayName || "Creator"} avatar`}
                  className="account-preview-avatar"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="account-preview-avatar account-avatar-fallback" aria-hidden="true">
                  <User size={22} />
                </span>
              )}
            </div>
          )}
          <span className="eyebrow">
            Public profile
          </span>
          <h2 id="public-profile-title">
            {profile.displayName || fallbackName || "OpenSorts member"}
          </h2>
          {profile.bio && <p className="public-profile-bio">{profile.bio}</p>}
          {profile.about && (
            <div className="public-profile-about">
              <h3>About</h3>
              <p>{profile.about}</p>
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
