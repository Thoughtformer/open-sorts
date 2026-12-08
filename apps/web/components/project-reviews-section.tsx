"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ExternalLink, MessageSquare, ThumbsUp } from "lucide-react";
import type { Project } from "@/lib/catalog";
import type { CommunityReview } from "@/lib/community-projects-server";

type ProjectReviewsSectionProps = {
  project: Project;
  publishedCardId?: string | null;
  initialUpvoteCount?: number;
  initialViewerUpvoted?: boolean;
  onVoteChange?: (
    projectId: string,
    upvoted: boolean,
    upvoteCount: number,
  ) => void;
};

function readManagedAccessToken(): string | null {
  try {
    const raw = localStorage.getItem("opensorts-managed-auth");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { access_token?: string };
    return typeof parsed?.access_token === "string" ? parsed.access_token : null;
  } catch {
    return null;
  }
}

export function ProjectReviewsSection({
  project,
  publishedCardId,
  initialUpvoteCount = 0,
  initialViewerUpvoted = false,
  onVoteChange,
}: ProjectReviewsSectionProps) {
  const isPublishedUserProject = Boolean(publishedCardId);
  const [reviews, setReviews] = useState<CommunityReview[]>([]);
  const [loading, setLoading] = useState(false);
  const [upvoteCount, setUpvoteCount] = useState(initialUpvoteCount);
  const [viewerUpvoted, setViewerUpvoted] = useState(initialViewerUpvoted);
  const [voteBusy, setVoteBusy] = useState(false);
  const [draft, setDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [availabilityNote, setAvailabilityNote] = useState("");

  const [prevCardKey, setPrevCardKey] = useState(
    `${publishedCardId ?? ""}:${initialUpvoteCount}:${initialViewerUpvoted}`,
  );
  const cardKey = `${publishedCardId ?? ""}:${initialUpvoteCount}:${initialViewerUpvoted}`;
  if (prevCardKey !== cardKey) {
    setPrevCardKey(cardKey);
    setReviews([]);
    setStatusMessage("");
    setAvailabilityNote("");
    setUpvoteCount(initialUpvoteCount);
    setViewerUpvoted(initialViewerUpvoted);
  }

  useEffect(() => {
    if (!publishedCardId) return;

    let active = true;
    queueMicrotask(() => {
      if (active) setLoading(true);
    });
    const headers: Record<string, string> = {};
    const token = readManagedAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    fetch(`/api/shared-projects/reviews?id=${encodeURIComponent(publishedCardId)}`, {
      headers,
    })
      .then((resp) =>
        resp.json().then((data) => ({ ok: resp.ok, data })) as Promise<{
          ok: boolean;
          data: {
            reviews?: CommunityReview[];
            upvoteCount?: number;
            viewerUpvoted?: boolean;
            available?: boolean;
            reason?: string;
            error?: string;
          };
        }>,
      )
      .then(({ ok, data }) => {
        if (!active) return;
        if (Array.isArray(data.reviews)) setReviews(data.reviews);
        if (typeof data.upvoteCount === "number") setUpvoteCount(data.upvoteCount);
        if (typeof data.viewerUpvoted === "boolean") setViewerUpvoted(data.viewerUpvoted);
        if (!ok && data.error) setAvailabilityNote(data.error);
        else if (data.available === false && data.reason) {
          setAvailabilityNote(data.reason);
        }
      })
      .catch(() => {
        if (active) setAvailabilityNote("Could not load reviews right now.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [publishedCardId, initialUpvoteCount, initialViewerUpvoted]);

  async function handleCommunityUpvote() {
    if (!publishedCardId || voteBusy) return;
    setVoteBusy(true);
    setStatusMessage("");
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      const token = readManagedAccessToken();
      if (token) headers.Authorization = `Bearer ${token}`;
      const resp = await fetch("/api/shared-projects/vote", {
        method: "POST",
        headers,
        body: JSON.stringify({ projectId: publishedCardId }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        upvoted?: boolean;
        upvoteCount?: number;
        error?: string;
      };
      if (!resp.ok) {
        throw new Error(data.error || "Sign in to upvote published projects.");
      }
      if (typeof data.upvoted === "boolean") setViewerUpvoted(data.upvoted);
      if (typeof data.upvoteCount === "number") setUpvoteCount(data.upvoteCount);
      if (
        typeof data.upvoted === "boolean" &&
        typeof data.upvoteCount === "number"
      ) {
        onVoteChange?.(publishedCardId, data.upvoted, data.upvoteCount);
      }
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Could not record upvote right now.",
      );
    } finally {
      setVoteBusy(false);
    }
  }

  async function handleSubmitReview(event: FormEvent) {
    event.preventDefault();
    if (!publishedCardId || !draft.trim() || submitting) return;
    setSubmitting(true);
    setStatusMessage("");
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      const token = readManagedAccessToken();
      if (token) headers.Authorization = `Bearer ${token}`;
      const resp = await fetch("/api/shared-projects/reviews", {
        method: "POST",
        headers,
        body: JSON.stringify({
          projectId: publishedCardId,
          body: draft.trim(),
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        review?: CommunityReview;
        error?: string;
      };
      if (!resp.ok || !data.review) {
        throw new Error(data.error || "Sign in to submit a review.");
      }
      setReviews((prev) => [data.review!, ...prev]);
      setDraft("");
      setStatusMessage("Review posted.");
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Could not post your review right now.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const verifiedReviewsUrl = (() => {
    if (!project.verifiedReviewsUrl) return null;
    try {
      const u = new URL(project.verifiedReviewsUrl);
      if (u.protocol === "https:" && u.hostname.includes(".")) return u;
    } catch {
      return null;
    }
    return null;
  })();

  return (
    <section
      className="reviews-section"
      aria-label="View reviews"
      data-testid="view-reviews-section"
      data-project-kind={isPublishedUserProject ? "published-user" : "catalog"}
    >
      <div className="reviews-header">
        <div className="reviews-title">
          <MessageSquare size={16} aria-hidden="true" />
          <h3>View reviews</h3>
          {isPublishedUserProject && (
            <span className="checklist-count">{reviews.length}</span>
          )}
        </div>
        {isPublishedUserProject && (
          <button
            type="button"
            className={`outline-button compact-btn ${viewerUpvoted ? "is-upvoted-community" : ""}`}
            aria-pressed={viewerUpvoted}
            disabled={voteBusy}
            data-testid="community-upvote-btn"
            onClick={() => void handleCommunityUpvote()}
          >
            <ThumbsUp
              size={14}
              fill={viewerUpvoted ? "currentColor" : "none"}
              aria-hidden="true"
            />
            <span>
              {viewerUpvoted ? "Upvoted" : "Upvote"} ({upvoteCount})
            </span>
          </button>
        )}
      </div>

      {isPublishedUserProject ? (
        <div className="reviews-body">
          {availabilityNote && (
            <p className="reviews-muted" role="status">
              {availabilityNote}
            </p>
          )}
          {loading ? (
            <p className="reviews-muted">Loading reviews…</p>
          ) : reviews.length === 0 ? (
            <p className="reviews-empty" data-testid="reviews-empty-state">
              No reviews yet
            </p>
          ) : (
            <ul className="reviews-list" data-testid="reviews-list">
              {reviews.map((rev) => (
                <li key={rev.id} className="review-item">
                  <div className="review-meta">
                    <strong>{rev.authorLabel}</strong>
                    <time dateTime={rev.createdAt}>
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </time>
                  </div>
                  <p>{rev.body}</p>
                </li>
              ))}
            </ul>
          )}

          <form
            className="review-form"
            data-testid="community-review-form"
            onSubmit={handleSubmitReview}
          >
            <label>
              <span className="sr-only">Write a review</span>
              <textarea
                rows={2}
                maxLength={1500}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Share an honest review of this published project (sign in required)…"
              />
            </label>
            <div className="review-form-actions">
              <button
                type="submit"
                className="outline-button compact-btn"
                disabled={submitting || draft.trim().length < 5}
              >
                {submitting ? "Posting…" : "Post review"}
              </button>
              <a
                href={`mailto:thoughtformerstudio@proton.me?subject=${encodeURIComponent(
                  `OpenSorts Report: ${publishedCardId ?? project.repo}`,
                )}`}
                className="outline-button compact-btn"
                data-testid="report-community-item"
              >
                Report / Takedown
              </a>
              {statusMessage && (
                <span className="reviews-status" role="status">
                  {statusMessage}
                </span>
              )}
            </div>
          </form>
        </div>
      ) : (
        <div className="reviews-body">
          {verifiedReviewsUrl ? (
            <a
              href={verifiedReviewsUrl.href}
              target="_blank"
              rel="noopener noreferrer"
              className="outline-button compact-btn"
              data-testid="verified-source-reviews-link"
            >
              Read verified reviews at {verifiedReviewsUrl.hostname.replace(/^www\./, "")}
              <ExternalLink size={14} aria-hidden="true" />
            </a>
          ) : (
            <p className="reviews-empty" data-testid="reviews-empty-state">
              No reviews available
            </p>
          )}
          <small className="reviews-honesty-note">
            OpenSorts only links verified reviews at the original source and
            never turns repository stars or unverified mentions into reviews.
          </small>
        </div>
      )}
    </section>
  );
}
