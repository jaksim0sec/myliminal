create schema myliminal; revoke all on schema myliminal from public, anon, authenticated; set local search_path = myliminal;
-- 공간 하나 = 한 줄. 열쇠는 해시만
CREATE TABLE worlds (
  name TEXT PRIMARY KEY,
  keyhash TEXT NOT NULL,
  body TEXT NOT NULL,
  face TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL DEFAULT '',
  descr TEXT NOT NULL DEFAULT '',
  cover TEXT NOT NULL DEFAULT '',
  listed BIGINT NOT NULL DEFAULT 0,
  visits BIGINT NOT NULL DEFAULT 0,
  at BIGINT NOT NULL DEFAULT 0,
  made BIGINT NOT NULL DEFAULT 0
);
CREATE INDEX worlds_listed ON worlds (listed, at);

-- 이젤 그림 · 링크 미리보기 사진
CREATE TABLE pics (
  world TEXT NOT NULL,
  id TEXT NOT NULL,
  type TEXT NOT NULL,
  data BYTEA NOT NULL,
  at BIGINT NOT NULL,
  PRIMARY KEY (world, id)
);

-- 편지. deco: 글씨체·잉크·스티커·우표(JSON). veil: 0 그대로, 1 가려서 보여 줌
CREATE TABLE letters (
  id TEXT PRIMARY KEY,
  world TEXT NOT NULL,
  text TEXT NOT NULL,
  sender TEXT NOT NULL DEFAULT '',
  paper TEXT NOT NULL DEFAULT 'cream',
  deco TEXT NOT NULL DEFAULT '{}',
  veil BIGINT NOT NULL DEFAULT 0,
  at BIGINT NOT NULL,
  read BIGINT NOT NULL DEFAULT 0
);
CREATE INDEX letters_world ON letters (world, at);

-- 새 편지 알림을 받을 기기
CREATE TABLE pushes (endpoint TEXT PRIMARY KEY, world TEXT NOT NULL, at BIGINT NOT NULL);

-- 지금 보고 있는 사람. 1분쯤 소식이 없으면 나간 것으로 봄
CREATE TABLE here (world TEXT NOT NULL, id TEXT NOT NULL, until BIGINT NOT NULL, PRIMARY KEY (world, id));
CREATE INDEX here_until ON here (until);

-- 신고
CREATE TABLE reports (world TEXT NOT NULL, who TEXT NOT NULL, why TEXT NOT NULL DEFAULT '', at BIGINT NOT NULL, PRIMARY KEY (world, who));

-- 횟수 제한 (누가 = 되돌릴 수 없는 해시)
CREATE TABLE hits (k TEXT PRIMARY KEY, n BIGINT NOT NULL, until BIGINT NOT NULL);
CREATE INDEX hits_until ON hits (until);
-- 손님이 돌탑에 얹고 간 돌 개수. 누가 얹었는지는 남기지 않음
ALTER TABLE worlds ADD COLUMN stones BIGINT NOT NULL DEFAULT 0;
alter table worlds enable row level security;
alter table pics enable row level security;
alter table letters enable row level security;
alter table pushes enable row level security;
alter table here enable row level security;
alter table reports enable row level security;
alter table hits enable row level security;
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
