-- 옛 source 값을 origin, api_scope 로 옮긴다.
-- 'cdn'(2026-11-27 까지 서버가 켜질 때 넣던 배포 파일 행)은 업로드 행으로 본다. 그 종류를 다시 올리면 업로드가 대신한다.

UPDATE safety_spot
SET origin = 'api', api_scope = substr(source, 5)
WHERE source LIKE 'api:%';

UPDATE safety_spot
SET origin = 'upload'
WHERE source NOT LIKE 'api:%';

INSERT INTO safety_spot_upload (type, row_count, uploaded_at)
SELECT type, row_count, saved_at
FROM safety_spot_slice
WHERE source = 'upload';
