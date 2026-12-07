"use client";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { createLocalUuid } from "@/lib/id";
import { Download, ExternalLink, RotateCw, Save, Undo2 } from "lucide-react";
import {
  audioSynthDurations,
  audioSynthFilename,
  audioSynthInstruments,
  audioSynthOctaves,
  audioSynthRemixLimit,
  audioSynthStorageKey,
  canonicalAudioSynthFoundation,
  fetchAudioSynthFoundation,
  formatAudioSynthSummary,
  hasUnsavedAudioSynthChanges,
  instrumentLabels,
  readAudioSynthRemixes,
  renderAudioSynthHtml,
  resolveAudioSynthSwitch,
  sameAudioSynthConfig,
  upsertAudioSynthRemix,
  type AudioSynthConfig,
  type AudioSynthDuration,
  type AudioSynthFoundation,
  type AudioSynthInstrument,
  type AudioSynthOctave,
  type AudioSynthRemix,
} from "@/lib/audiosynth-remix";

type AudioSynthRemixProps = {
  visible: boolean;
  openRemixRequest?: { id: string; nonce: number } | null;
  openStudioNonce?: number;
  onRemixesChange?: (remixes: AudioSynthRemix[]) => void;
};

type PendingSwitch = {
  targetId: string;
  targetLabel: string;
};

