import { verifyPublicationLicense, type PublicationLicense } from "./publish-license.ts";
import { projectAuthor } from "./account-profile.ts";
import {
  sanitizeSharedCardPayload,
  type PublicSharedProjectCard,
} from "./shared-projects-server.ts";
import { createPrefixedId } from "./id.ts";

export type CommunityReview = {
  id: string;
  projectId: string;
  authorLabel: string;
  body: string;
  createdAt: string;
  updatedAt: string;
};

export type CommunityProjectCard = PublicSharedProjectCard & {
  upvoteCount: number;
  reviewCount: number;
  viewerUpvoted: boolean;
  isOwner?: boolean;
  author?: ReturnType<typeof projectAuthor>;
};

export type CommunityStore = {
  getCardOwner(id: string): Promise<string | null>;
  getCard(id: string): Promise<{ ownerId: string; card: PublicSharedProjectCard; author?: ReturnType<typeof projectAuthor> } | null>;
  listCards(limit?: number): Promise<{ ownerId: string; card: PublicSharedProjectCard; author?: ReturnType<typeof projectAuthor> }[]>;
  upsertCard(ownerId: string, card: PublicSharedProjectCard): Promise<void>;
  deleteCard(ownerId: string, id: string): Promise<boolean>;
  hasVote(projectId: string, voterId: string): Promise<boolean>;
  addVote(projectId: string, voterId: string, createdAt: string): Promise<void>;
  removeVote(projectId: string, voterId: string): Promise<void>;
  countVotes(projectId: string): Promise<number>;
  listReviews(projectId: string): Promise<CommunityReview[]>;
  countReviews(projectId: string): Promise<number>;
  countReviewsByAuthor(projectId: string, authorId: string): Promise<number>;
  addReview(
    projectId: string,
    authorId: string,
    review: CommunityReview,
  ): Promise<void>;
};

export type PublicRepoVerifier = (
  origin: "github" | "gitlab",
  repo: string,
) => Promise<{ ok: true; canonicalRepo: string; license: PublicationLicense } | { ok: false; error: string; status?: number }>;

/**
 * Verifies live that a GitHub or GitLab repository is publicly accessible right now
 * (using redirect: "manual" for Cloudflare Workers compatibility).
 */
export async function verifyPublicForgeRepository(
  origin: "github" | "gitlab",
  repo: string,
  fetcher: typeof fetch = fetch,
): Promise<{ ok: true; canonicalRepo: string; license: PublicationLicense } | { ok: false; error: string; status?: number }> {
  try {
    if (origin === "github") {
      const resp = await fetcher(`https://api.github.com/repos/${repo}`, {
        headers: {
          Accept: "application/vnd.github+json",
          "User-Agent": "OpenSorts-PublishVerify/1.0",
        },
        redirect: "manual",
        signal: AbortSignal.timeout(7000),
      });
      if (resp.status >= 300 && resp.status < 400) {
        return {
          ok: false,
          error:
            "That GitHub repository redirected. Link its current public owner/repo URL directly before publishing.",
        };
      }
      if (resp.status === 404 || resp.status === 401) {
        return {
          ok: false,
          error:
            "This GitHub repository could not be verified as publicly accessible. Only verified public repositories can be published.",
        };
      }
      if (!resp.ok) {
        return {
          ok: false,
          status: resp.status === 429 ? 429 : 503,
          error: `Could not verify public GitHub access right now (HTTP ${resp.status}). Try again shortly.`,
        };
      }
      const data = (await resp.json()) as { private?: boolean; full_name?: string; default_branch?: string };
      if (data.private !== false) {
        return {
          ok: false,
          error:
            "Private repositories cannot be published as public OpenSorts cards.",
        };
      }
      const canonicalRepo = data.full_name || repo;
      if (!/^[\w.-]+\/[\w.-]+$/.test(canonicalRepo)) {
        return { ok: false, error: "The canonical repository could not be verified." };
      }
      const result = await verifyPublicationLicense(origin, canonicalRepo, data.default_branch ?? "", fetcher);
      return result.ok ? { ...result, canonicalRepo } : result;
    }

    const resp = await fetcher(
      `https://gitlab.com/api/v4/projects/${encodeURIComponent(repo)}`,
      {
        headers: { "User-Agent": "OpenSorts-PublishVerify/1.0" },
        redirect: "manual",
        signal: AbortSignal.timeout(7000),
      },
    );
    if (resp.status >= 300 && resp.status < 400) {
      return {
        ok: false,
        error:
          "That GitLab project redirected. Link its current public URL directly before publishing.",
      };
    }
    if (resp.status === 404 || resp.status === 401 || resp.status === 403) {
      return {
        ok: false,
        error:
          "This GitLab project could not be verified as publicly accessible.",
      };
    }
    if (!resp.ok) {
      return {
        ok: false,
        error: `Could not verify public GitLab access right now (HTTP ${resp.status}).`,
      };
    }
    const data = (await resp.json()) as {
      visibility?: string;
      path_with_namespace?: string;
      default_branch?: string;
    };
    if (data.visibility !== "public") {
      return {
        ok: false,
        error:
          "Private or internal GitLab projects cannot be published as public OpenSorts cards.",
      };
    }
    const canonicalRepo = data.path_with_namespace || repo;
    if (!/^[\w.-]+(?:\/[\w.-]+)+$/.test(canonicalRepo)) {
      return { ok: false, error: "The canonical repository could not be verified." };
    }
    const result = await verifyPublicationLicense(origin, canonicalRepo, data.default_branch ?? "", fetcher);
    return result.ok ? { ...result, canonicalRepo } : result;
  } catch {
    return {
      ok: false,
      error:
        "Could not reach the repository host to verify public access. Try again shortly.",
    };
  }
}

