import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { pitch, resolveShare, type Props } from "./share-data";
import { SortMark } from "@/components/sort-mark";
import { exploreProjectHref } from "@/lib/share-links";
import { sharePermalinkPaths } from "@/lib/share-social";

// Vinext streams these tags into a hidden body node. Social crawlers that only
// read the first <head> are rewritten to /share/card (middleware.ts). Do not
// drop that HTML route in favor of generateMetadata alone.
export async function generateMetadata(props: Props): Promise<Metadata> {
  const share = await resolveShare(props);
  const title = share ? `${share.name} · OpenSorts` : "OpenSorts";
  const description = share?.description || pitch;
  const query = await props.searchParams;
  const requestHeaders = await headers();
  const host = requestHeaders.get("host");
  const protocol = requestHeaders.get("x-forwarded-proto") === "https" ? "https" : "http";
  const params = new URLSearchParams();
  if (typeof query.source === "string") params.set("source", query.source);
  if (typeof query.cover === "string") params.set("cover", query.cover);
  const origin = host && /^[\w.\-]+(?::\d{1,5})?$/.test(host) ? `${protocol}://${host}` : undefined;
  const permalink = share?.url ? sharePermalinkPaths(share.url) : null;
  const image = share && origin
    ? permalink
      ? `${origin}${permalink.imagePath}`
      : `${origin}/share/image?${params}`
    : undefined;
  const images = image ? [{ url: image, width: 1200, height: 630, alt: `${share?.name} shared from OpenSorts` }] : undefined;
  return {
    title,
    description,
    openGraph: { title, description, siteName: "OpenSorts", images },
    twitter: { card: images ? "summary_large_image" : "summary", title, description, images },
  };
}

export default async function SharePage(props: Props) {
  const share = await resolveShare(props);
  return (
    <main style={{ maxWidth: "42rem", margin: "0 auto", padding: "2rem 1rem", textAlign: "center" }}>
      <p>Repo shared from</p>
      <Link
        href={share ? exploreProjectHref(share.url) : "/"}
        aria-label={share ? `View ${share.name} on OpenSorts` : "OpenSorts home"}
        style={{ display: "inline-grid", justifyItems: "center", gap: ".5rem", color: "inherit" }}
      >
        <span style={{ display: "block", width: "4.5rem" }}><SortMark /></span>
        <strong className="splash-wordmark">Open<em style={{ color: "var(--accent, #e58d58)" }}>Sorts</em></strong>
      </Link>
      <p style={{ fontWeight: 700 }}>
        <em style={{ color: "#71ce9a" }}>Discover</em>
        <span style={{ color: "#fff" }}> - </span>
        <em style={{ color: "#e3a06f" }}>Brainstorm</em>
        <span style={{ color: "#fff" }}> - </span>
        <em style={{ color: "#71ce9a" }}>Export</em>
        <span style={{ color: "#fff" }}> - </span>
        <em style={{ color: "#e3a06f" }}>Repeat</em>
      </p>
      {share ? (
        <article style={{ marginTop: "2rem" }}>
          <h1>{share.name}</h1>
          {share.description && <p>{share.description}</p>}
          {share.cover && (
            <figure style={{ margin: "1rem 0" }}>
              {/* Project covers may be hosted by the original project. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={share.cover} alt={`Preview of ${share.name}`} referrerPolicy="no-referrer" style={{ maxWidth: "100%", maxHeight: "24rem", borderRadius: ".75rem", margin: "auto" }} />
              {share.credit && <figcaption><a href={share.credit}>Image source</a></figcaption>}
            </figure>
          )}
          <a href={share.url} rel="noreferrer">Open original repository ↗</a>
        </article>
      ) : <p>This project link is unavailable.</p>}
    </main>
  );
}
