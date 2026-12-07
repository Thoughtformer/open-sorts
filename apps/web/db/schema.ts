import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const discoveryCache = sqliteTable("discovery_cache", {
  key: text("key").primaryKey(),
  payload: text("payload").notNull(),
  expiresAt: integer("expires_at").notNull(),
});
export const discoveryBudget = sqliteTable("discovery_budget", {
  key: text("key").primaryKey(),
  startedAt: integer("started_at").notNull(),
  count: integer("count").notNull(),
});
export const discoveryCooldown = sqliteTable("discovery_cooldown", {
  source: text("source").primaryKey(),
  until: integer("until").notNull(),
});

// Public evidence used by intent discovery. This stores no personal workspaces.
export const projectIndex = sqliteTable("project_index", {
  id: text("id").primaryKey(),
  forge: text("forge", { enum: ["github", "gitlab"] }).notNull(),
  name: text("name").notNull(),
  url: text("url").notNull(),
  description: text("description").notNull().default(""),
  topics: text("topics").notNull().default(""),
  listHeadings: text("list_headings").notNull().default(""),
  readmeHeadings: text("readme_headings").notNull().default(""),
  readmeExcerpt: text("readme_excerpt").notNull().default(""),
  licenseSpdx: text("license_spdx"),
  revision: text("revision"),
  kind: text("kind", { enum: ["application", "library", "data", "reference", "unknown"] }).notNull().default("unknown"),
  archived: integer("archived", { mode: "boolean" }).notNull().default(false),
  forkOf: text("fork_of"),
  stars: integer("stars").notNull().default(0),
  pushedAt: integer("pushed_at"),
  provenance: text("provenance", { enum: ["harvest", "live", "legacy"] }).notNull(),
  evidenceUrl: text("evidence_url").notNull(),
  fetchedAt: integer("fetched_at").notNull(),
});

export const workspaceSync = sqliteTable("workspace_sync", {
  ownerId: text("owner_id").primaryKey().notNull(),
  revision: integer("revision").notNull(),
  payload: text("payload"),
});

// Explicitly shared public project cards only (strict allowlist; never private repo files or tokens).
export const sharedProjects = sqliteTable("shared_projects", {
  id: text("id").primaryKey().notNull(),
  ownerId: text("owner_id").notNull(),
  payload: text("payload").notNull(),
  sharedAt: text("shared_at").notNull(),
});

// Community upvotes (strictly 1 per signed-in account per published card).
export const sharedProjectVotes = sqliteTable("shared_project_votes", {
  projectId: text("project_id").notNull(),
  voterId: text("voter_id").notNull(),
  createdAt: text("created_at").notNull(),
});

// Signed-in community reviews for published user cards.
export const sharedProjectReviews = sqliteTable("shared_project_reviews", {
  id: text("id").primaryKey().notNull(),
  projectId: text("project_id").notNull(),
  authorId: text("author_id").notNull(),
  authorLabel: text("author_label").notNull(),
  body: text("body").notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

// Short-lived confirmation tokens & idempotency keys for private MCP draft saves (strictly owner-scoped).
export const mcpPendingDrafts = sqliteTable("mcp_pending_drafts", {
  token: text("token").primaryKey().notNull(),
  ownerId: text("owner_id").notNull(),
  idempotencyKey: text("idempotency_key").notNull(),
  draftJson: text("draft_json").notNull(),
  expiresAt: integer("expires_at").notNull(),
  createdAt: text("created_at").notNull(),
});

export const mcpIdempotency = sqliteTable("mcp_idempotency", {
  ownerId: text("owner_id").notNull(),
  idempotencyKey: text("idempotency_key").notNull(),
  projectId: text("project_id").notNull(),
  projectTitle: text("project_title").notNull(),
  createdAt: text("created_at").notNull(),
});

export const accountProfiles = sqliteTable("account_profiles", {
  ownerId: text("owner_id").primaryKey().notNull(),
  visibility: text("visibility", { enum: ["private", "public"] }).notNull(),
  payload: text("payload").notNull(),
});
