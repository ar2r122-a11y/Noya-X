-- The Arabic twin of generated text, kept per account so a second device finds
-- the same words. The English stays the source in the story and world stores;
-- this table only holds what a reader sees when the app is in Arabic.
CREATE TABLE IF NOT EXISTS translations (
    user_id    TEXT NOT NULL,
    target     TEXT NOT NULL,
    key        TEXT NOT NULL,
    text       TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, target, key),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
