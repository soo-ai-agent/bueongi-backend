-- 외부 API 받기를 어디까지 했는지. 관리자가 한 번에 부를 횟수를 정하고, 다음 실행은 next_page 부터 이어 받는다.
CREATE TABLE safety_spot_fill (
    type           VARCHAR(40) NOT NULL,
    scope          VARCHAR(80) NOT NULL,
    next_page      INTEGER     NOT NULL,
    -- 원천이 전체 건수를 알려 주지 않으면 NULL
    total_pages    INTEGER,
    call_count     INTEGER     NOT NULL,
    received_count INTEGER     NOT NULL,
    saved_count    INTEGER     NOT NULL,
    completed      BOOLEAN     NOT NULL,
    updated_at     TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (type, scope)
);