export async function publishCommunityProject(
  store: CommunityStore,
  ownerId: string | null,
  rawPayload: unknown,
  verifyPublicRepo: PublicRepoVerifier = verifyPublicForgeRepository,
): Promise<{ status: number; card?: PublicSharedProjectCard; error?: string }> {
  if (!ownerId) {
    return {
      status: 401,
      error: "Sign in to publish an OpenSorts project card.",
    };
  }
  const sanitized = sanitizeSharedCardPayload(rawPayload);
  if ("error" in sanitized) {
    return { status: 400, error: sanitized.error };
  }
  const { card } = sanitized;

  const existingOwner = await store.getCardOwner(card.id);
  if (existingOwner && existingOwner !== ownerId) {
    return { status: 403, error: "You do not own this published project card." };
  }

  const verification = await verifyPublicRepo(card.origin, card.repo);
  if (!verification.ok) {
    return { status: verification.status ?? 400, error: verification.error };
  }

  const canonicalRepo = verification.canonicalRepo;
  const verifiedCard: PublicSharedProjectCard = {
    ...card,
    repo: canonicalRepo,
    license: verification.license.spdx,
    licenseEvidence: verification.license,
    sourceUrl: `https://${card.origin === "gitlab" ? "gitlab.com" : "github.com"}/${canonicalRepo}`,
  };

  await store.upsertCard(ownerId, verifiedCard);
  return { status: 200, card: verifiedCard };
}

export async function unpublishCommunityProject(
  store: CommunityStore,
  ownerId: string | null,
  projectId: string,
): Promise<{ status: number; deleted?: boolean; error?: string }> {
  if (!ownerId) {
    return { status: 401, error: "Sign in to unpublish this project card." };
  }
  if (!projectId.trim()) {
    return { status: 400, error: "A project card ID is required." };
  }
  const existingOwner = await store.getCardOwner(projectId);
  if (!existingOwner) {
    return { status: 404, error: "Published project card not found." };
  }
  if (existingOwner !== ownerId) {
    return { status: 403, error: "You do not own this published project card." };
  }
  await store.deleteCard(ownerId, projectId);
  return { status: 200, deleted: true };
}

export async function toggleCommunityUpvote(
  store: CommunityStore,
  voterId: string | null,
  projectId: string,
): Promise<{
  status: number;
  upvoted?: boolean;
  upvoteCount?: number;
  error?: string;
}> {
  if (!voterId) {
    return {
      status: 401,
      error: "Sign in to upvote published projects (one upvote per account).",
    };
  }
  const existing = await store.getCard(projectId);
  if (!existing) {
    return { status: 404, error: "Published project card not found." };
  }
  const already = await store.hasVote(projectId, voterId);
  if (already) {
    await store.removeVote(projectId, voterId);
  } else {
    await store.addVote(projectId, voterId, new Date().toISOString());
  }
  const upvoteCount = await store.countVotes(projectId);
  return { status: 200, upvoted: !already, upvoteCount };
}

export const MAX_REVIEWS_PER_AUTHOR = 3;

