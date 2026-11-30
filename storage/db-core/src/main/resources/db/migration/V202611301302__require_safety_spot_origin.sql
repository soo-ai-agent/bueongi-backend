-- origin 을 반드시 채우게 하고, 업로드 행만 api_scope 가 비게 한다.
-- 운영은 compose 로 백엔드를 한 대만 띄워 옛 앱과 새 앱이 함께 돌지 않으므로, 옛 앱의 INSERT 가 이 제약에 걸리는 일은 없다.
ALTER TABLE safety_spot ALTER COLUMN origin SET NOT NULL;
ALTER TABLE safety_spot ADD CONSTRAINT ck_safety_spot_origin CHECK (origin IN ('upload', 'api'));
ALTER TABLE safety_spot ADD CONSTRAINT ck_safety_spot_api_scope CHECK ((origin = 'api') = (api_scope IS NOT NULL));

-- 새 코드는 source 를 채우지 않는다. 다음 배포에서 칸을 지울 때까지 비워 둘 수 있게 한다.
ALTER TABLE safety_spot ALTER COLUMN source DROP NOT NULL;

-- 업로드할 때 그 종류의 업로드 행과, 업로드에 든 지역의 API 행을 지운다.
CREATE INDEX idx_safety_spot_type_origin_scope ON safety_spot (type, origin, api_scope);

-- 종류별 뷰가 source 대신 origin, api_scope 를 보이게 다시 만든다.
DROP VIEW safety_spot_cctv;
DROP VIEW safety_spot_bell;
DROP VIEW safety_spot_security_lamp;
DROP VIEW safety_spot_street_lamp;
DROP VIEW safety_spot_police;
DROP VIEW safety_spot_safehouse;
DROP VIEW safety_spot_pedestrian_signal;
DROP VIEW safety_spot_crime_prone_area;

CREATE VIEW safety_spot_cctv AS
SELECT id, origin, api_scope, region_code, name, address, purpose, camera_count, lat, lng, created_at
FROM safety_spot
WHERE type = 'cctv';

CREATE VIEW safety_spot_bell AS
SELECT id, origin, api_scope, region_code, name, address, lat, lng, created_at
FROM safety_spot
WHERE type = 'emergency_bell';

CREATE VIEW safety_spot_security_lamp AS
SELECT id, origin, api_scope, region_code, name, address, phone, lat, lng, created_at
FROM safety_spot
WHERE type = 'security_lamp';

CREATE VIEW safety_spot_street_lamp AS
SELECT id, origin, api_scope, region_code, name, address, lat, lng, created_at
FROM safety_spot
WHERE type = 'lamp';

CREATE VIEW safety_spot_police AS
SELECT id, origin, api_scope, region_code, name, address, phone, lat, lng, created_at
FROM safety_spot
WHERE type = 'police';

CREATE VIEW safety_spot_safehouse AS
SELECT id, origin, api_scope, region_code, name, address, phone, lat, lng, created_at
FROM safety_spot
WHERE type = 'safehouse';

CREATE VIEW safety_spot_pedestrian_signal AS
SELECT id, origin, api_scope, region_code, name, address, lat, lng, created_at
FROM safety_spot
WHERE type = 'pedestrian_signal';

CREATE VIEW safety_spot_crime_prone_area AS
SELECT id, origin, api_scope, region_code, name, address, lat, lng, created_at
FROM safety_spot
WHERE type = 'crime_prone_area';
