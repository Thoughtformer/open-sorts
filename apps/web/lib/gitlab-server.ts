import { type Project } from "./catalog.ts";
import {
  buildQuery,
  classify,
  DiscoveryError,
  type SearchPage,
} from "./discovery-server.ts";
export function createGitLabService({
  fetcher = fetch,
  now = Date.now,
}: { fetcher?: typeof fetch; now?: () => number } = {}) {
  const cache = new Map<string, { until: number; data: SearchPage }>(),
    pending = new Map<string, Promise<SearchPage>>();
  let minute = 0,
    count = 0,
    blocked = 0;
  return {
    async search(
      input: string,
      category = "Everything",
      page = 1,
      sort = "featured",
      subcategory = "",
    ): Promise<SearchPage> {
      const terms = buildQuery(input, category, "any", subcategory).terms;
      if (
        !Number.isInteger(page) ||
        page < 1 ||
        page > 10 ||
        !["featured", "stars", "updated"].includes(sort)
      )
        throw new DiscoveryError(
          400,
          "Choose an available discovery page and sort order.",
        );
      const key = `${terms}:${page}:${sort}`,
        hit = cache.get(key);
      if (hit && hit.until > now()) return hit.data;
      const existing = pending.get(key);
      if (existing) return existing;
      if (now() < blocked)
        throw new DiscoveryError(
          429,
          "GitLab discovery is resting. Try again shortly.",
          new Date(blocked).toISOString(),
        );
      if (now() - minute >= 60_000) {
        minute = now();
        count = 0;
      }
      if (count >= 8)
        throw new DiscoveryError(
          429,
          "The GitLab search allowance is resting.",
          new Date(minute + 60_000).toISOString(),
        );
      count++;
      const task = (async () => {
        const params = new URLSearchParams({
          visibility: "public",
          simple: "true",
          archived: "false",
          per_page: "12",
          page: String(page),
          order_by: sort === "updated" ? "last_activity_at" : "star_count",
          sort: "desc",
          ...(terms ? { search: terms } : {}),
        });
        let response: Response;
        try {
          response = await fetcher(
            `https://gitlab.com/api/v4/projects?${params}`,
            {
              headers: { Accept: "application/json" },
              signal: AbortSignal.timeout(12_000),
              redirect: "manual",
            },
          );
        } catch {
          throw new DiscoveryError(
            503,
            "GitLab couldn’t be reached. Try another source or try again shortly.",
          );
        }
        if (response.status === 429 || response.status === 403) {
          blocked = now() + 60_000;
          throw new DiscoveryError(
            429,
            "GitLab has paused discovery requests.",
            new Date(blocked).toISOString(),
          );
        }
        if (!response.ok)
          throw new DiscoveryError(
            502,
            "GitLab couldn’t complete that search.",
          );
        const raw = await response.text();
        if (raw.length > 2_000_000)
          throw new DiscoveryError(502, "GitLab returned too much data.");
        let items: Record<string, unknown>[];
        try {
          items = JSON.parse(raw);
          if (!Array.isArray(items)) throw new Error();
        } catch {
          throw new DiscoveryError(
            502,
            "GitLab returned an unreadable project list.",
          );
        }
        const checkedAt = new Date(now()).toISOString();
        const projects: Project[] = items
          .filter(
            (r) =>
              r.visibility === "public" &&
              typeof r.path_with_namespace === "string" &&
              /^[a-zA-Z0-9_.-]+(?:\/[a-zA-Z0-9_.-]+){1,8}$/.test(
                r.path_with_namespace,
              ) &&
              !r.path_with_namespace
                .split("/")
                .some((p) => p === "." || p === ".."),
          )
          .map((r) => {
            const repo = r.path_with_namespace as string,
              name =
                typeof r.name === "string"
                  ? r.name.slice(0, 100)
                  : repo.split("/").at(-1)!;
            return {
              id: `gitlab:${repo.toLowerCase()}`,
              repo,
              name,
              title: name,
              description:
                typeof r.description === "string" && r.description
                  ? r.description.slice(0, 700)
                  : "The maintainers haven’t added a description yet.",
              source: `https://gitlab.com/${repo}`,
              ...classify(r),
              keywords: [],
              possibilities: [
                "Read the project documentation and describe what you’d like to adapt.",
              ],
              requirements:
                "Runtime compatibility and reuse rights have not been reviewed. Source pinning for GitLab is not connected yet.",
              origin: "gitlab",
              license: null,
              discoveredAt: checkedAt,
              updatedAt:
                typeof r.last_activity_at === "string"
                  ? r.last_activity_at
                  : undefined,
              stars: typeof r.star_count === "number" ? r.star_count : 0,
            };
          });
        const total = Number(response.headers.get("x-total"));
        const result: SearchPage = {
          projects,
          total: Number.isFinite(total) && total > 0 ? total : projects.length,
          totalIsEstimate: !response.headers.get("x-total"),
          page,
          hasMore:
            page < 10 &&
            (response.headers.get("x-next-page") ? true : items.length === 12),
          incomplete: false,
          query: terms,
          checkedAt,
        };
        if (cache.size >= 60) cache.delete(cache.keys().next().value!);
        cache.set(key, { until: now() + 300_000, data: result });
        return result;
      })().finally(() => pending.delete(key));
      pending.set(key, task);
      return task;
    },
  };
}
