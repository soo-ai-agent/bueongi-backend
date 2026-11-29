-- 같은 종류의 같은 좌표(소수 5자리)는 한 행만 둔다. 지금까지는 행을 다 넣고 읽을 때마다 한 곳으로 합쳤다.
-- 남기는 행은 읽을 때 고르던 행과 같다: 외부 API 출처가 먼저, 그다음 먼저 들어온 행.
DELETE FROM safety_spot
WHERE id NOT IN (
    SELECT DISTINCT ON (type, lat_e5, lng_e5) id
    FROM safety_spot
    ORDER BY type, lat_e5, lng_e5, from_api DESC, id
);

DROP INDEX idx_safety_spot_type_coord;
CREATE UNIQUE INDEX uq_safety_spot_type_coord ON safety_spot (type, lat_e5, lng_e5);
