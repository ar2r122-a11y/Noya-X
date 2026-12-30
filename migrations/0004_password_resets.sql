-- Recovery links: a single-use token the account owner generates from Settings.
-- Only the hash of the token is stored, so a copy of this table cannot be
-- turned back into a working link. One hour, one use.
-- Applied with: wrangler d1 execute noya-x --remote --file=./migrations/0004_password_resets.sql

CREATE TABLE IF NOT EXISTS password_resets (
    token_hash TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    used_at    INTEGER,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_password_resets_user ON password_resets(user_id);
