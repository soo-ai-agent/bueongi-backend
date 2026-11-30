-- JPA 가 시설을 1,000행씩 묶어 넣을 수 있게 safety_spot.id 를 시퀀스에서 받는다.
-- DB 가 넣을 때마다 id 를 붙이는 방식(IDENTITY)이면, JPA 는 붙은 id 를 받아 오려고 한 행씩 따로 보낸다.
-- 시퀀스는 1,000씩 올라가고, JPA 는 한 번 받은 값으로 id 1,000개를 쓴다(엔티티의 allocationSize 와 같아야 서버가 뜬다).

ALTER TABLE safety_spot ALTER COLUMN id DROP IDENTITY;

CREATE SEQUENCE safety_spot_id_seq INCREMENT BY 1000;

-- 지금 가장 큰 id 보다 뒤에서 시작해 이미 있는 id 와 겹치지 않게 한다.
SELECT setval('safety_spot_id_seq', (SELECT coalesce(max(id), 0) FROM safety_spot) + 1000);

-- SQL 로 직접 넣을 때도 id 가 채워지게 둔다.
ALTER TABLE safety_spot ALTER COLUMN id SET DEFAULT nextval('safety_spot_id_seq');
ALTER SEQUENCE safety_spot_id_seq OWNED BY safety_spot.id;