export async function submitCommunityReview(
  store: CommunityStore,
  authorId: string | null,
  authorLabel: string,
  projectId: string,
  rawBody: unknown,
): Promise<{ status: number; review?: CommunityReview; error?: string }> {
  if (!authorId) {
    return {
      status: 401,
      error: "Sign in to submit a review on a published project.",
    };
  }
  const existing = await store.getCard(projectId);
  if (!existing) {
    return { status: 404, error: "Published project card not found." };
  }
  const body = typeof rawBody === "string" ? rawBody.trim() : "";
  if ((await store.countReviewsByAuthor(projectId, authorId)) >= MAX_REVIEWS_PER_AUTHOR) {
    return {
      status: 429,
      error: `You have reached the limit of ${MAX_REVIEWS_PER_AUTHOR} reviews on this project.`,
    };
  }
  if (body.length < 5) {
    return {
      status: 400,
      error: "Write at least 5 characters for your review.",
    };
  }
  if (body.length > 1500) {
    return {
      status: 400,
      error: "Reviews can be up to 1,500 characters.",
    };
  }
  const cleanLabel =
    authorLabel.trim().replace(/\s+/g, " ").slice(0, 60) || "Signed-in member";
  const now = new Date().toISOString();
  const review: CommunityReview = {
    id: createPrefixedId("rev", 12),
    projectId,
    authorLabel: cleanLabel,
    body,
    createdAt: now,
    updatedAt: now,
  };
  await store.addReview(projectId, authorId, review);
  return { status: 201, review };
}

export async function listPublishedCommunityProjects(
  store: CommunityStore,
  viewerId: string | null,
  limit = 60,
): Promise<CommunityProjectCard[]> {
  const rows = await store.listCards(limit);
  return Promise.all(
    rows.map(async ({ ownerId, card, author }) => {
      const [upvoteCount, reviewCount, viewerUpvoted] = await Promise.all([
        store.countVotes(card.id),
        store.countReviews(card.id),
        viewerId ? store.hasVote(card.id, viewerId) : Promise.resolve(false),
      ]);
      return {
        ...card,
        ...(author ? { author } : {}),
        upvoteCount,
        reviewCount,
        viewerUpvoted,
        ...(viewerId ? { isOwner: ownerId === viewerId } : {}),
      };
    }),
  );
}

export async function getCommunityProjectDetails(
  store: CommunityStore,
  projectId: string,
  viewerId: string | null,
): Promise<{
  status: number;
  card?: CommunityProjectCard;
  reviews?: CommunityReview[];
  error?: string;
}> {
  const row = await store.getCard(projectId);
  if (!row) {
    return { status: 404, error: "Published project card not found." };
  }
  const [upvoteCount, reviews, viewerUpvoted] = await Promise.all([
    store.countVotes(projectId),
    store.listReviews(projectId),
    viewerId ? store.hasVote(projectId, viewerId) : Promise.resolve(false),
  ]);
  return {
    status: 200,
    card: {
      ...row.card,
      ...(row.author ? { author: row.author } : {}),
      upvoteCount,
      reviewCount: reviews.length,
      viewerUpvoted,
      ...(viewerId ? { isOwner: row.ownerId === viewerId } : {}),
    },
    reviews,
  };
}

/**
 * Cloudflare D1 implementation of CommunityStore.
 * Gracefully degrades count/review queries if 0005_community_votes_reviews.sql is not yet applied.
 */
export function publicationCutoff(now = Date.now()) {
  return new Date(now - 24 * 60 * 60 * 1000).toISOString();
}

