import { licenseTemplates } from "./publish-license-templates.ts";

export type PublicationLicense = {
  spdx: string;
  revision: string;
  url: string;
  checkedAt: string;
};

type File = { path?: string; name?: string; type?: string; mode?: string };
const licenseName = /^(?:(?:licen[cs]es?|copying|copyright|unlicense|notice)(?:[._-][\w.-]+)?|[\w.-]+[-_.]licen[cs]e(?:\.[\w.-]+)?)$/i;
const safeFile = /^[\w.-]{1,149}$/;
const privateMessage = "Your project can still be kept privately.";

function normalize(text: string, id: string) {
  const normalized = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
  const body = ["MIT", "BSD-2-Clause", "BSD-3-Clause", "ISC"].includes(id)
    ? normalized.replace(/^(?:(?:MIT License|ISC License:|Copyright[ \t]+[^\n]+)[ \t]*\n[ \t\n]*)+/i, "")
    : normalized;
  return body.replace(/\s+/g, " ").trim();
}

export function matchPublicationLicense(text: string, forgeLabel?: string): string | null {
  const matches = Object.entries(licenseTemplates).filter(([id, template]) => {
    if (forgeLabel && forgeLabel !== id) return false;
    if (!forgeLabel && /^(?:A?GPL)-/.test(id)) return false;
    return normalize(text, id) === normalize(template, id);
  });
  return matches.length === 1 ? matches[0][0] : null;
}

class LicenseFetchError extends Error {
  readonly status: number;
  constructor(status: number) {
    super('License check fetch failed');
    this.status = status;
  }
}

async function bounded(response: Response, limit: number) {
  if (!response.ok) throw new LicenseFetchError(response.status);
  if (!response.body) throw new LicenseFetchError(502);
  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let text = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return text + decoder.decode();
      size += value.byteLength;
      if (size > limit) throw new LicenseFetchError(413);
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}

export async function verifyPublicationLicense(
  origin: "github" | "gitlab",
  repo: string,
  branch: string,
  fetcher: typeof fetch = fetch,
): Promise<{ ok: true; license: PublicationLicense } | { ok: false; error: string; status?: number }> {
  const github = origin === "github";
  const api = github
    ? "https://api.github.com/repos/" + repo
    : "https://gitlab.com/api/v4/projects/" + encodeURIComponent(repo);
  const request = (url: string) => fetcher(url, {
    redirect: "manual",
    signal: AbortSignal.timeout(6500),
    headers: { "User-Agent": "OpenSorts-PublishVerify/1.0" },
  });
  const deny = (message: string) => ({ ok: false as const, error: message + " " + privateMessage });
  if (!branch) return deny("The repository has no default branch to verify.");
  try {
    const commitUrl = api + (github ? "/commits/" : "/repository/commits/") + encodeURIComponent(branch);
    const commit = JSON.parse(await bounded(await request(commitUrl), 256 * 1024));
    const revision = github ? commit.sha : commit.id;
    if (typeof revision !== "string" || !/^[a-f0-9]{40}$/i.test(revision)) {
      return deny("The repository revision could not be verified.");
    }
    const treeSha = github ? commit.commit?.tree?.sha : revision;
    if (typeof treeSha !== "string" || !/^[a-f0-9]{40}$/i.test(treeSha)) {
      return deny("The repository tree could not be verified.");
    }
    const treeResponse = await request(api + (github
      ? "/git/trees/" + treeSha
      : "/repository/tree?per_page=100&ref=" + revision));
    const tree = JSON.parse(await bounded(treeResponse, 512 * 1024));
    const files: File[] = github ? tree.tree : tree;
    if (!Array.isArray(files) || (github ? tree.truncated !== false :
      files.length >= 100 || Boolean(treeResponse.headers.get("x-next-page")))) {
      return deny("The repository’s license files could not be checked completely.");
    }
    const candidates = files.filter((file) => typeof file.path === "string" && licenseName.test(file.path));
    const file = candidates[0];
    if (candidates.length !== 1 || file.type !== "blob" || file.mode === "120000" ||
      !file.path || !safeFile.test(file.path)) {
      return deny(candidates.length > 1
        ? "This repository has multiple license or notice files and needs review."
        : "We couldn’t verify a license file in the repository’s root.");
    }
    const path = encodeURIComponent(file.path);
    let content: string;
    let forgeLabel: string | undefined;
    if (github) {
      const detection = JSON.parse(await bounded(await request(api + "/license?ref=" + revision), 128 * 1024));
      if (detection.path !== file.path || typeof detection.license?.spdx_id !== "string") {
        return deny("GitHub’s license report does not match the pinned license file.");
      }
      forgeLabel = detection.license.spdx_id;
      content = await bounded(await request("https://raw.githubusercontent.com/" + repo + "/" + revision + "/" + path), 65_536);
    } else {
      content = await bounded(await request(api + "/repository/files/" + path + "/raw?ref=" + revision), 65_536);
    }
    const spdx = matchPublicationLicense(content, forgeLabel);
    if (!spdx) return deny("We couldn’t verify a supported open-source license from the pinned file.");
    const url = (github ? "https://github.com/" : "https://gitlab.com/") +
      repo + (github ? "/blob/" : "/-/blob/") + revision + "/" + path;
    return { ok: true, license: { spdx, revision, url, checkedAt: new Date().toISOString() } };
  } catch (error) {
    if (error instanceof LicenseFetchError && (error.status === 429 || error.status === 403)) {
      return { ...deny("The repository host is limiting access to license evidence. Try again later."), status: error.status === 429 ? 429 : 503 };
    }
    if (error instanceof LicenseFetchError && (error.status === 404 || error.status === 413)) {
      return deny("The pinned license evidence is missing or could not be fully read.");
    }
    return { ...deny("License verification is unavailable. Try again later."), status: 503 };
  }
}
