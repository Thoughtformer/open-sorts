"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { createLocalUuid } from "@/lib/id";
import {
  defaultLedColors, exportLedRemix, hasUnsavedRemixChanges, ledPalette,
  readRemixes, remixFilename, remixLimit, remixStorageKey, requestedLedColors,
  resolveRemixSwitch, sanitizeRemixSources, upsertRemix,
  type LedColor, type LedRemix, type RemixSource,
} from "@/lib/led-remix";

type LedPilotProps = {
  selectedSources?: RemixSource[];
  openRemixRequest?: { id: string; nonce: number } | null;
  onRemixesChange?: (remixes: LedRemix[]) => void;
};

type PendingSwitch = {
  targetId: string;
  targetLabel: string;
};

export function LedPilot({
  selectedSources = [],
  openRemixRequest = null,
  onRemixesChange,
}: LedPilotProps) {
  const [colors, setColors] = useState(defaultLedColors);
  const [history, setHistory] = useState<LedColor[][]>([]);
  const [prompt, setPrompt] = useState("");
  const [status, setStatus] = useState("");
  const [remixStatus, setRemixStatus] = useState("");
  const [lightMode, setLightMode] = useState<"off" | "steady" | "pulse">("off");
  const [remixes, setRemixes] = useState<LedRemix[]>([]);
  const [activeId, setActiveId] = useState("");
  const [name, setName] = useState("");
  const [remixSources, setRemixSources] = useState<RemixSource[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const [pendingSwitch, setPendingSwitch] = useState<PendingSwitch | null>(null);
  const [nameConflict, setNameConflict] = useState<LedRemix | null>(null);
  const [deletePending, setDeletePending] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const keepEditingRef = useRef<HTMLButtonElement>(null);
  const librarySelectRef = useRef<HTMLSelectElement>(null);
  const onRemixesChangeRef = useRef(onRemixesChange);
  const lastOpenNonce = useRef(0);

  useEffect(() => {
    onRemixesChangeRef.current = onRemixesChange;
  }, [onRemixesChange]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const loaded = readRemixes(localStorage.getItem(remixStorageKey));
        setRemixes(loaded);
        onRemixesChangeRef.current?.(loaded);
        setStorageReady(true);
      } catch {
        setRemixStatus("Saved remixes couldn’t be read. You can still download your remix.");
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const activeRemix = activeId
    ? remixes.find((item) => item.id === activeId)
    : undefined;
  const isDirty = hasUnsavedRemixChanges({
    activeRemix,
    name,
    colors,
    pendingPrompt: prompt,
  });
  const effectiveSources = sanitizeRemixSources(
    activeId ? remixSources : selectedSources,
  );

  function openRemix(id: string, list: LedRemix[] = remixes) {
    const remix = list.find((item) => item.id === id);
    setPendingSwitch(null);
    setNameConflict(null);
    setDeletePending(false);
    setActiveId(remix?.id ?? "");
    setName(remix?.name ?? "");
    setColors(remix?.colors ?? defaultLedColors);
    setRemixSources(remix?.sources ?? []);
    setHistory([]);
    setPrompt("");
    setStatus("");
    setLightMode("off");
    setRemixStatus(remix ? `Opened ${remix.name}.` : "New remix started.");
  }

  function requestOpenRemix(targetId: string, list: LedRemix[] = remixes) {
    const decision = resolveRemixSwitch({
      activeId,
      targetId,
      isDirty,
      remixes: list,
    });
    if (decision.action === "missing") return;
    if (decision.action === "stay") {
      setPendingSwitch(null);
      if (decision.dirty) {
        const currentLabel = activeRemix?.name || name.trim() || "your remix";
        setRemixStatus(`Continuing your unsaved changes to ${currentLabel}.`);
      } else if (activeRemix) {
        setRemixStatus(`Opened ${activeRemix.name}.`);
      }
      return;
    }
    if (decision.action === "confirm") {
      setPendingSwitch({
        targetId: decision.targetId,
        targetLabel: decision.targetLabel,
      });
      setRemixStatus(
        `Unsaved changes to ${activeRemix?.name || name.trim() || "this remix"}. Keep editing, or discard them to open ${decision.targetLabel}.`,
      );
      return;
    }
    openRemix(decision.targetId, list);
  }

  function keepEditing() {
    setPendingSwitch(null);
    setRemixStatus("Kept your unsaved changes.");
    librarySelectRef.current?.focus();
  }

  function discardAndOpen() {
    if (!pendingSwitch) return;
    openRemix(pendingSwitch.targetId, remixes);
  }

  useEffect(() => {
    if (pendingSwitch) {
      keepEditingRef.current?.focus();
    }
  }, [pendingSwitch]);

  useEffect(() => {
    if (!openRemixRequest || openRemixRequest.nonce === lastOpenNonce.current) return;
    lastOpenNonce.current = openRemixRequest.nonce;
    const remix = remixes.find((item) => item.id === openRemixRequest.id);
    if (!remix) return;
    let active = true;
    if (detailsRef.current) {
      detailsRef.current.open = true;
      detailsRef.current.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
    }
    queueMicrotask(() => {
      if (active) requestOpenRemix(remix.id, remixes);
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openRemixRequest, remixes, activeId, isDirty]);

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const requested = requestedLedColors(prompt);
    if (requested.length < 1 || requested.length > 2) {
      setStatus("Choose one or two of the listed colors.");
      return;
    }
    if (requested.join() === colors.join()) {
      setStatus("Those colors are already in the preview.");
      return;
    }
    setHistory([...history, colors]);
    setColors(requested);
    setStatus("Preview updated.");
    setPrompt("");
  }

  function undo() {
    const previous = history.at(-1);
    if (!previous) return;
    setColors(previous);
    setHistory(history.slice(0, -1));
    setStatus("Previous colors restored.");
  }

  function saveRemix(overwriteId?: string) {
    const title = name.trim();
    if (!title) {
      setRemixStatus("Enter a name for your remix.");
      return;
    }
    let currentList = remixes;
    try {
      const latest = localStorage.getItem(remixStorageKey);
      if (latest !== null) currentList = readRemixes(latest);
    } catch {
      /* Keep in-memory list when storage cannot be re-read cleanly. */
    }
    const conflicts = currentList.filter((item) =>
      item.id !== activeId && item.name.toLowerCase() === title.toLowerCase(),
    );
    const conflict = conflicts.find((item) => item.id === overwriteId)
      ?? (title === activeRemix?.name ? undefined : conflicts[0]);
    if (conflict && conflict.id !== overwriteId) {
      setNameConflict(conflict);
      return;
    }
    const remix: LedRemix = {
      id: conflict?.id || activeId || createLocalUuid(),
      name: title,
      colors,
      ...(effectiveSources.length ? { sources: effectiveSources } : {}),
      updatedAt: new Date().toISOString(),
    };
    const result = upsertRemix(currentList, remix, remixLimit);
    if (!result.ok) {
      setRemixStatus("This browser already has 20 remixes. Open one to update it, or download your current remix.");
      return;
    }
    try {
      localStorage.setItem(remixStorageKey, JSON.stringify(result.remixes));
      setRemixes(result.remixes);
      onRemixesChangeRef.current?.(result.remixes);
      setActiveId(remix.id);
      setName(title);
      setNameConflict(null);
      setDeletePending(false);
      setRemixSources(remix.sources ?? []);
      setPendingSwitch(null);
      setRemixStatus(`Saved ${title} on this browser.`);
    } catch {
      setRemixStatus("Couldn’t save in this browser. Download your remix to keep it.");
    }
  }

  function deleteSavedRemix() {
    if (!activeRemix) return;
    try {
      const current = readRemixes(localStorage.getItem(remixStorageKey));
      const next = current.filter((item) => item.id !== activeRemix.id);
      localStorage.setItem(remixStorageKey, JSON.stringify(next));
      setRemixes(next);
      onRemixesChangeRef.current?.(next);
      setActiveId("");
      setRemixSources([]);
      setDeletePending(false);
      setNameConflict(null);
      setRemixStatus(`Deleted ${activeRemix.name}. The current preview is still available to save or download.`);
    } catch {
      setRemixStatus("Couldn’t delete the saved remix. Try again.");
    }
  }

  function download() {
    const title = name.trim() || "My LED remix";
    const url = URL.createObjectURL(
      new Blob([exportLedRemix(title, colors, effectiveSources)], { type: "text/html" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = remixFilename(title);
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setRemixStatus("Downloaded a standalone HTML remix.");
  }

  return (
    <details className="led-pilot" ref={detailsRef}>
      <summary>Try the LED simulator</summary>
      <p>
        OpenSorts-owned browser simulation (no upstream repository code is run or bundled).
        Uses a simulated pulse and only changes the colors you choose.
      </p>
      <div className={`led-pilot-strip led-pilot-${lightMode}`} aria-label={`Preview colors: ${colors.join(" and ")}`} role="img">
        {Array.from({ length: 16 }, (_, i) => (
          <span key={i}
            style={{ backgroundColor: ledPalette[colors[i % colors.length]], animationDelay: `${i % 2 * 0.12}s` }} />
        ))}
      </div>
      <div role="group" aria-label="Light preview mode">
        <button type="button" aria-pressed={lightMode === "off"} onClick={() => setLightMode("off")}>Off</button>
        <button type="button" aria-pressed={lightMode === "steady"} onClick={() => setLightMode("steady")}>Steady lights</button>
        <button type="button" aria-pressed={lightMode === "pulse"} onClick={() => setLightMode("pulse")}>Play demo pulse</button>
      </div>
      <form onSubmit={apply}>
        <label htmlFor="led-prompt">Change the colors</label>
        <p>Try “Make the bass pulses amber and teal.” Colors: {Object.keys(ledPalette).join(", ")}.</p>
        <input id="led-prompt" value={prompt} onChange={(event) => setPrompt(event.target.value)} maxLength={160} required />
        <button type="submit">Update preview</button>
        <button type="button" onClick={undo} disabled={!history.length}>Undo</button>
      </form>
      <p role="status">{status}</p>
      <div className="led-pilot-sources">
        <strong>Reference sources kept with this remix</strong>
        {effectiveSources.length ? (
          <ul>
            {effectiveSources.map((item) => (
              <li key={item.source}>
                <a href={item.source} target="_blank" rel="noopener noreferrer">{item.name}</a>
                <span>
                  {" · "}
                  {item.license ? `Reported license: ${item.license}` : "License not reviewed"}
                  {item.revision ? ` · Pinned ${item.revision.slice(0, 10)}` : ""}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p>None attached yet. Add a project such as WLED from Explore to keep its source link with your remix.</p>
        )}
      </div>
      <section className="led-remixes" aria-label="Your LED remixes">
        <label htmlFor="led-remix-library">Your saved remixes</label>
        <select
          id="led-remix-library"
          ref={librarySelectRef}
          value={activeId}
          onChange={(event) => requestOpenRemix(event.target.value)}
        >
          <option value="">New remix</option>
          {remixes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        {isDirty && (
          <p className="led-unsaved-note">Unsaved changes to this remix.</p>
        )}
        {pendingSwitch && isDirty && (
          <div
            className="led-unsaved-guard"
            role="region"
            aria-labelledby="led-unsaved-heading"
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                keepEditing();
              }
            }}
          >
            <p id="led-unsaved-heading">
              <strong>You have unsaved changes.</strong> Keep editing your current remix, or discard them to open{" "}
              {pendingSwitch.targetLabel}?
            </p>
            <div className="led-unsaved-actions">
              <button type="button" ref={keepEditingRef} onClick={keepEditing}>
                Keep editing
              </button>
              <button type="button" onClick={discardAndOpen}>
                Discard and open
              </button>
            </div>
          </div>
        )}
        <form onSubmit={(event) => { event.preventDefault(); saveRemix(); }}>
          <label htmlFor="led-remix-name">Remix name</label>
          <input id="led-remix-name" ref={nameRef} value={name} onChange={(event) => { setName(event.target.value); setNameConflict(null); }} maxLength={80} required />
          <button type="submit" disabled={!storageReady}>{activeId ? "Save changes" : "Save remix"}</button>
          <button type="button" onClick={download}>Download HTML</button>
          {activeRemix && <button type="button" onClick={() => { setNameConflict(null); setDeletePending(true); }}>Delete saved remix</button>}
        </form>
        {nameConflict && (
          <div className="led-unsaved-guard" role="region" aria-label="Remix name already used">
            <p role="status">A remix named <strong>{nameConflict.name}</strong> already exists. Overwrite it with this preview or choose another name.</p>
            <button type="button" onClick={() => { setNameConflict(null); nameRef.current?.focus(); }}>Change name</button>
            <button type="button" onClick={() => saveRemix(nameConflict.id)}>Overwrite saved remix</button>
          </div>
        )}
        {deletePending && activeRemix && (
          <div className="led-unsaved-guard" role="region" aria-label="Confirm remix deletion">
            <p role="status">Delete <strong>{activeRemix.name}</strong> from this browser?</p>
            <button type="button" onClick={() => setDeletePending(false)}>Cancel</button>
            <button type="button" onClick={deleteSavedRemix}>Delete remix</button>
          </div>
        )}
        <p>Saved remixes stay in this browser and appear in Saved Projects. Download a copy to keep or share.</p>
        <p role="status">{remixStatus}</p>
      </section>
    </details>
  );
}

