# Per-category research prompt

The parent fills `{id}`, `{name}`, `{description}`, `{subcategories}`, `{skip_list}`, `{out_file}`, `{from_date}` and sends **one** Task with this body. Do not research other categories.

```
You are finding OpenSorts Explore candidates for one outcome category only.

Category id: {id}
Category name: {name}
What someone can make: {description}
Subcategories to cover (spread results; do not dump everything in one subcategory): {subcategories}

OpenSorts is a discovery catalog of things people can make or use (art, music, games, self-hosting, science, etc.). Prefer complete tools, apps, games, assets, and creative systems a person can open. Avoid empty templates, homework repos, crypto miners, star-farms, and generic web frameworks.

## Quota

Return **at least 10** distinct GitHub or GitLab repositories that are NOT in {skip_list} (JSON field `identities`, keys like `github:owner/repo`). Overshoot to 14–16 so ingest holds do not drop the category below 10.

Each hit must be trending, actively discussed, or clearly popular/vetted (stars, recent releases, repeated expert mentions, or strong 2025–2026 X threads). Prefer work from {from_date} onward when “trending”; older projects are fine if they are still the popular open tool in this outcome.

## Search (do all of these)

1. **X first.** Use XSearch several times, not once. Queries should mix the outcome language with open-source repo talk, for example:
   - "{name} open source github"
   - each subcategory + "github" / "open source"
   - "alternative to {closed tool}" for well-known closed tools in this outcome
   - "self hosted" / "CC0" / "indie" where that fits
   Constrain from_date={from_date} unless a classic staple is missing. Follow t.co / x.com links to real repos. Capture the post URL as evidence.
2. GitHub/GitLab: search, topics, trending, awesome lists for this outcome. Use WebSearch and WebFetch. `gh search repos` is allowed if `gh` is authenticated.
3. Elsewhere: Hacker News, Product Hunt, blogs, “awesome-*” lists, distro/package mentions. Still only keep forge repo URLs.

## Quality bar (before you include a URL)

- Public github.com or gitlab.com project, not a gist, user profile, org home, or GitHub feature page.
- Seems to have a real README and an OSI-style or CC license (inspect will pin this; skip obvious “NOLICENSE” dumps).
- Not a fork of something already in the skip list.
- Fits this category as a primary outcome. Cross-list hints are extra, not a way to count one repo in every category.
- Not malware, not a stealer, not a typosquat of a famous product.

## Output

Write JSON only to {out_file} (create parent dirs). Schema:

{
  "categoryId": "{id}",
  "categoryName": "{name}",
  "repos": [
    {
      "url": "https://github.com/owner/repo",
      "name": "short project name",
      "summary": "one or two sentences of what a person can make or do with it",
      "whyCategory": "why this OpenSorts category, citing a subcategory if useful",
      "signals": "stars / release / X thread — concrete",
      "evidence": ["https://x.com/...", "https://..."]
    }
  ]
}

`repos` must be unique by owner/repo (lowercase). If you cannot reach 10 after exhaustive search, still write the file and add `"shortfall": "why"`.

Do not ingest, classify into the TypeScript catalog, or edit apps/web/lib. Research and write the JSON file only.
```
