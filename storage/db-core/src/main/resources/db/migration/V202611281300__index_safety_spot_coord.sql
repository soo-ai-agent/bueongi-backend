-- 외부 API 로 받은 시설을 넣기 전에 같은 종류·같은 좌표(소수 5자리)가 있는지 줄마다 찾는다.
CREATE INDEX idx_safety_spot_type_coord ON safety_spot (type, lat_e5, lng_e5);

-- 외부 API 조각의 재수집 주기 판정을 없애 그 저장 시각 기록을 읽는 곳이 없다. 시설 행(safety_spot)은 그대로 둔다.
DELETE FROM safety_spot_slice WHERE source LIKE 'api:%';
