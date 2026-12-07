import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const webRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(webRoot, "dist");
const clientDir = path.join(distDir, "client");
const serverDir = path.join(distDir, "server");
const pagesDir = path.join(distDir, "pages");
const workerDir = path.join(pagesDir, "_worker.js");

if (!existsSync(clientDir) || !existsSync(path.join(serverDir, "index.js"))) {
  throw new Error("Missing dist/client or dist/server/index.js. Run `npm run build` first.");
}

const SKIP_CLIENT = new Set([".vite", ".assetsignore", "wrangler.json", ".dev.vars"]);
const SKIP_SERVER = new Set([".vite", ".wrangler", "wrangler.json"]);
const PAGES_META_ENTRIES = new Set(["_worker.js", "_headers", "_routes.json", "_redirects"]);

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
console.log(`Built Cloudflare Pages bundle at ${pagesDir} (${routes.exclude.length} static route exclusions).`);
