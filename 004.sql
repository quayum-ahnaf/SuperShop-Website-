BEGIN IMMEDIATE;
CREATE TABLE online_recipes (
 id TEXT PRIMARY KEY,
 data TEXT NOT NULL,
 requested INTEGER NOT NULL DEFAULT 0,
 recipe INTEGER REFERENCES recipes(id) ON DELETE SET NULL,
 reviewed_by INTEGER REFERENCES users(id),
 reviewed_at INTEGER,
 mapping TEXT
);
PRAGMA user_version=4;
COMMIT;
