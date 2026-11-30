-- source 칸 하나에 출처와 받은 범위를 붙여 적던 것('upload', 'cdn', 'api:3860000')을 두 칸으로 나눈다.
--   origin    : 'upload'(관리자 CSV 업로드) 또는 'api'(관리자가 실행한 외부 API 받기)
--   api_scope : 외부 API 로 받은 범위('nationwide' 또는 자치단체 코드). 업로드 행은 NULL
-- 마지막 업로드 기록은 이름이 뜻을 말하는 safety_spot_upload 표로 옮긴다(옛 이름 safety_spot_slice).
-- 옛 source 칸, from_api 칸, safety_spot_slice 표는 이번 배포의 코드가 쓰지 않는다. 다음 배포에서 지운다.

ALTER TABLE safety_spot
    ADD COLUMN origin    VARCHAR(10),
    ADD COLUMN api_scope VARCHAR(80);

CREATE TABLE safety_spot_upload (
    type        VARCHAR(40) PRIMARY KEY,
    row_count   INTEGER     NOT NULL,
    uploaded_at TIMESTAMPTZ NOT NULL
);
