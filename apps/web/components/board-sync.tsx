"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw, X } from "lucide-react";
import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";
import { ContextualTip } from "@/components/contextual-tip";
import type { ContextualTipId } from "@/lib/contextual-tips";
import {
  MAX_CREATIVE_PROJECTS,
  MAX_SYNC_WORKSPACE_BYTES,
  initialState,
  mergeWorkspaceStatesDetailed,
  prepareStateForCloudSync,
  readState,
  type WorkspaceState,
} from "@/lib/workspace";

type Options = {
  enabled: boolean;
  siteSignedIn: boolean;
  siteIdentity: string | null;
  chatGPT: boolean;
  managed: { url: string; key: string; providers: string[] } | null;
};
const deviceSyncKey = "open-sorts.sync.owner.v1";
const deviceHashKey = "open-sorts.sync.baseline.v1";
const baselineStateKey = "open-sorts.sync.baseline-state.v1";
const pausedKey = "open-sorts.sync.paused.v1";

function localValue(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function remember(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* storage may be blocked */ }
}

function saveBaselineState(owner: string, state: WorkspaceState | null) {
  try {
    if (!state) {
      localStorage.removeItem(baselineStateKey);
      return;
    }
    const prepared = prepareStateForCloudSync(state);
    localStorage.setItem(baselineStateKey, JSON.stringify({ owner, state: prepared }));
  } catch {
    /* storage may be full or blocked */
  }
}

