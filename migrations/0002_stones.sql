-- 손님이 돌탑에 얹고 간 돌 개수. 누가 얹었는지는 남기지 않음
ALTER TABLE worlds ADD COLUMN stones INTEGER NOT NULL DEFAULT 0;
