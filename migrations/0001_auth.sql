-- Accounts and the data that belongs to them.
-- D1 (SQLite). Applied with: wrangler d1 execute noya-x --remote --file=./migrations/0001_auth.sql

CREATE TABLE IF NOT EXISTS users (
    id                TEXT PRIMARY KEY,
    email             TEXT NOT NULL UNIQUE,
    password_hash     TEXT NOT NULL,
    salt              TEXT NOT NULL,
    -- The first account to register is made admin by the route, not by hand.
    role              TEXT NOT NULL DEFAULT 'user',
    is_active         INTEGER NOT NULL DEFAULT 1,
    daily_message_cap INTEGER,
    created_at        INTEGER NOT NULL,
    last_login_at     INTEGER
);

-- Per-user, per-day counters the admin page reads (messages, images, voice).
CREATE TABLE IF NOT EXISTS usage_daily (
    user_id     TEXT NOT NULL,
    day         TEXT NOT NULL,
    messages    INTEGER NOT NULL DEFAULT 0,
    images      INTEGER NOT NULL DEFAULT 0,
    voice       INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, day),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS sessions (
    token      TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS characters (
    id         TEXT PRIMARY KEY,
    user_id    TEXT NOT NULL,
    payload    TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_characters_user ON characters(user_id);

CREATE TABLE IF NOT EXISTS messages (
    id              TEXT PRIMARY KEY,
    user_id         TEXT NOT NULL,
    character_id    TEXT NOT NULL,
    role            TEXT NOT NULL,
    content         TEXT NOT NULL,
    image_uri       TEXT,
    created_at      INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_messages_character ON messages(user_id, character_id, created_at);

CREATE TABLE IF NOT EXISTS memories (
    user_id      TEXT NOT NULL,
    character_id TEXT NOT NULL,
    summary      TEXT NOT NULL,
    turns        INTEGER NOT NULL DEFAULT 0,
    updated_at   INTEGER NOT NULL,
    PRIMARY KEY (user_id, character_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
