import { ImageResponse } from "next/og";
import { Buffer } from "node:buffer";
import { createElement, type ReactElement } from "react";
import logo from "../../../public/favicon.svg?raw";
import regular from "../fonts/Newsreader72pt-Medium.ttf?inline";
import italic from "../fonts/Newsreader72pt-MediumItalic.ttf?inline";
import { resolveShareFromQuery } from "../share-data";
import { checkSlidingRateLimit, clientRateKey } from "@/lib/http-guards";
import { shareImageRateLimitMax } from "@/lib/share-social";

type Style = React.CSSProperties;

function box(style: Style, ...children: React.ReactNode[]): ReactElement {
  return createElement("div", { style: { display: "flex", ...style } }, ...children);
}

async function getCover(url?: string | null) {
  if (!url?.startsWith("https://")) return null;
  try {
    const response = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(6000),
    });
    const type = response.headers.get("content-type")?.split(";")[0];
    if (!response.ok || !response.body || !type || !/^image\/(?:png|jpeg|gif)$/.test(type)) return null;
    const limit = 2 * 1024 * 1024;
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > limit) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    return "data:" + type + ";base64," + Buffer.concat(chunks).toString("base64");
  } catch {
    return null;
  }
}

function fontData(data: string): ArrayBuffer {
  return Uint8Array.from(atob(data.slice(data.indexOf(",") + 1)), (char) => char.charCodeAt(0)).buffer;
}

export async function GET(request: Request) {
  const rate = checkSlidingRateLimit(
    clientRateKey("share-image", request),
    shareImageRateLimitMax(request.headers.get("user-agent")),
  );
  if (!rate.allowed) {
    return new Response("Too many requests.", {
      status: 429,
      headers: { "Retry-After": String(rate.retryAfterSec) },
    });
  }
  const query = new URL(request.url).searchParams;
  const share = await resolveShareFromQuery({
    source: query.get("source") ?? undefined,
    cover: query.get("cover") ?? undefined,
  });
  if (!share) return new Response("Project not found.", { status: 404 });
  const cover = await getCover(share.cover);
  const green = "#63e6a3";
  const orange = "#e58d58";
  const text = (label: string, style: Style = {}) => createElement("span", { style }, label);
  const tag = (label: string, accent = false) => text(label, {
    color: accent ? orange : green,
    fontStyle: "italic",
  });
  const dash = () => text("-", { color: "#ffffff" });
  const rendered = new ImageResponse(
    box({
      width: "100%", height: "100%", background: "#101217", color: "#f5f2ed",
      alignItems: "center", justifyContent: "center", padding: 46, gap: 42,
      fontFamily: "Newsreader",
    },
      box({ width: cover ? 455 : "100%", flexDirection: "column", alignItems: "center", textAlign: "center" },
        text("Repo shared from", { fontSize: 24, color: "#b9b8c5" }),
        box({ width: 76, height: 76, marginTop: 16 }, createElement("img", { src: "data:image/svg+xml;base64," + btoa(logo), width: 76, height: 76 })),
        box({ fontSize: 75, marginTop: 8 }, text("Open"), text("Sorts", { color: orange, fontStyle: "italic" })),
        box({ fontSize: 24, gap: 8 }, tag("Discover"), dash(), tag("Brainstorm", true),
          dash(), tag("Export"), dash(), tag("Repeat", true)),
        text(share.name.slice(0, 75), { marginTop: 34, fontSize: 42, maxWidth: 680 }),
        share.description ? text(share.description.slice(0, 145), {
          fontSize: 23, marginTop: 10, maxWidth: 640, color: "#b9b8c5",
        }) : null,
      ),
      cover ? createElement("img", {
        src: cover, width: 608, height: 420,
        style: { objectFit: "contain", borderRadius: 18, background: "#171a21" },
      }) : null,
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Newsreader", data: fontData(regular), weight: 500, style: "normal" },
        { name: "Newsreader", data: fontData(italic), weight: 500, style: "italic" },
      ],
    },
  );
  const bytes = await rendered.arrayBuffer();
  return new Response(bytes, {
    status: 200,
    headers: {
      "Content-Type": "image/png",
      "Content-Length": String(bytes.byteLength),
      "Cache-Control": "public, max-age=604800",
    },
  });
}