function loadBaselineState(owner: string): WorkspaceState | null {
  try {
    const raw = localStorage.getItem(baselineStateKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { owner?: string; state?: unknown };
    if (parsed?.owner !== owner || !parsed.state) return null;
    const checked = readState(JSON.stringify(parsed.state));
    return checked.recovered ? null : checked.state;
  } catch {
    return null;
  }
}

function utf8ByteLength(value: string) {
  return new TextEncoder().encode(value).byteLength;
}

async function fingerprint(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

type Snapshot = { revision: number; board: WorkspaceState | null; error?: string };

type ConflictState = Snapshot & {
  reason: string;
  conflictReasons: string[];
  canMerge: boolean;
  mergeError?: string;
};

function hasBoardData(board: WorkspaceState) {
  return !!(
    board.selected.length ||
    board.saved.length ||
    board.messages.length ||
    board.projects.length ||
    board.upvoted?.length ||
    board.creativeProjects?.length ||
    board.deletedCreativeProjects && Object.keys(board.deletedCreativeProjects).length ||
    board.connectedProjects?.length ||
    board.library?.folders.length ||
    board.board?.title ||
    board.board?.guidelines ||
    board.board?.preferences ||
    board.board?.parameters ||
    board.board?.goals?.length ||
    board.board?.milestones?.length ||
    board.board?.requestedResearch?.length
  );
}

export function BoardSync({
  board,
  onRestore,
  open,
  onClose,
  onSyncMeta,
  syncTipDismissed = true,
  onDismissTip,
}: {
  board: WorkspaceState;
  onRestore: (board: WorkspaceState) => void;
  open: boolean;
  onClose: () => void;
  onSyncMeta?: (meta: {
    signedIn: boolean;
    hasConflict: boolean;
    busy: boolean;
    chatGPT: boolean;
  }) => void;
  syncTipDismissed?: boolean;
  onDismissTip?: (id: ContextualTipId) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [options, setOptions] = useState<Options | null>(null);
  const [client, setClient] = useState<SupabaseClient | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncPaused, setSyncPaused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [email, setEmail] = useState("");
  const [revision, setRevision] = useState<number | null>(null);
  const [conflict, setConflict] = useState<ConflictState | null>(null);
  const running = useRef(false);
  const saved = useRef("");
  const failed = useRef("");
  const baselineRef = useRef<WorkspaceState | null>(null);
  const preparedBoard = prepareStateForCloudSync(board);
  const current = JSON.stringify(preparedBoard);
  const owner = options?.managed && !authReady
    ? null
    : session ? `managed:${session.user.id}` : options?.siteIdentity ? `sites:${options.siteIdentity}` : null;
  const ownerRef = useRef(owner);
  const autoChecked = useRef<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/sync-options", { signal: controller.signal })
      .then((response) => response.ok ? response.json() as Promise<Options> : null)
      .then(setOptions)
      .catch(() => { if (!controller.signal.aborted) setNotice("Sign-in options are unavailable."); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!options?.managed) return;
    let active = true;
    const auth = createClient(options.managed.url, options.managed.key, { auth: {
      flowType: "pkce", detectSessionInUrl: true, storageKey: "opensorts-managed-auth",
    } });
    queueMicrotask(() => {
      if (active) setClient(auth);
    });
    const listener = auth.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setAuthReady(true);
    });
    return () => {
      active = false;
      listener.data.subscription.unsubscribe();
    };
  }, [options]);

  useEffect(() => {
    let active = true;
    ownerRef.current = owner;
    autoChecked.current = null;
    saved.current = "";
    failed.current = "";
    baselineRef.current = owner ? loadBaselineState(owner) : null;
    queueMicrotask(() => {
      if (!active) return;
      setSyncPaused(!!owner && localValue(pausedKey) === owner);
      setRevision(null);
      setConflict(null);
    });
    return () => {
      active = false;
    };
  }, [owner]);

  const buildConflictState = useCallback(
    (
      localBoard: WorkspaceState,
      cloudSnapshot: Snapshot,
      base: WorkspaceState | null,
      reason: string,
    ): ConflictState => {
      if (!cloudSnapshot.board) {
        return {
          ...cloudSnapshot,
          reason,
          conflictReasons: [],
          canMerge: false,
        };
      }
      const preview = mergeWorkspaceStatesDetailed(localBoard, cloudSnapshot.board, base);
      return {
        ...cloudSnapshot,
        reason,
        conflictReasons: preview.conflictReasons,
        canMerge: preview.ok,
        ...(preview.ok ? {} : { mergeError: preview.message }),
      };
    },
    [],
  );

  const transfer = useCallback(async (
    method: "GET" | "PUT" | "DELETE",
    expected?: number,
    optionsOverride?: { payloadOverride?: WorkspaceState; forceOverwrite?: boolean },
  ) => {
    if (!owner || running.current) return;
    const outboundBoard = optionsOverride?.payloadOverride
      ? prepareStateForCloudSync(optionsOverride.payloadOverride)
      : preparedBoard;
    const outboundJson = JSON.stringify(outboundBoard);

    if (method === "PUT") {
      if ((outboundBoard.creativeProjects?.length ?? 0) > MAX_CREATIVE_PROJECTS) {
        failed.current = outboundJson;
        setNotice(
          `This workspace exceeds ${MAX_CREATIVE_PROJECTS} saved Creative Projects. Export or delete one before syncing.`,
        );
        return;
      }
      const bytes = utf8ByteLength(outboundJson);
      if (bytes > MAX_SYNC_WORKSPACE_BYTES) {
        failed.current = outboundJson;
        setNotice(
          `This workspace (${Math.ceil(bytes / 1024)} KiB) exceeds the ${MAX_SYNC_WORKSPACE_BYTES / 1024} KiB cloud sync limit. Export a backup or trim notes before syncing.`,
        );
        return;
      }
    }

    running.current = true;
    setBusy(true);
    setNotice(method === "GET" ? "Checking cloud board…" : "Syncing board…");
    try {
      const headers = new Headers();
      if (session) headers.set("Authorization", `Bearer ${session.access_token}`);
      if (expected !== undefined) headers.set("If-Match", `"${expected}"`);
      if (method === "PUT") headers.set("Content-Type", "application/json");
      const response = await fetch("/api/workspace-sync", {
        method, headers, body: method === "PUT" ? outboundJson : undefined,
      });
      const result = await response.json() as Snapshot;
      if (ownerRef.current !== owner) return;

      const persistSynced = async (nextState: WorkspaceState | null, nextRevision: number) => {
        const serialized = nextState ? JSON.stringify(prepareStateForCloudSync(nextState)) : "";
        saved.current = serialized;
        baselineRef.current = nextState ? prepareStateForCloudSync(nextState) : null;
        setRevision(nextRevision);
        setConflict(null);
        remember(deviceSyncKey, owner);
        remember(pausedKey, "");
        setSyncPaused(false);
        saveBaselineState(owner, nextState);
        if (serialized) remember(deviceHashKey, await fingerprint(serialized));
      };

      const attemptCleanAutoMerge = async (
        localBoard: WorkspaceState,
        cloudSnapshot: Snapshot,
        base: WorkspaceState | null,
        conflictReason: string,
      ): Promise<boolean> => {
        if (!cloudSnapshot.board) {
          setConflict(buildConflictState(localBoard, cloudSnapshot, base, conflictReason));
          setNotice(conflictReason);
          return false;
        }
        const merged = mergeWorkspaceStatesDetailed(localBoard, cloudSnapshot.board, base);
        if (!merged.ok || merged.hasConflicts) {
          const nextConflict = buildConflictState(localBoard, cloudSnapshot, base, conflictReason);
          setConflict(nextConflict);
          setNotice(nextConflict.mergeError ?? conflictReason);
          return false;
        }

        const mergedPrepared = prepareStateForCloudSync(merged.state);
        const mergedJson = JSON.stringify(mergedPrepared);
        const cloudJson = JSON.stringify(prepareStateForCloudSync(cloudSnapshot.board));

        if (mergedJson === cloudJson) {
          onRestore(mergedPrepared);
          await persistSynced(mergedPrepared, cloudSnapshot.revision);
          setNotice("Synced with the latest cloud board.");
          return true;
        }

        const mergeHeaders = new Headers();
        if (session) mergeHeaders.set("Authorization", `Bearer ${session.access_token}`);
        mergeHeaders.set("If-Match", `"${cloudSnapshot.revision}"`);
        mergeHeaders.set("Content-Type", "application/json");

        const mergeResp = await fetch("/api/workspace-sync", {
          method: "PUT",
          headers: mergeHeaders,
          body: mergedJson,
        });
        const mergeResult = await mergeResp.json() as Snapshot;
        if (ownerRef.current !== owner) return false;
        if (mergeResp.status === 409) {
          const nextConflict = buildConflictState(
            localBoard,
            mergeResult,
            base,
            "The cloud board changed again while merging. Choose which copy to keep.",
          );
          setConflict(nextConflict);
          setNotice(nextConflict.mergeError ?? nextConflict.reason);
          return false;
        }
        if (!mergeResp.ok) {
          throw new Error(mergeResult.error ?? "Couldn’t upload the merged board.");
        }
        onRestore(mergedPrepared);
        await persistSynced(mergedPrepared, mergeResult.revision);
        setNotice("Merged concurrent changes with the cloud board.");
        return true;
      };

      if (response.status === 409) {
        const base = baselineRef.current ?? loadBaselineState(owner);
        if (!optionsOverride?.forceOverwrite && result.board) {
          await attemptCleanAutoMerge(
            outboundBoard,
            result,
            base,
            "The cloud board changed while this browser had offline or unsaved edits. Choose how to resolve it.",
          );
          return;
        }
        const nextConflict = buildConflictState(
          outboundBoard,
          result,
          base,
          "The cloud board changed. Choose which copy to keep.",
        );
        setConflict(nextConflict);
        setNotice(nextConflict.mergeError ?? nextConflict.reason);
        return;
      }

      if (!response.ok) throw new Error(result.error ?? "Couldn’t sync this board.");
      failed.current = "";
      if (method === "DELETE") {
        setRevision(null);
        setConflict(null);
        baselineRef.current = null;
        saveBaselineState(owner, null);
        remember(pausedKey, owner);
        setSyncPaused(true);
        setNotice("Cloud copy deleted. This browser keeps its board.");
      } else if (method === "GET") {
        const previousOwner = localValue(deviceSyncKey);
        const changedAccount = !!previousOwner && previousOwner !== owner && hasBoardData(board);
        const deletedElsewhere = !result.board && result.revision > 0 && result.revision !== revision;
        const persistedHash = localValue(deviceHashKey);
        const previouslySynced = previousOwner === owner && !!persistedHash &&
          persistedHash === await fingerprint(current);
        if (ownerRef.current !== owner) return;
        const cloudPreparedJson = result.board
          ? JSON.stringify(prepareStateForCloudSync(result.board))
          : "";
        const unsavedDifference = Boolean(
          result.board &&
          hasBoardData(board) &&
          cloudPreparedJson !== current &&
          saved.current !== current &&
          !previouslySynced,
        );

        if (changedAccount || deletedElsewhere) {
          const reason = changedAccount
            ? "This browser has a board from another account. Choose which copy to keep."
            : "The cloud copy was deleted. Your browser still has its local board.";
          setConflict(buildConflictState(preparedBoard, result, null, reason));
          setNotice(reason);
          return;
        }

        if (unsavedDifference && result.board) {
          const base = previousOwner === owner
            ? (baselineRef.current ?? loadBaselineState(owner))
            : null;
          if (base) {
            await attemptCleanAutoMerge(
              preparedBoard,
              result,
              base,
              "Your browser copy and cloud copy changed independently. Choose how to resolve them.",
            );
            return;
          }
          const nextConflict = buildConflictState(
            preparedBoard,
            result,
            null,
            "Your browser copy and cloud copy differ. Choose which copy to keep.",
          );
          setConflict(nextConflict);
          setNotice(nextConflict.mergeError ?? nextConflict.reason);
          return;
        }

        if (result.board) {
          const cloudPrepared = prepareStateForCloudSync(result.board);
          onRestore(cloudPrepared);
          await persistSynced(cloudPrepared, result.revision);
        } else {
          await persistSynced(null, result.revision);
        }
        setNotice("Sync is on for this browser.");
      } else {
        if (optionsOverride?.payloadOverride) {
          onRestore(outboundBoard);
        }
        await persistSynced(outboundBoard, result.revision);
        setNotice("Board synced.");
      }
    } catch (error) {
      if (method === "PUT") failed.current = outboundJson;
      setNotice(error instanceof Error ? error.message : "Couldn’t sync this board.");
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, [session, current, preparedBoard, board, onRestore, owner, revision, buildConflictState]);

  useEffect(() => {
    if (!options?.enabled || !owner || busy || syncPaused || autoChecked.current === owner ||
      localValue(pausedKey) === owner) return;
    autoChecked.current = owner;
    void transfer("GET");
  }, [options?.enabled, owner, transfer, busy, syncPaused]);

  useEffect(() => {
    if (revision === null || conflict || busy || syncPaused || current === saved.current ||
      current === failed.current || (!hasBoardData(board) && !saved.current)) return;
    const timer = window.setTimeout(() => void transfer("PUT", revision), 1200);
    return () => window.clearTimeout(timer);
  }, [board, current, revision, conflict, transfer, busy, syncPaused]);

  useEffect(() => {
    if (!owner || syncPaused || conflict) return;
    const refresh = () => {
      if (revision === null || saved.current === current) void transfer("GET");
      else void transfer("PUT", revision);
    };
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [owner, revision, conflict, current, transfer, syncPaused]);

  async function signIn(provider: "google" | "github") {
    const result = await client?.auth.signInWithOAuth({ provider, options: { redirectTo: location.origin + "/" } });
    if (result?.error) setNotice(result.error.message);
  }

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
    onSyncMeta?.({
      signedIn: Boolean(session || options?.siteSignedIn),
      hasConflict: Boolean(conflict),
      busy,
      chatGPT: Boolean(options?.chatGPT),
    });
  }, [session, options?.siteSignedIn, options?.chatGPT, conflict, busy, onSyncMeta]);

  return (
    <dialog
      ref={dialogRef}
      className="info-dialog sync-dialog"
      data-testid="sync-dialog"
      aria-labelledby="sync-dialog-title"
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
        aria-label="Close sync dialog"
        onClick={onClose}
      >
        <X size={20} aria-hidden="true" />
      </button>

      <span className="eyebrow">
        Optional cloud sync · Account-scoped
      </span>
      <h2 id="sync-dialog-title" className="sync-dialog-heading">
        <RefreshCw size={22} aria-hidden="true" />
        Sync across devices
      </h2>
      <p className="sync-dialog-lead">
        Your board syncs automatically when you are signed in. This browser always keeps a local copy, and private connected repositories stay scoped to your account.
      </p>
      {onDismissTip && (
        <ContextualTip
          id="sync-open"
          dismissed={syncTipDismissed}
          onDismiss={onDismissTip}
        />
      )}
      {options && !options.enabled && <p className="sync-dialog-note">Cloud sync isn’t enabled on this site yet.</p>}
      {options?.enabled && (session || options.siteSignedIn ? (
        <div className="workspace-export-actions">
          <button className="outline-button" type="button" disabled={!!conflict || busy} onClick={() =>
            void (revision !== null && current !== saved.current ? transfer("PUT", revision) : transfer("GET"))}>
            {syncPaused ? "Resume sync" : revision === null ? "Retry sync" : "Sync now"}
          </button>
          {revision !== null && <button className="ghost-button" type="button" disabled={!!conflict || busy} onClick={() => {
            if (window.confirm("Delete the cloud copy? This browser will keep its board.")) void transfer("DELETE", revision);
          }}>Delete cloud copy</button>}
          {session && <button className="ghost-button" type="button" onClick={() => void client?.auth.signOut()}>Sign out</button>}
        </div>
      ) : (
        <div className="workspace-export-actions">
          {options.chatGPT && <a href="/signin-with-chatgpt?return_to=%2F" className="outline-button">Continue with ChatGPT</a>}
          {client && options.managed?.providers.includes("google") && <button className="outline-button" type="button" onClick={() => void signIn("google")}>Continue with Google</button>}
          {client && options.managed?.providers.includes("github") && <button className="outline-button" type="button" onClick={() => void signIn("github")}>Continue with GitHub</button>}
          {client && options.managed?.providers.includes("email") && (
            <form className="sync-email-form" onSubmit={async (event) => {
              event.preventDefault();
              const { error } = await client.auth.signInWithOtp({
                email: email.trim(), options: { emailRedirectTo: location.origin + "/" },
              });
              setNotice(error ? error.message : "Check your email for a sign-in link.");
            }}>
              <label htmlFor="sync-email">Email address</label>{" "}
              <input id="sync-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" />
              <button type="submit" className="outline-button">Email a sign-in link</button>
            </form>
          )}
        </div>
      ))}
      {conflict && (
        <div
          className="sync-conflict-panel"
          data-testid="sync-conflict-panel"
          role="alert"
        >
          <p className="sync-conflict-reason">{conflict.reason}</p>
          {conflict.conflictReasons.length > 0 && (
            <ul className="sync-conflict-list">
              {conflict.conflictReasons.slice(0, 6).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
          {!conflict.canMerge && conflict.mergeError && (
            <p className="sync-conflict-warning">{conflict.mergeError}</p>
          )}
          <div className="workspace-export-actions sync-conflict-actions">
            <button
              className="outline-button"
              type="button"
              disabled={busy}
              onClick={() => {
                const next = conflict.board
                  ? prepareStateForCloudSync(conflict.board)
                  : initialState;
                const serialized = JSON.stringify(next);
                onRestore(next);
                saved.current = conflict.board ? serialized : "";
                baselineRef.current = conflict.board ? next : null;
                setRevision(conflict.revision);
                setConflict(null);
                if (owner) {
                  remember(deviceSyncKey, owner);
                  saveBaselineState(owner, conflict.board ? next : null);
                  if (conflict.board) {
                    void fingerprint(serialized).then((hash) => remember(deviceHashKey, hash));
                  } else {
                    remember(pausedKey, owner);
                    setSyncPaused(true);
                  }
                }
                setNotice("Cloud copy loaded.");
              }}
            >
              Use cloud copy
            </button>
            <button
              className="outline-button"
              type="button"
              disabled={busy}
              onClick={() =>
                void transfer("PUT", conflict.revision, { forceOverwrite: true })
              }
            >
              Upload this browser copy
            </button>
            {conflict.board && (
              <button
                className="primary-button"
                type="button"
                disabled={busy || !conflict.canMerge}
                title={
                  !conflict.canMerge
                    ? conflict.mergeError ?? "Merging both copies exceeds workspace limits."
                    : undefined
                }
                onClick={() => {
                  const base = owner ? (baselineRef.current ?? loadBaselineState(owner)) : null;
                  const merged = mergeWorkspaceStatesDetailed(preparedBoard, conflict.board!, base);
                  if (!merged.ok) {
                    setNotice(merged.message ?? "Merged board exceeds workspace limits.");
                    return;
                  }
                  void transfer("PUT", conflict.revision, {
                    payloadOverride: merged.state,
                    forceOverwrite: true,
                  });
                }}
              >
                Merge both copies
              </button>
            )}
          </div>
        </div>
      )}
      {notice && <p className="sync-dialog-status" role="status">{notice}</p>}
    </dialog>
  );
}

