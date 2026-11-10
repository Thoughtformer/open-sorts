"use client";
import { useEffect, useState } from "react";
import type { Project } from "@/lib/catalog";
import { ProjectArt } from "./project-art";
export function ProjectVisual({ project }: { project: Project }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [project.thumbnail?.url]);
  return project.thumbnail && !failed ? (
    <>
      <img
        className="project-thumbnail"
        src={project.thumbnail.url}
        alt={`${project.name} preview from its project documentation`}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
      />
      <span className="visual-credit-label">From project docs</span>
    </>
  ) : (
    <>
      <ProjectArt kind={project.art} />
      <span className="visual-credit-label">Illustration</span>
    </>
  );
}
