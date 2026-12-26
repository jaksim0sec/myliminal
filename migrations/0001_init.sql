-- 공간 하나 = 한 줄. 열쇠는 해시만
CREATE TABLE worlds (
  name TEXT PRIMARY KEY,
  keyhash TEXT NOT NULL,
  body TEXT NOT NULL,
  face TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL DEFAULT '',
  descr TEXT NOT NULL DEFAULT '',
  cover TEXT NOT NULL DEFAULT '',
  listed INTEGER NOT NULL DEFAULT 0,
  visits INTEGER NOT NULL DEFAULT 0,
  at INTEGER NOT NULL DEFAULT 0,
  made INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX worlds_listed ON worlds (listed, at);

-- 이젤 그림 · 링크 미리보기 사진
CREATE TABLE pics (
  world TEXT NOT NULL,
  id TEXT NOT NULL,
  type TEXT NOT NULL,
  data BLOB NOT NULL,
  at INTEGER NOT NULL,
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
  veil INTEGER NOT NULL DEFAULT 0,
  at INTEGER NOT NULL,
  read INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX letters_world ON letters (world, at);

-- 새 편지 알림을 받을 기기
CREATE TABLE pushes (endpoint TEXT PRIMARY KEY, world TEXT NOT NULL, at INTEGER NOT NULL);

-- 지금 보고 있는 사람. 1분쯤 소식이 없으면 나간 것으로 봄
CREATE TABLE here (world TEXT NOT NULL, id TEXT NOT NULL, until INTEGER NOT NULL, PRIMARY KEY (world, id));
CREATE INDEX here_until ON here (until);

-- 신고
CREATE TABLE reports (world TEXT NOT NULL, who TEXT NOT NULL, why TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL, PRIMARY KEY (world, who));

-- 횟수 제한 (누가 = 되돌릴 수 없는 해시)
CREATE TABLE hits (k TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL);
CREATE INDEX hits_until ON hits (until);
