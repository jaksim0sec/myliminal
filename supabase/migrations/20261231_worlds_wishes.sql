BEGIN;
SET LOCAL search_path=myliminal,pg_catalog;
-- Additive; existing spaces keep their prior privacy and appearance.
ALTER TABLE worlds ADD COLUMN discover BIGINT NOT NULL DEFAULT 0;
CREATE INDEX worlds_discover ON worlds (discover, at);
CREATE TABLE wish_locks (
  id TEXT PRIMARY KEY,
  world TEXT NOT NULL,
  fixture TEXT NOT NULL,
  slot BIGINT NOT NULL,
  event TEXT NOT NULL,
  shape TEXT NOT NULL,
  color BIGINT NOT NULL,
  engraving TEXT NOT NULL DEFAULT '',
  wish TEXT NOT NULL DEFAULT '',
  visible BIGINT NOT NULL DEFAULT 0,
  author TEXT NOT NULL,
  request_id TEXT NOT NULL,
  at BIGINT NOT NULL,
  UNIQUE (world, fixture, slot),
  UNIQUE (world, fixture, author, request_id)
);
CREATE INDEX wishes_world ON wish_locks (world, fixture);
CREATE TABLE wish_reports (
  lock_id TEXT NOT NULL,
  who TEXT NOT NULL,
  at BIGINT NOT NULL,
  PRIMARY KEY (lock_id, who)
);
ALTER TABLE wish_locks ENABLE ROW LEVEL SECURITY;
ALTER TABLE wish_reports ENABLE ROW LEVEL SECURITY;
COMMIT;
