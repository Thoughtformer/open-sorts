export type IndexedProject = {
  id: string;
  name: string;
  url: string;
  description: string;
  topics: string;
  list_headings: string;
  readme_headings: string;
  readme_excerpt: string;
  license_spdx: string | null;
  evidence_url: string;
  fetched_at: number;
  rank: number;
};

export function indexMatchExpression(terms: readonly string[]) {
  const tokens = new Set<string>();
  for (const term of terms) {
    for (const token of term.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) ?? []) {
      tokens.add(token);
      if (tokens.size === 12) break;
    }
    if (tokens.size === 12) break;
  }
  return [...tokens].map((token) => `"${token}"`).join(" OR ");
}

export async function findIndexedProjects(db: D1Database, terms: readonly string[]) {
  const expression = indexMatchExpression(terms);
  if (!expression) return [];
  const results = await db.prepare(`SELECT p.id, p.name, p.url, p.description, p.topics,
    p.list_headings, p.readme_headings, p.readme_excerpt, p.license_spdx,
    p.evidence_url, p.fetched_at,
    bm25(project_index_fts, 0, 4, 2, 6, 5, 2, 1) AS rank
    FROM project_index_fts JOIN project_index AS p ON p.id = project_index_fts.id
    WHERE project_index_fts MATCH ? AND p.archived = 0 AND p.provenance != 'live'
    ORDER BY rank ASC, p.id ASC LIMIT 50`).bind(expression).all<IndexedProject>();
  return results.results;
}

