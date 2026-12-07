import { env } from "cloudflare:workers";
import { ImportError, importForgeRepository } from "@/lib/connect-repo-server";
import { resolveCommunityActor } from "@/lib/community-auth";
import { service } from "@/lib/discovery-route";
import { DiscoveryError } from "@/lib/discovery-server";
import {
  checkSlidingRateLimit,
  clientRateKey,
  readBoundedJson,
} from "@/lib/http-guards";

function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function GET() {
  const githubAppConfigured = Boolean(env.OPENSORTS_GITHUB_APP_ID);
  const gitlabOAuthConfigured = Boolean(env.OPENSORTS_GITLAB_OAUTH_CLIENT_ID);
  const blockers: string[] = [];
  if (!githubAppConfigured) {
    blockers.push(
      "One-click private GitHub App OAuth is not configured on this deployment (requires OPENSORTS_GITHUB_APP_ID). Read-only fine-grained token import works now.",
    );
  }
  if (!gitlabOAuthConfigured) {
    blockers.push(
      "One-click private GitLab OAuth is not configured on this deployment (requires OPENSORTS_GITLAB_OAUTH_CLIENT_ID). Read-only token import works now.",
    );
  }
  return json({
    publicImportAvailable: true,
    privateTokenImportAvailable: true,
    privateOAuthConfigured: {
      github: githubAppConfigured,
      gitlab: gitlabOAuthConfigured,
    },
    blockers,
  });
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return json({ error: "Start this request from OpenSorts." }, 403);
  }
  const rate = checkSlidingRateLimit(clientRateKey("connect-repo", request), 20);
  if (!rate.allowed) {
    return Response.json(
      { error: "Too many repository import requests. Please wait a moment." },
      {
        status: 429,
        headers: {
          "Cache-Control": "private, no-store",
          "Retry-After": String(rate.retryAfterSec),
        },
      },
    );
  }
  try {
    const parsed = await readBoundedJson<{
      repoUrl?: string;
      forge?: "github" | "gitlab";
      privateToken?: string;
    }>(request, 16 * 1024);
    if (!parsed.ok) {
      return json({ error: parsed.error }, parsed.status);
    }
    const body = parsed.value;
    const repoUrl = typeof body.repoUrl === "string" ? body.repoUrl : "";
    const forge = body.forge === "gitlab" ? "gitlab" : "github";
    const privateToken =
      typeof body.privateToken === "string" ? body.privateToken.slice(0, 300) : "";

    // Public imports stay open. Anything that forwards a caller-supplied token
    // upstream requires a signed-in account, so this endpoint cannot be used as
    // an anonymous token-validity oracle.
    if (privateToken && !(await resolveCommunityActor(request))) {
      return json({ error: "Sign in to import a private repository." }, 401);
    }

    const imported = await importForgeRepository(repoUrl, {
      defaultOrigin: forge,
      privateToken: privateToken || undefined,
    });

    // For public GitHub repositories only, reuse existing commit-pinned evidence,
    // D1 caching, and quota handling. Never inspect or cache private repositories
    // in shared discovery infrastructure.
    let licensingCheck:
      | {
          evidence?: unknown;
          archived?: boolean;
          fork?: boolean;
          requestedRepo?: string;
          error?: string;
          status?: number;
          retryAt?: string;
        }
      | undefined;

    if (imported.origin === "github" && imported.forgeVisibility === "public") {
      try {
        const inspected = await service.inspect(imported.repo);
        licensingCheck = {
          evidence: inspected.evidence,
          ...(inspected.archived ? { archived: true } : {}),
          ...(inspected.fork ? { fork: true } : {}),
          ...(inspected.requestedRepo
            ? { requestedRepo: inspected.requestedRepo }
            : {}),
        };
      } catch (err) {
        if (err instanceof DiscoveryError) {
          licensingCheck = {
            error: err.message,
            status: err.status,
            ...(err.retryAt ? { retryAt: err.retryAt } : {}),
          };
        } else {
          licensingCheck = {
            error: "Automatic license inspection could not be completed right now.",
            status: 503,
          };
        }
      }
    }

    return json({ project: imported, ...(licensingCheck ? { licensingCheck } : {}) }, 200);
  } catch (error) {
    return json(
      {
        error:
          error instanceof ImportError
            ? error.message
            : "Could not import this repository right now.",
      },
      400,
    );
  }
}
