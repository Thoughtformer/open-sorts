import type { DiscoveryStore } from "./discovery-store.ts";
import { type Project } from "./catalog.ts";
import {
  buildQuery,
  classify,
  DiscoveryError,
  type SearchPage,
} from "./discovery-server.ts";
import { categoryGitLabTopic } from "./taxonomy.ts";
import { curateDiscoveryPage } from "./discovery-quality.ts";
import { readBoundedResponseText } from "./http-guards.ts";
export function createGitLabService({
  fetcher = fetch,
  now = Date.now,
  store,
}: { fetcher?: typeof fetch; now?: () => number; store?: DiscoveryStore } = {}) {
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
      requestedPerPage = 12,
    ): Promise<SearchPage> {
      const perPage = [12, 24, 36].includes(requestedPerPage)
        ? requestedPerPage
        : 12;
      const terms = buildQuery(input, category, "any", subcategory).terms;
      const topic =
        !input.trim() && !subcategory && category !== "Everything"
          ? categoryGitLabTopic(category)
          : "";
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
      const key = `v4:${category}:${subcategory}:${topic}:${terms}:${page}:${perPage}:${sort}`,
        hit = cache.get(key);
      if (hit && hit.until > now()) return hit.data;
      const existing = pending.get(key);
      if (existing) return existing;
      const task = (async () => {
        const shared = await store?.get<SearchPage>("gitlab:" + key, now()).catch(() => undefined);
        if (shared) return shared.value;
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
        if (store) {
          const time = now();
          const cooldown = await store.cooldown("gitlab").catch(() => 0);
          const retry = cooldown > time ? cooldown :
            await store.reserve("gitlab:search", time, 60_000, 8).catch(() => undefined);
          if (retry && retry > time)
            throw new DiscoveryError(429, "GitLab discovery is resting.", new Date(retry).toISOString());
        }
        const fetchSize =
          page === 1 ? Math.min(48, Math.max(24, perPage * 2)) : perPage;
        const params = new URLSearchParams({
          visibility: "public",
          simple: "true",
          archived: "false",
          per_page: String(fetchSize),
          page: String(page),
          order_by: sort === "updated" ? "last_activity_at" : "star_count",
          sort: "desc",
          ...(topic ? { topic } : terms ? { search: terms } : {}),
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
          await store?.pause("gitlab", blocked).catch(() => undefined);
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
        const raw = (await readBoundedResponseText(response, 2_000_001)) ?? "";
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
        const rawProjects: Project[] = items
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
            const topics = Array.isArray(r.topics)
              ? r.topics.filter((x): x is string => typeof x === "string").slice(0, 20)
              : [];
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
              ...classify({ ...r, topics }),
              keywords: topics,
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
        const curated = curateDiscoveryPage(rawProjects, {
          category,
          explicitQuery: input,
          sort,
          limit: perPage,
          now: now(),
        });
        const total = Number(response.headers.get("x-total"));
        const safeTotal = Number.isFinite(total) && total > 0 ? total : curated.projects.length;
        const maxPages = Math.min(10, Math.max(1, Math.ceil(safeTotal / perPage)));
        const result: SearchPage = {
          projects: curated.projects,
          total: safeTotal,
          totalIsEstimate: !response.headers.get("x-total"),
          hiddenLowQuality: curated.hiddenLowQuality,
          suppressedReasons: curated.suppressedReasons,
          diversity: curated.diversity,
          dedupedCount: curated.dedupedCount,
          rawCount: curated.rawCount,
          page,
          perPage,
          maxPages,
          hasMore:
            page < 10 &&
            (response.headers.get("x-next-page") ? true : items.length === fetchSize),
          incomplete: false,
          query: terms,
          checkedAt,
        };
        if (cache.size >= 60) cache.delete(cache.keys().next().value!);
        cache.set(key, { until: now() + 300_000, data: result });
        await store?.put("gitlab:" + key, result, now(), 300_000).catch(() => undefined);
        return result;
      })().finally(() => pending.delete(key));
      pending.set(key, task);
      return task;
    },
  };
}
