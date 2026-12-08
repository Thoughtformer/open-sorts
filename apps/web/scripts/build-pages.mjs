import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SKIP_CLIENT = new Set([".vite", ".assetsignore", "wrangler.json", ".dev.vars", "_headers"]);
const SKIP_SERVER = new Set([".vite", ".wrangler", "wrangler.json"]);
const PAGES_META_ENTRIES = new Set(["_worker.js", "_headers", "_routes.json", "_redirects"]);

// Mirrors worker/index.ts so static assets excluded from _worker.js receive
// the same baseline browser protections plus HSTS.
const STATIC_SECURITY_HEADERS = [
  "/*",
  "  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https:; media-src 'self' data: blob: https:; connect-src 'self' https: wss:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
  "  Strict-Transport-Security: max-age=31536000; includeSubDomains",
  "  X-Frame-Options: DENY",
  "  X-Content-Type-Options: nosniff",
  "  Referrer-Policy: strict-origin-when-cross-origin",
  "  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()",
].join("\n");

export function buildPagesBundle(webRoot) {
  const distDir = path.join(webRoot, "dist");
  const clientDir = path.join(distDir, "client");
  const serverDir = path.join(distDir, "server");
  const pagesDir = path.join(distDir, "pages");
  const workerDir = path.join(pagesDir, "_worker.js");

  if (!existsSync(clientDir) || !existsSync(path.join(serverDir, "index.js"))) {
    throw new Error("Missing dist/client or dist/server/index.js. Run `npm run build` first.");
  }

  rmSync(pagesDir, { recursive: true, force: true });
  mkdirSync(workerDir, { recursive: true });

  for (const entry of readdirSync(clientDir)) {
    if (SKIP_CLIENT.has(entry)) continue;
    cpSync(path.join(clientDir, entry), path.join(pagesDir, entry), { recursive: true });
  }

  for (const entry of readdirSync(serverDir)) {
    if (SKIP_SERVER.has(entry)) continue;
    cpSync(path.join(serverDir, entry), path.join(workerDir, entry), { recursive: true });
  }

  const clientHeadersPath = path.join(clientDir, "_headers");
  const existingHeaders = existsSync(clientHeadersPath)
    ? readFileSync(clientHeadersPath, "utf8").trim()
    : "";
  const combinedHeaders = existingHeaders
    ? `${STATIC_SECURITY_HEADERS}\n\n${existingHeaders}\n`
    : `${STATIC_SECURITY_HEADERS}\n`;
  writeFileSync(path.join(pagesDir, "_headers"), combinedHeaders, "utf8");

  const exclude = new Set(["/_next/static/*"]);
  for (const entry of readdirSync(pagesDir)) {
    if (PAGES_META_ENTRIES.has(entry) || entry === "_next") continue;
    const fullPath = path.join(pagesDir, entry);
    exclude.add(statSync(fullPath).isDirectory() ? `/${entry}/*` : `/${entry}`);
  }

  const routes = {
    version: 1,
    include: ["/*"],
    exclude: [...exclude].sort(),
  };

  writeFileSync(path.join(pagesDir, "_routes.json"), `${JSON.stringify(routes, null, 2)}\n`, "utf8");
  return { pagesDir, routes, headers: combinedHeaders };
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  const webRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const { pagesDir, routes } = buildPagesBundle(webRoot);
  console.log(
    `Built Cloudflare Pages bundle at ${pagesDir} (${routes.exclude.length} static route exclusions).`,
  );
}
