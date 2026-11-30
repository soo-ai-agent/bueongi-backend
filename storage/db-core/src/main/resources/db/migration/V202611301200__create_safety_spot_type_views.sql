-- 시설 종류마다 보는 뷰. DB 를 직접 보고 관리할 때 종류별로 나눠 보려는 것이고, 앱 코드는 이 뷰를 쓰지 않는다.
-- 뷰에는 그 종류에 값이 들어오는 칸만 둔다(전화번호는 보안등, 지킴이집, 치안시설만, 설치 목적과 카메라 수는 CCTV 만).
-- safety_spot 의 칸을 바꾸거나 지우면 이 뷰들도 함께 다시 만들어야 한다(뷰가 그 칸을 쓰면 PostgreSQL 이 칸 삭제를 막는다).

CREATE VIEW safety_spot_cctv AS
SELECT id, source, region_code, name, address, purpose, camera_count, lat, lng, created_at
FROM safety_spot
WHERE type = 'cctv';

CREATE VIEW safety_spot_bell AS
SELECT id, source, region_code, name, address, lat, lng, created_at
FROM safety_spot
WHERE type = 'emergency_bell';

CREATE VIEW safety_spot_security_lamp AS
SELECT id, source, region_code, name, address, phone, lat, lng, created_at
FROM safety_spot
WHERE type = 'security_lamp';

CREATE VIEW safety_spot_street_lamp AS
SELECT id, source, region_code, name, address, lat, lng, created_at
FROM safety_spot
WHERE type = 'lamp';

CREATE VIEW safety_spot_police AS
SELECT id, source, region_code, name, address, phone, lat, lng, created_at
FROM safety_spot
WHERE type = 'police';

CREATE VIEW safety_spot_safehouse AS
SELECT id, source, region_code, name, address, phone, lat, lng, created_at
FROM safety_spot
WHERE type = 'safehouse';

CREATE VIEW safety_spot_pedestrian_signal AS
SELECT id, source, region_code, name, address, lat, lng, created_at
FROM safety_spot
WHERE type = 'pedestrian_signal';

CREATE VIEW safety_spot_crime_prone_area AS
SELECT id, source, region_code, name, address, lat, lng, created_at
FROM safety_spot
WHERE type = 'crime_prone_area';
