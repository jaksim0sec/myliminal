-- Additive; existing spaces keep their prior privacy and appearance.
ALTER TABLE worlds ADD COLUMN discover INTEGER NOT NULL DEFAULT 0;
CREATE INDEX worlds_discover ON worlds (discover, at);
CREATE TABLE wish_locks (
  id TEXT PRIMARY KEY,
  world TEXT NOT NULL,
  fixture TEXT NOT NULL,
  slot INTEGER NOT NULL,
  event TEXT NOT NULL,
  shape TEXT NOT NULL,
  color INTEGER NOT NULL,
  engraving TEXT NOT NULL DEFAULT '',
  wish TEXT NOT NULL DEFAULT '',
  visible INTEGER NOT NULL DEFAULT 0,
  author TEXT NOT NULL,
  request_id TEXT NOT NULL,
  at INTEGER NOT NULL,
  UNIQUE (world, fixture, slot),
  UNIQUE (world, fixture, author, request_id)
);
CREATE INDEX wishes_world ON wish_locks (world, fixture);
CREATE TABLE wish_reports (
  lock_id TEXT NOT NULL,
  who TEXT NOT NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY (lock_id, who)
);
