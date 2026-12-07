"use client";
import { useEffect, useState } from "react";
import type { Project } from "@/lib/catalog";
import { ProjectArt } from "./project-art";

type ProjectVisualProps = {
  project: Project;
  priority?: boolean;
  mode?: "card" | "detail";
};

export function ProjectVisual({
  project,
  priority = false,
  mode = "card",
}: ProjectVisualProps) {
  const [failed, setFailed] = useState(false);
  const [demoFailed, setDemoFailed] = useState(false);
  const [playingDemo, setPlayingDemo] = useState(false);
  const [prevThumbUrl, setPrevThumbUrl] = useState(project.thumbnail?.url);
  const [reduceMotion, setReduceMotion] = useState(false);

  if (prevThumbUrl !== project.thumbnail?.url) {
    setPrevThumbUrl(project.thumbnail?.url);
    if (failed) setFailed(false);
    if (demoFailed) setDemoFailed(false);
    if (playingDemo) setPlayingDemo(false);
  }

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setReduceMotion(mq.matches);
      if (mq.matches) setPlayingDemo(false);
    };
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, []);

  const thumb = project.thumbnail;
  const hasOptionalDemo = Boolean(thumb?.demoUrl && !demoFailed);
  const showDemo = Boolean(
    hasOptionalDemo && playingDemo && (!reduceMotion || mode === "detail"),
  );
  const pausedForMotion = Boolean(
    thumb?.animated && !hasOptionalDemo && reduceMotion && mode === "card",
  );

  if (thumb && !failed && !pausedForMotion) {
    const kind = thumb.kind ?? "screenshot";
    const defaultPrefix =
      kind === "header"
        ? "Project header"
        : kind === "media"
          ? "Project media"
          : "Screenshot";
    const label = showDemo
      ? (thumb.demoLabel ?? `Demo · ${project.repo}`)
      : (thumb.creditLabel ?? `${defaultPrefix} · ${project.repo}`);
    const activeSrc = showDemo && thumb.demoUrl ? thumb.demoUrl : thumb.url;
    const imgClass = [
      "project-thumbnail",
      mode === "detail"
        ? "is-detail"
        : kind === "header"
          ? "is-header"
          : "is-screenshot",
    ].join(" ");
    const creditClass =
      kind === "header"
        ? "visual-credit-label visual-credit-header"
        : "visual-credit-label visual-credit-verified";

    const canOfferDemoToggle =
      mode === "detail" && hasOptionalDemo;

    return (
      <>
        <img
          className={imgClass}
          src={activeSrc}
          alt={`${project.name} ${showDemo ? "workflow demo" : kind === "header" ? "project header" : kind === "media" ? "project media" : "interface screenshot"} from ${project.repo}`}
          loading={priority || showDemo ? "eager" : "lazy"}
          decoding="async"
          fetchPriority={priority ? "high" : "auto"}
          referrerPolicy="no-referrer"
          onError={() => {
            if (showDemo) {
              setDemoFailed(true);
              setPlayingDemo(false);
            } else {
              setFailed(true);
            }
          }}
        />
        {canOfferDemoToggle && (
          <button
            type="button"
            className="visual-demo-toggle"
            data-testid="visual-demo-toggle"
            aria-pressed={playingDemo}
            aria-label={
              playingDemo
                ? `Show static cover for ${project.name}`
                : `Play workflow demo for ${project.name}`
            }
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              setPlayingDemo((on) => !on);
            }}
          >
            {playingDemo ? "Show cover" : "Play demo"}
          </button>
        )}
        <span
          className={creditClass}
          title={`${label} (upstream project visual)`}
        >
          {label}
        </span>
      </>
    );
  }

  return (
    <>
      <ProjectArt kind={project.art} />
      <span
        className="visual-credit-label"
        title={
          pausedForMotion
            ? "Animated project preview paused for reduced motion; open card to inspect"
            : "Fallback category illustration; no verified upstream preview loaded"
        }
      >
        {pausedForMotion
          ? "Illustration · animation paused"
          : "Category illustration"}
      </span>
    </>
  );
}
