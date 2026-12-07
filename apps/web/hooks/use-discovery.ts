"use client";
import { useEffect, useRef, useState } from "react";
import type { SearchPage } from "../lib/discovery-server";
import type { Project } from "../lib/catalog";
export function useDiscovery(
  query: string,
  category: string,
  enabled: boolean,
  source = "github",
  license = "any",
  sort = "featured",
  subcategory = "",
  onAccept?: (projects: Project[]) => void,
  perPage = 12,
) {
  const [data, setData] = useState<SearchPage | null>(null),
    [loading, setLoading] = useState(false),
    [error, setError] = useState(""),
    [errorStatus, setErrorStatus] = useState<number | null>(null),
    [retryAt, setRetryAt] = useState<string | undefined>(),
    [page, setPage] = useState(1),
    [refresh, setRefresh] = useState(0);
  const controller = useRef<AbortController | null>(null),
    generation = useRef(0);
  const acceptRef = useRef<(projects: Project[]) => void>(onAccept ?? (() => {}));
  useEffect(() => {
    acceptRef.current = onAccept ?? (() => {});
  }, [onAccept]);
  async function load(targetPage: number, append: boolean, epoch: number) {
    controller.current?.abort();
    const abort = new AbortController();
    controller.current = abort;
    setLoading(true);
    setError("");
    setErrorStatus(null);
    setRetryAt(undefined);
    try {
      const params = new URLSearchParams({
        q: query,
        category,
        page: String(targetPage),
        perPage: String(perPage),
        source,
        license,
        sort,
        subcategory,
      });
      const response = await fetch(`/api/discover?${params}`, {
        signal: abort.signal,
      });
      const payload = (await response.json()) as SearchPage & {
        error?: string;
        retryAt?: string;
      };
      if (!response.ok)
        throw Object.assign(
          new Error(payload.error || "Discovery is unavailable."),
          { retryAt: payload.retryAt, status: response.status },
        );
      if (epoch !== generation.current || abort.signal.aborted) return;
      const result = payload as SearchPage;
      if (!Array.isArray(result.projects))
        throw new Error("Discovery returned an unreadable response.");
      acceptRef.current(result.projects);
      setPage(result.page);
      setData((old) =>
        append && old
          ? {
              ...result,
              projects: [
                ...new Map(
                  [...old.projects, ...result.projects].map((p) => [p.id, p]),
                ).values(),
              ],
            }
          : result,
      );
    } catch (e) {
      if (abort.signal.aborted || epoch !== generation.current) return;
      setError(
        e instanceof Error ? e.message : "Discovery couldn’t be reached.",
      );
      setErrorStatus((e as { status?: number })?.status ?? null);
      setRetryAt((e as { retryAt?: string })?.retryAt);
    } finally {
      if (epoch === generation.current && !abort.signal.aborted)
        setLoading(false);
    }
  }
  useEffect(() => {
    let active = true;
    const epoch = ++generation.current;
    controller.current?.abort();
    queueMicrotask(() => {
      if (!active || epoch !== generation.current) return;
      if (!enabled) {
        setLoading(false);
        return;
      }
      setData(null);
      setPage(1);
      void load(1, false, epoch);
    });
    return () => {
      active = false;
      controller.current?.abort();
    };
    // Query changes are submitted explicitly to conserve GitHub's search allowance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, category, enabled, refresh, source, license, sort, subcategory, perPage]);
  return {
    data,
    page,
    loading,
    error,
    errorStatus,
    retryAt,
    retry: () => setRefresh((x) => x + 1),
    goToPage: (targetPage: number) => {
      const clamped = Math.max(1, Math.min(data?.maxPages ?? 10, Math.floor(targetPage)));
      if (!loading && clamped !== page) {
        void load(clamped, false, generation.current);
      }
    },
    loadMore: () => {
      if (data?.hasMore && !loading)
        void load(data.page + 1, true, generation.current);
    },
  };
}
