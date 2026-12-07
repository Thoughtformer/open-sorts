-- Populated with project_index in the same ingest batch.
CREATE VIRTUAL TABLE project_index_fts USING fts5(
  id UNINDEXED,
  name,
  description,
  topics,
  list_headings,
  readme_headings,
  readme_excerpt,
  tokenize = 'unicode61 remove_diacritics 2'
);