/** Recheck one due card on public catalog access, with a shared D1 retry lease. */
export async function recheckDueCommunityProject(
  db: D1Database,
  id: string | null,
  verify: PublicRepoVerifier = verifyPublicForgeRepository,
) {
  const now = Date.now();
  const checkedBefore = publicationCutoff(now);
  const attemptUntil = now + 15 * 60 * 1000;
  const row = await db.prepare(
    `UPDATE shared_projects
     SET payload = json_set(payload, '$.licenseRetryAfter', ?)
     WHERE id = (
       SELECT id FROM shared_projects
       WHERE (? IS NULL OR id = ?)
         AND coalesce(json_extract(payload, '$.licenseEvidence.checkedAt'), '') <= ?
         AND coalesce(json_extract(payload, '$.licenseRetryAfter'), 0) <= ?
       ORDER BY coalesce(json_extract(payload, '$.licenseRetryAfter'), 0), shared_at DESC
       LIMIT 1
     )
     RETURNING id, owner_id, payload`,
  ).bind(attemptUntil, id, id, checkedBefore, now)
    .first<{ id: string; owner_id: string; payload: string }>();
  if (!row) return;
  const card = JSON.parse(row.payload) as PublicSharedProjectCard;
  const clean = sanitizeSharedCardPayload(card);
  if ("error" in clean) return;
  const result = await verify(clean.card.origin, clean.card.repo);
  if (!result.ok) return;
  const verifiedCard: PublicSharedProjectCard = {
    ...card,
    repo: result.canonicalRepo,
    sourceUrl: `https://${card.origin === "gitlab" ? "gitlab.com" : "github.com"}/${result.canonicalRepo}`,
    license: result.license.spdx,
    licenseEvidence: result.license,
  };
  // Do not revive an unpublished card or overwrite a concurrent owner update.
  await db.prepare(
    "UPDATE shared_projects SET payload = ? WHERE id = ? AND owner_id = ? AND payload = ?",
  ).bind(JSON.stringify(verifiedCard), row.id, row.owner_id, row.payload).run();
}
export function createD1CommunityStore(db: D1Database): CommunityStore {
  async function readCards(clause: string, values: (string | number)[]) {
    const select = "SELECT s.owner_id, s.payload";
    const table = "FROM shared_projects s";
    let rows;
    try {
      rows = await db.prepare(
        `${select}, p.payload AS profile ${table}
         LEFT JOIN account_profiles p ON p.owner_id = s.owner_id AND p.visibility = 'public' ${clause}`,
      ).bind(...values).all<{ owner_id: string; payload: string; profile?: string }>();
    } catch (error) {
      // Older previews may still be waiting for the profile migration.
      if (!String(error).includes("no such table: account_profiles")) throw error;
      rows = await db.prepare(
        `${select} ${table} ${clause}`,
      ).bind(...values).all<{ owner_id: string; payload: string; profile?: string }>();
    }
    return (rows.results ?? []).map((row) => {
      const card = JSON.parse(row.payload) as PublicSharedProjectCard;
      return { ownerId: row.owner_id, card, author: projectAuthor(row.profile, card.id) };
    });
  }

  return {
    async getCardOwner(id) {
      const row = await db
        .prepare("SELECT owner_id FROM shared_projects WHERE id = ?")
        .bind(id)
        .first<{ owner_id: string }>();
      return row?.owner_id ?? null;
    },
    async getCard(id) {
      const [row] = await readCards(
        "WHERE s.id = ? AND json_extract(s.payload, '$.licenseEvidence.checkedAt') > ?",
        [id, publicationCutoff()],
      );
      return row ?? null;
    },
    async listCards(limit = 60) {
      return readCards("WHERE json_extract(s.payload, '$.licenseEvidence.checkedAt') > ? ORDER BY s.shared_at DESC LIMIT ?", [publicationCutoff(), limit]);
    },
    async upsertCard(ownerId, card) {
      await db
        .prepare(
          `INSERT INTO shared_projects (id, owner_id, payload, shared_at)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, shared_at = excluded.shared_at
           WHERE owner_id = excluded.owner_id`,
        )
        .bind(card.id, ownerId, JSON.stringify(card), card.sharedAt)
        .run();
    },
    async deleteCard(ownerId, id) {
      const res = await db
        .prepare("DELETE FROM shared_projects WHERE id = ? AND owner_id = ?")
        .bind(id, ownerId)
        .run();
      // Clean up associated community votes and reviews if migration 0005 is applied
      try {
        await db
          .prepare("DELETE FROM shared_project_votes WHERE project_id = ?")
          .bind(id)
          .run();
        await db
          .prepare("DELETE FROM shared_project_reviews WHERE project_id = ?")
          .bind(id)
          .run();
      } catch {
        // 0005 migration optional until applied
      }
      return Boolean(res.meta?.changes);
    },
    async hasVote(projectId, voterId) {
      try {
        const row = await db
          .prepare(
            "SELECT 1 AS ok FROM shared_project_votes WHERE project_id = ? AND voter_id = ?",
          )
          .bind(projectId, voterId)
          .first<{ ok: number }>();
        return Boolean(row);
      } catch {
        return false;
      }
    },
    async addVote(projectId, voterId, createdAt) {
      await db
        .prepare(
          "INSERT OR IGNORE INTO shared_project_votes (project_id, voter_id, created_at) VALUES (?, ?, ?)",
        )
        .bind(projectId, voterId, createdAt)
        .run();
    },
    async removeVote(projectId, voterId) {
      await db
        .prepare(
          "DELETE FROM shared_project_votes WHERE project_id = ? AND voter_id = ?",
        )
        .bind(projectId, voterId)
        .run();
    },
    async countVotes(projectId) {
      try {
        const row = await db
          .prepare(
            "SELECT COUNT(*) AS cnt FROM shared_project_votes WHERE project_id = ?",
          )
          .bind(projectId)
          .first<{ cnt: number }>();
        return Number(row?.cnt ?? 0);
      } catch {
        return 0;
      }
    },
    async listReviews(projectId) {
      try {
        const rows = await db
          .prepare(
            "SELECT id, project_id, author_label, body, created_at, updated_at FROM shared_project_reviews WHERE project_id = ? ORDER BY created_at DESC LIMIT 50",
          )
          .bind(projectId)
          .all<{
            id: string;
            project_id: string;
            author_label: string;
            body: string;
            created_at: string;
            updated_at: string;
          }>();
        return (rows.results ?? []).map((r) => ({
          id: r.id,
          projectId: r.project_id,
          authorLabel: r.author_label,
          body: r.body,
          createdAt: r.created_at,
          updatedAt: r.updated_at,
        }));
      } catch {
        return [];
      }
    },
    async countReviews(projectId) {
      try {
        const row = await db
          .prepare(
            "SELECT COUNT(*) AS cnt FROM shared_project_reviews WHERE project_id = ?",
          )
          .bind(projectId)
          .first<{ cnt: number }>();
        return Number(row?.cnt ?? 0);
      } catch {
        return 0;
      }
    },
    async countReviewsByAuthor(projectId, authorId) {
      try {
        const row = await db
          .prepare(
            "SELECT COUNT(*) AS cnt FROM shared_project_reviews WHERE project_id = ? AND author_id = ?",
          )
          .bind(projectId, authorId)
          .first<{ cnt: number }>();
        return Number(row?.cnt ?? 0);
      } catch {
        return 0;
      }
    },
    async addReview(projectId, authorId, review) {
      await db
        .prepare(
          `INSERT INTO shared_project_reviews (id, project_id, author_id, author_label, body, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          review.id,
          projectId,
          authorId,
          review.authorLabel,
          review.body,
          review.createdAt,
          review.updatedAt,
        )
        .run();
    },
  };
}

/**
 * Deterministic in-memory CommunityStore for unit tests (ownership, deduped votes,
 * reviews, and unpublishing cleanup).
 */
export function createMemoryCommunityStore(): CommunityStore {
  const cards = new Map<string, { ownerId: string; card: PublicSharedProjectCard; author?: ReturnType<typeof projectAuthor> }>();
  const votes = new Map<string, Set<string>>();
  const reviews = new Map<string, CommunityReview[]>();
  const reviewAuthors = new Map<string, string[]>();

  return {
    async getCardOwner(id) {
      return cards.get(id)?.ownerId ?? null;
    },
    async getCard(id) {
      return cards.get(id) ?? null;
    },
    async listCards(limit = 60) {
      return [...cards.values()]
        .sort((a, b) => Date.parse(b.card.sharedAt) - Date.parse(a.card.sharedAt))
        .slice(0, limit);
    },
    async upsertCard(ownerId, card) {
      cards.set(card.id, { ownerId, card });
    },
    async deleteCard(ownerId, id) {
      const existing = cards.get(id);
      if (!existing || existing.ownerId !== ownerId) return false;
      cards.delete(id);
      votes.delete(id);
      reviews.delete(id);
      reviewAuthors.delete(id);
      return true;
    },
    async hasVote(projectId, voterId) {
      return Boolean(votes.get(projectId)?.has(voterId));
    },
    async addVote(projectId, voterId) {
      let set = votes.get(projectId);
      if (!set) {
        set = new Set();
        votes.set(projectId, set);
      }
      set.add(voterId);
    },
    async removeVote(projectId, voterId) {
      votes.get(projectId)?.delete(voterId);
    },
    async countVotes(projectId) {
      return votes.get(projectId)?.size ?? 0;
    },
    async listReviews(projectId) {
      return [...(reviews.get(projectId) ?? [])];
    },
    async countReviews(projectId) {
      return reviews.get(projectId)?.length ?? 0;
    },
    async countReviewsByAuthor(projectId, authorId) {
      return reviewAuthors.get(projectId)?.filter((a) => a === authorId).length ?? 0;
    },
    async addReview(projectId, authorId, review) {
      const list = reviews.get(projectId) ?? [];
      reviews.set(projectId, [review, ...list]);
      reviewAuthors.set(projectId, [authorId, ...(reviewAuthors.get(projectId) ?? [])]);
    },
  };
}