export function AudioSynthRemixStudio({
  visible,
  openRemixRequest = null,
  openStudioNonce = 0,
  onRemixesChange,
}: AudioSynthRemixProps) {
  const [foundation, setFoundation] = useState<AudioSynthFoundation>(
    canonicalAudioSynthFoundation,
  );
  const [foundationLoaded, setFoundationLoaded] = useState(false);
  const [foundationError, setFoundationError] = useState("");
  const [config, setConfig] = useState<AudioSynthConfig>(
    canonicalAudioSynthFoundation.defaults,
  );
  const [history, setHistory] = useState<AudioSynthConfig[]>([]);
  const [previewHtml, setPreviewHtml] = useState("");
  const [renderedConfig, setRenderedConfig] = useState<AudioSynthConfig | null>(
    null,
  );
  const [rendering, setRendering] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const [status, setStatus] = useState("");
  const [remixStatus, setRemixStatus] = useState("");
  const [remixes, setRemixes] = useState<AudioSynthRemix[]>([]);
  const [activeId, setActiveId] = useState("");
  const [name, setName] = useState("");
  const [storageReady, setStorageReady] = useState(false);
  const [pendingSwitch, setPendingSwitch] = useState<PendingSwitch | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const detailsRef = useRef<HTMLDetailsElement>(null);
  const keepEditingRef = useRef<HTMLButtonElement>(null);
  const librarySelectRef = useRef<HTMLSelectElement>(null);
  const onRemixesChangeRef = useRef(onRemixesChange);
  const renderAbortRef = useRef<AbortController | null>(null);
  const lastOpenNonce = useRef(0);
  const lastStudioNonce = useRef(0);

  useEffect(() => {
    onRemixesChangeRef.current = onRemixesChange;
  }, [onRemixesChange]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const loaded = readAudioSynthRemixes(
          localStorage.getItem(audioSynthStorageKey),
        );
        setRemixes(loaded);
        onRemixesChangeRef.current?.(loaded);
        setStorageReady(true);
      } catch {
        setRemixStatus(
          "Saved AudioSynth remixes couldn’t be read. You can still render and download an offline HTML copy.",
        );
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const activeRemix = activeId
    ? remixes.find((item) => item.id === activeId)
    : undefined;
  const isDirty = hasUnsavedAudioSynthChanges({
    activeRemix,
    defaults: foundation.defaults,
    name,
    config,
  });

  const renderPreview = useCallback(async (nextConfig: AudioSynthConfig) => {
    renderAbortRef.current?.abort();
    const controller = new AbortController();
    renderAbortRef.current = controller;
    setRendering(true);
    setPreviewError("");
    try {
      const html = await renderAudioSynthHtml(nextConfig, controller.signal);
      if (controller.signal.aborted) return;
      setPreviewHtml(html);
      setRenderedConfig(nextConfig);
    } catch (error) {
      if (controller.signal.aborted) return;
      setPreviewError(
        error instanceof Error
          ? error.message
          : "Couldn’t render the AudioSynth preview right now.",
      );
    } finally {
      if (!controller.signal.aborted) {
        setRendering(false);
      }
    }
  }, []);

  const loadFoundation = useCallback(async () => {
    setFoundationError("");
    try {
      const remote = await fetchAudioSynthFoundation();
      setFoundation(remote);
      setFoundationLoaded(true);
    } catch (error) {
      setFoundationError(
        error instanceof Error
          ? error.message
          : "AudioSynth foundation details couldn’t be loaded right now.",
      );
    }
  }, []);

  useEffect(() => {
    if (!visible || !isOpen) return;
    let active = true;
    if (!foundationLoaded && !foundationError) {
      queueMicrotask(() => {
        if (active) void loadFoundation();
      });
    }
    return () => {
      active = false;
    };
  }, [visible, isOpen, foundationLoaded, foundationError, loadFoundation]);

  useEffect(() => {
    if (!visible || !isOpen) return;
    if (
      renderedConfig &&
      sameAudioSynthConfig(renderedConfig, config) &&
      previewHtml
    ) {
      return;
    }
    let active = true;
    queueMicrotask(() => {
      if (active) void renderPreview(config);
    });
    return () => {
      active = false;
    };
  }, [visible, isOpen, config, renderedConfig, previewHtml, renderPreview]);

  useEffect(() => {
    return () => {
      renderAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (pendingSwitch) {
      keepEditingRef.current?.focus();
    }
  }, [pendingSwitch]);

  useEffect(() => {
    if (!openStudioNonce || openStudioNonce === lastStudioNonce.current) return;
    lastStudioNonce.current = openStudioNonce;
    let active = true;
    if (detailsRef.current) {
      detailsRef.current.open = true;
      detailsRef.current.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
    }
    queueMicrotask(() => {
      if (active) setIsOpen(true);
    });
    return () => {
      active = false;
    };
  }, [openStudioNonce]);

  const openRemix = useCallback(
    (id: string, list: AudioSynthRemix[] = remixes) => {
      const remix = list.find((item) => item.id === id);
      const nextConfig = remix?.config ?? foundation.defaults;
      setPendingSwitch(null);
      setActiveId(remix?.id ?? "");
      setName(remix?.name ?? "");
      setConfig(nextConfig);
      setHistory([]);
      setStatus("");
      setPreviewError("");
      setRemixStatus(
        remix ? `Opened ${remix.name}.` : "New AudioSynth remix started.",
      );
    },
    [remixes, foundation.defaults],
  );

  const requestOpenRemix = useCallback(
    (targetId: string, list: AudioSynthRemix[] = remixes) => {
      const decision = resolveAudioSynthSwitch({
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
          `Unsaved changes to ${activeRemix?.name || name.trim() || "this AudioSynth remix"}. Keep editing, or discard them to open ${decision.targetLabel}.`,
        );
        return;
      }
      openRemix(decision.targetId, list);
    },
    [activeId, activeRemix, isDirty, name, openRemix, remixes],
  );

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
      if (!active) return;
      setIsOpen(true);
      requestOpenRemix(remix.id, remixes);
    });
    return () => {
      active = false;
    };
  }, [openRemixRequest, remixes, requestOpenRemix]);

  function updateConfig(patch: Partial<AudioSynthConfig>) {
    const next: AudioSynthConfig = { ...config, ...patch };
    if (sameAudioSynthConfig(next, config)) return;
    setHistory((prev) => [...prev, config]);
    setConfig(next);
    setStatus(`Updated to ${formatAudioSynthSummary(next)}.`);
  }

  function undo() {
    const previous = history.at(-1);
    if (!previous) return;
    setConfig(previous);
    setHistory((prev) => prev.slice(0, -1));
    setStatus(`Restored ${formatAudioSynthSummary(previous)}.`);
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

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = name.trim();
    if (!title) {
      setRemixStatus("Enter a name for your AudioSynth remix.");
      return;
    }
    let currentList = remixes;
    try {
      const latest = localStorage.getItem(audioSynthStorageKey);
      if (latest !== null) currentList = readAudioSynthRemixes(latest);
    } catch {
      /* Keep in-memory list when storage cannot be re-read cleanly. */
    }
    const remix: AudioSynthRemix = {
      id: activeId || createLocalUuid(),
      foundationId: "audiosynth",
      name: title,
      config,
      repo: foundation.repo,
      sourceUrl: foundation.sourceUrl,
      revision: foundation.revision,
      license: foundation.license,
      updatedAt: new Date().toISOString(),
    };
    const result = upsertAudioSynthRemix(currentList, remix, audioSynthRemixLimit);
    if (!result.ok) {
      setRemixStatus(
        "This browser already has 20 AudioSynth remixes. Open one to update it, or download an offline HTML copy.",
      );
      return;
    }
    try {
      localStorage.setItem(audioSynthStorageKey, JSON.stringify(result.remixes));
      setRemixes(result.remixes);
      onRemixesChangeRef.current?.(result.remixes);
      setActiveId(remix.id);
      setName(title);
      setPendingSwitch(null);
      setRemixStatus(`Saved ${title} on this browser.`);
    } catch {
      setRemixStatus(
        "Couldn’t save in this browser. Download an offline HTML copy to keep your remix.",
      );
    }
  }

  async function download() {
    setDownloading(true);
    setPreviewError("");
    try {
      const html =
        previewHtml &&
        renderedConfig &&
        sameAudioSynthConfig(renderedConfig, config)
          ? previewHtml
          : await renderAudioSynthHtml(config);
      setPreviewHtml(html);
      setRenderedConfig(config);
      const title = name.trim() || `${foundation.name} ${config.instrument}`;
      const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = audioSynthFilename(title);
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setRemixStatus(
        "Downloaded a standalone offline HTML synthesizer containing the MIT upstream engine.",
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Couldn’t prepare the offline HTML download right now.";
      setPreviewError(message);
      setRemixStatus(message);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <details
      className="audiosynth-studio"
      ref={detailsRef}
      open={isOpen}
      onToggle={(event) => setIsOpen(event.currentTarget.open)}
    >
      <summary className="audiosynth-summary">
        <span className="audiosynth-summary-title">
          Remix {foundation.name} in your browser
        </span>
        <span className="audiosynth-badge">
          Real open-source remix · {foundation.license}
        </span>
      </summary>

      <div className="audiosynth-body">
        <div className="audiosynth-attribution">
          <p>
            Runs pinned {foundation.license} upstream code from{" "}
            <a
              href={foundation.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="audiosynth-source-link"
            >
              {foundation.repo}
              <ExternalLink size={13} aria-hidden="true" />
            </a>{" "}
            (<code title={foundation.revision}>{foundation.revision.slice(0, 10)}</code>)
            in an isolated browser sandbox with no access to your workspace or sign-in.
          </p>
          {foundationError && (
            <div className="audiosynth-error" role="status">
              <p>{foundationError}</p>
              <button
                type="button"
                className="audiosynth-btn-secondary"
                onClick={() => void loadFoundation()}
              >
                Retry foundation check
              </button>
            </div>
          )}
        </div>

        <section
          className="audiosynth-control-group"
          aria-label="AudioSynth instrument controls"
        >
          <div className="audiosynth-control-head">
            <h3 className="audiosynth-section-title">Sound controls</h3>
            <span className="audiosynth-current-summary">
              {formatAudioSynthSummary(config)}
            </span>
          </div>

          <div
            className="audiosynth-controls"
            role="group"
            aria-label="AudioSynth sound settings"
          >
            <label htmlFor="audiosynth-instrument">
              <span>Instrument</span>
              <select
                id="audiosynth-instrument"
                value={config.instrument}
                onChange={(event) =>
                  updateConfig({
                    instrument: event.target.value as AudioSynthInstrument,
                  })
                }
              >
                {audioSynthInstruments.map((inst) => (
                  <option key={inst} value={inst}>
                    {instrumentLabels[inst]}
                  </option>
                ))}
              </select>
            </label>

            <label htmlFor="audiosynth-octave">
              <span>Octave</span>
              <select
                id="audiosynth-octave"
                value={config.octave}
                onChange={(event) =>
                  updateConfig({
                    octave: Number(event.target.value) as AudioSynthOctave,
                  })
                }
              >
                {audioSynthOctaves.map((oct) => (
                  <option key={oct} value={oct}>
                    Octave {oct}
                    {oct === 3 ? " (Lower)" : oct === 4 ? " (Middle)" : " (Higher)"}
                  </option>
                ))}
              </select>
            </label>

            <label htmlFor="audiosynth-duration">
              <span>Note length</span>
              <select
                id="audiosynth-duration"
                value={config.duration}
                onChange={(event) =>
                  updateConfig({
                    duration: Number(event.target.value) as AudioSynthDuration,
                  })
                }
              >
                {audioSynthDurations.map((dur) => (
                  <option key={dur} value={dur}>
                    {dur}s
                    {dur === 1
                      ? " (Standard)"
                      : dur === 0.25
                        ? " (Short)"
                        : dur === 2
                          ? " (Sustained)"
                          : ""}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="audiosynth-toolbar">
            <div className="audiosynth-action-row">
              <button
                type="button"
                className="audiosynth-btn-secondary"
                onClick={undo}
                disabled={!history.length}
              >
                <Undo2 size={15} aria-hidden="true" />
                Undo
              </button>
              <button
                type="button"
                className="audiosynth-btn-secondary"
                onClick={() => void renderPreview(config)}
                disabled={rendering}
              >
                <RotateCw size={15} aria-hidden="true" />
                {rendering ? "Rendering preview…" : "Reload preview"}
              </button>
            </div>
            <p className="audiosynth-status-line" role="status">
              {status}
            </p>
          </div>
        </section>

        {previewError ? (
          <div className="audiosynth-error" role="alert">
            <p>{previewError}</p>
            <button
              type="button"
              className="audiosynth-btn-secondary"
              onClick={() => void renderPreview(config)}
            >
              Retry preview
            </button>
          </div>
        ) : null}

        <div className="audiosynth-preview-stage">
          <div className="audiosynth-preview-bar">
            <strong>Live sandboxed preview</strong>
            <span>{rendering ? "Updating preview…" : "Ready to play"}</span>
          </div>
          <div className="audiosynth-preview-wrap">
            {previewHtml ? (
              <iframe
                className="audiosynth-frame"
                title={`${name.trim() || foundation.name} isolated browser preview`}
                sandbox="allow-scripts"
                referrerPolicy="no-referrer"
                srcDoc={previewHtml}
              />
            ) : (
              <p className="audiosynth-loading" role="status">
                {rendering
                  ? "Building isolated AudioSynth preview…"
                  : "Open or reload to preview AudioSynth."}
              </p>
            )}
          </div>
        </div>

        <section
          className="audiosynth-library"
          aria-label="Your AudioSynth remixes"
        >
          <div className="audiosynth-library-row">
            <div className="audiosynth-field">
              <div className="audiosynth-field-head">
                <label htmlFor="audiosynth-remix-library">
                  Your saved AudioSynth remixes
                </label>
                {isDirty && (
                  <span className="audiosynth-unsaved-pill">Unsaved changes</span>
                )}
              </div>
              <select
                id="audiosynth-remix-library"
                ref={librarySelectRef}
                value={activeId}
                onChange={(event) => requestOpenRemix(event.target.value)}
              >
                <option value="">New AudioSynth remix</option>
                {remixes.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {pendingSwitch && isDirty && (
            <div
              className="audiosynth-unsaved-guard"
              role="region"
              aria-labelledby="audiosynth-unsaved-heading"
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.preventDefault();
                  keepEditing();
                }
              }}
            >
              <p id="audiosynth-unsaved-heading">
                <strong>You have unsaved changes.</strong> Keep editing your current
                AudioSynth remix, or discard them to open {pendingSwitch.targetLabel}?
              </p>
              <div className="audiosynth-unsaved-actions">
                <button
                  type="button"
                  className="audiosynth-btn-primary"
                  ref={keepEditingRef}
                  onClick={keepEditing}
                >
                  Keep editing
                </button>
                <button
                  type="button"
                  className="audiosynth-btn-danger"
                  onClick={discardAndOpen}
                >
                  Discard and open
                </button>
              </div>
            </div>
          )}

          <form className="audiosynth-save-form" onSubmit={save}>
            <div className="audiosynth-field audiosynth-name-field">
              <label htmlFor="audiosynth-remix-name">Remix name</label>
              <input
                id="audiosynth-remix-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Warm organ sketch"
                maxLength={80}
                required
              />
            </div>
            <div className="audiosynth-save-actions">
              <button
                type="submit"
                className="audiosynth-btn-primary"
                disabled={!storageReady}
              >
                <Save size={15} aria-hidden="true" />
                {activeId ? "Save changes" : "Save remix"}
              </button>
              <button
                type="button"
                className="audiosynth-btn-download"
                onClick={() => void download()}
                disabled={downloading}
              >
                <Download size={15} aria-hidden="true" />
                {downloading ? "Preparing HTML…" : "Download offline HTML"}
              </button>
            </div>
          </form>

          <p className="audiosynth-library-help">
            Save keeps this preset in your browser and Saved Projects. Download offline HTML
            exports a standalone file containing the MIT upstream engine and notice.
          </p>
          <p className="audiosynth-status-line" role="status">
            {remixStatus}
          </p>
        </section>
      </div>
    </details>
  );
}
