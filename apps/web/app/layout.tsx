import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://opensorts.pages.dev"),
  title: "OpenSorts — Discover and combine open-source foundations",
  description:
    "Describe an idea, discover public open-source software, inspect commit-pinned license evidence, and combine foundations in one workspace.",
  openGraph: {
    title: "OpenSorts — Discover and combine open-source foundations",
    description:
      "Describe an idea, discover public open-source software, inspect commit-pinned license evidence, and combine foundations in one workspace.",
    type: "website",
    siteName: "OpenSorts",
    url: "/",
  },
  twitter: {
    card: "summary",
    title: "OpenSorts — Discover and combine open-source foundations",
    description:
      "Describe an idea, discover public open-source software, inspect commit-pinned license evidence, and combine foundations in one workspace.",
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    shortcut: "/favicon.svg",
    apple: "/favicon.svg",
  },
};

const introCoverInitScript = `
(function() {
  if (location.pathname !== "/") return;
  var root = document.documentElement;
  var replay = new URLSearchParams(location.search).get("intro") === "replay";
  var openProject = Boolean(new URLSearchParams(location.search).get("project"));
  var reduced = Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var seen = false;
  try {
    seen = localStorage.getItem("opensorts-intro-seen") === "1";
  } catch (e) {
    seen = false;
  }
  if (replay || (!openProject && !seen && !reduced)) {
    root.dataset.introCover = "active";
    window.__osIntroCoverTimer = setTimeout(function() {
      delete root.dataset.introCover;
    }, 3000);
  }
})();
`;

const themeInitScript = `
(function(){
  try {
    var saved = localStorage.getItem("open-sorts.theme");
    var theme = saved === "light" || saved === "dark" ? saved : "dark";
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  } catch (e) {
    document.documentElement.dataset.theme = "dark";
    document.documentElement.style.colorScheme = "dark";
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <style>{`html[data-intro-cover="active"]{overflow:hidden}html[data-intro-cover="active"]::before{content:"";position:fixed;inset:0;background:#000;z-index:990}html[data-intro-cover="active"] .app-shell{visibility:hidden!important}`}</style>
        <noscript>
          <style>{`html[data-intro-cover="active"]::before{display:none!important}html[data-intro-cover="active"] .app-shell{visibility:visible!important}`}</style>
        </noscript>
        <script dangerouslySetInnerHTML={{ __html: introCoverInitScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400;1,6..72,500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
