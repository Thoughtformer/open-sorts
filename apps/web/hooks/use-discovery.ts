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
) {
  const [data, setData] = useState<SearchPage | null>(null),
    [loading, setLoading] = useState(false),
    [error, setError] = useState(""),
    [retryAt, setRetryAt] = useState<string | undefined>(),
    [refresh, setRefresh] = useState(0);
  const controller = useRef<AbortController | null>(null),
    generation = useRef(0);
  const accept = useRef<(projects: Project[]) => void>(() => {});
  async function load(page: number, append: boolean, epoch: number) {
    controller.current?.abort();
    const abort = new AbortController();
    controller.current = abort;
    setLoading(true);
    setError("");
    setRetryAt(undefined);
    try {
      const params = new URLSearchParams({
        q: query,
        category,
        page: String(page),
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
          { retryAt: payload.retryAt },
        );
      if (epoch !== generation.current || abort.signal.aborted) return;
      const result = payload as SearchPage;
      if (!Array.isArray(result.projects))
        throw new Error("Discovery returned an unreadable response.");
      accept.current(result.projects);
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
      setRetryAt((e as { retryAt?: string })?.retryAt);
    } finally {
      if (epoch === generation.current && !abort.signal.aborted)
        setLoading(false);
    }
  }
  useEffect(() => {
    const epoch = ++generation.current;
    controller.current?.abort();
    if (!enabled) {
      setLoading(false);
      return;
    }
    setData(null);
    void load(1, false, epoch);
    return () => {
      controller.current?.abort();
    };
    // Query changes are submitted explicitly to conserve GitHub's search allowance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, category, enabled, refresh, source, license, sort, subcategory]);
  return {
    data,
    loading,
    error,
    retryAt,
    accept,
    retry: () => setRefresh((x) => x + 1),
    loadMore: () => {
      if (data?.hasMore && !loading)
        void load(data.page + 1, true, generation.current);
    },
  };
}
