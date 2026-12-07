CREATE TABLE IF NOT EXISTS account_profiles (
  owner_id TEXT PRIMARY KEY NOT NULL,
  visibility TEXT NOT NULL CHECK (visibility IN ('private', 'public')),
  payload TEXT NOT NULL
);
