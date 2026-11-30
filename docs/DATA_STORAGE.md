# 데이터 저장 구조

부엉이 백엔드가 데이터를 어디에, 어떤 모양으로 저장하고, 서버가 켜질 때와 실행 중에 그 데이터가 어떻게 움직이는지 정리한다.

관련 문서: [API.md](API.md), [EXTERNAL_SERVICES.md](EXTERNAL_SERVICES.md),
[LOCATION_SHARING_DESIGN.md](LOCATION_SHARING_DESIGN.md), [CSV_TO_DB.md](CSV_TO_DB.md)

## 결론

안심시설(CCTV, 보안등, 비상벨 등)은 **PostgreSQL + PostGIS**(공간 질의를 하는 확장)에 둔다. 테이블은 셋이다. 시설 한 곳이
`safety_spot` 한 행이고, 종류별 마지막 업로드의 줄 수와 저장 시각이 `safety_spot_slice`에, 외부 API 받기의 진행 위치가
`safety_spot_fill`에 남는다.

경로 검색 같은 조회는 DB에 공간 질의를 보낸다. 서버 메모리에는 시설을 두지 않는다. 그래서 업로드 결과가 재배포 때 사라지지 않고, 서버를 여러 대로 늘려도 모두 같은 데이터를 본다.

위치 공유 세션은 **Redis**(만료 시각이 되면 스스로 지워지는 키-값 저장소)에만 둔다. 메모리 대체 저장소는 없다. Redis 가 내려가 있으면 위치 공유 API 만 503 을 돌려주고 다른 API 는
영향이 없다.

외부 API 로 받은 시설 데이터는 재시작으로 지워지지 않는다. 관리자 CSV 업로드는 업로드에 든 지역의 API 조각만 지운다.

## 안심시설별 문서

종류마다 들어오는 길과 갱신 방식이 달라 문서를 나눴다. 각 문서 끝에 "이 방식이 맞는가"를 적었다. "곳 수"는 2026-10-11 메모리 색인 시절에 같은 좌표를 한 곳으로 센 값이다.

| 종류                                             | 실데이터가 오는 곳              |   곳 수 | 판정                                                     |
|--------------------------------------------------|---------------------------------|--------:|----------------------------------------------------------|
| [CCTV](safety-spots/cctv.md)                     | 관리자 업로드(원본 CSV)         | 212,932 | 맞음                                                     |
| [가로등](safety-spots/street-lamp.md)            | 업로드(통합 CSV) + API 전국     |  33,245 | 맞음                                                     |
| [보안등](safety-spots/security-lamp.md)          | 업로드(통합 CSV) + API 지자체별 |  97,713 | 맞음. 전국 CSV 잘림 의심, 출처 간 중복 확인 필요         |
| [비상벨](safety-spots/emergency-bell.md)         | 관리자 업로드(원본 CSV)         |  75,056 | 맞음. 2026-11-25 업로드 규격 수정 뒤                     |
| [아동안전지킴이집](safety-spots/safehouse.md)    | API 전국 또는 자치단체          |   1,236 | 맞음. 관리자가 받기를 실행하기 전에는 데이터가 없음      |
| [치안시설](safety-spots/police.md)               | API 전국                        |   2,875 | 맞음                                                     |
| [보행신호등](safety-spots/pedestrian-signal.md)  | 없음(업로드 전용)               |       0 | 저장 방식은 문제없음. 데이터가 없음                      |
| [범죄주의구간](safety-spots/crime-prone-area.md) | 없음(업로드 전용)               |       0 | 저장 방식은 문제없음. 데이터가 없어 감점이 작동하지 않음 |

### 이 저장 방식은 적절한가

**구조는 적절하다.** 공공 시설 데이터는 읽기만 하고, 새 판이 통째로 나오거나 지역 단위로 조회된다. 그래서 "출처/지역 조각 단위로 통째로 바꾸고, 조회는 공간 인덱스로" 구조가 데이터 성격과 맞는다.

**문제는 구조보다 데이터 쪽에 있다.**

1. **외부 API 데이터는 관리자가 받기를 실행한 범위에만 있다.** 경로 요청은 외부 API 를 부르지 않는다. 서버 안에 대신할 전국 파일이 없는 지킴이집이 가장 영향을 받는다.
2. **가로등은 새 DB 에 자동으로 들어오지 않는다.** 2026-11-27 CDN 파일을 지워, 원본 CSV 두 개를 합쳐 업로드해야 들어온다. CSV 는 2026-10-11 관리자 업로드로 일원화해 교체
   시각이 화면에 남는다.
3. **데이터가 없는 종류가 둘 있다.** 보행신호등과 범죄주의구간이다. 안심귀갓길도 0건이라 안전 점수에서 그 축이 빠진다.

샘플 원천으로 만든 CDN 파일(CCTV, 보안등, 비상벨, 지킴이집, 치안시설, 보행신호등, 안심귀갓길, 모두 17곳)과 그 실행의 `manifest.json`은 2026-10-11 에 지웠다. 실제 시설처럼
마커로 나가고 있었다.

### 코드에서 찾는 곳

시설 한 곳은 종류와 상관없이 `SafetySpotPoint` 하나로 다룬다(`storage/db-core/.../safetyspot/common/model/SafetySpotPoint.kt`). 테이블
`safety_spot`의 한 행과 같은 모양의 JPA 엔티티이고, 종류는 `type` 필드가 말한다. 2026-11-29 까지는 종류마다 타입이 따로 있었다(`CctvSpot` 등 8개).

폴더는 저장 매체로 가른다. `SafetySpotPoint`, 좌표, 조회와 쓰기 창구, 지역 코드 찾기(`RegionCodeFinder`)는 `common/`이고, DB 저장과
조회(`PostgisSafetySpotStore`, `SafetySpotRepository`)는 `postgis/`, CDN 파일과 CSV 원본 읽기(`SafetySpotCdnFiles`,
`SafetySpotCsvFileStore`)는 `file/`이다. 테이블은
`src/main/resources/db/migration/V202611251400__create_safety_spot.sql`(Flyway)이 만든다.

core 는 DB 를 직접 모른다. 조회는 `SafetySpotSource`, 쓰기는 `SafetySpotWriter` 인터페이스만 본다. 테스트는 메모리 대역(`FakeSafetySpotSource`)을 쓴다.

CSV 를 해석하는 코드는 storage 가 아니라 core 의 시설별 형식이다: `core-admin-safety-spot/.../domain/csv/<시설명>/XxxCsvFormat.kt`. 업로드와 원본
미리보기가 이 형식 하나로 판정한다.

외부 API 로 받는 코드는 storage 가 아니라 `core/core-safety-spot/.../domain/{streetlamp,securitylamp,safehouse,police}/`에 있다. 무엇이 언제
부르는지는 [EXTERNAL_SERVICES.md](EXTERNAL_SERVICES.md)에 있다.

## 1. 전체 그림

```mermaid
flowchart LR
    CSV["관리자 CSV 업로드"]
    API["외부 API<br/>관리자가 실행"]

    subgraph DB["PostgreSQL + PostGIS"]
        SPOT["safety_spot<br/>source = cdn, upload, api:지역"]
        SLICE["safety_spot_slice<br/>종류별 마지막 업로드의 줄 수, 저장 시각"]
        FILL["safety_spot_fill<br/>외부 API 받기의 진행 위치"]
    end

    CSV -- "바로 반영" --> SPOT
    API -- "없는 좌표만 추가" --> SPOT
    API -. "쪽마다 기록" .-> FILL
    CSV -. "업로드 기록" .-> SLICE
    SPOT --> QUERY["공간 질의<br/>반경, 경로 주변 시설 찾기"]
    CSV -. "원본 보관(미리보기용)" .-> ORIG["data/facility-uploads/originals/{종류}.csv"]
```

출처 조각 하나는 `(type, source)` 쌍이다. 보안등이면 "업로드 조각 1개 + 자치단체마다 API 조각 1개"가 같은 테이블에 있다.

| `source`        | 넣는 곳                | 바뀌는 때                                                      |
|-----------------|------------------------|----------------------------------------------------------------|
| `cdn`           | 지금은 넣는 곳이 없다  | 2026-11-27 까지 기동 때 넣던 행이 운영 DB 에 남아 있을 수 있다 |
| `upload`        | 관리자 CSV 업로드      | 업로드할 때. 그 종류의 `cdn` 행도 지운다                       |
| `api:<지역 키>` | 외부 API 채우기 서비스 | 관리자가 받기를 실행할 때. 추가만 한다                         |

지역 키는 종류마다 다르다. 보안등은 시설마다의 개방자치단체코드, 가로등과 치안시설은 전국 한 덩이 `nationwide`, 지킴이집은 받기를 실행한 범위(`nationwide` 또는 자치단체 코드)다.

## 2. 테이블

`safety_spot`은 시설 한 곳이 한 행이다.

| 컬럼                                                  | 내용                                                            |
|-------------------------------------------------------|-----------------------------------------------------------------|
| `type`, `source`                                      | 시설 종류(`cctv`, `security_lamp` 등)와 출처 조각               |
| `region_code`                                         | 지역 코드. 없을 수 있다                                         |
| `name`, `address`, `phone`, `purpose`, `camera_count` | 마커와 화면에 보이는 값                                         |
| `lat`, `lng`                                          | 위경도                                                          |
| `geog`                                                | `GEOGRAPHY(Point, 4326)` 생성 컬럼. GIST 인덱스로 공간 질의     |
| `lat_e5`, `lng_e5`                                    | 좌표 소수 5자리(약 1.1m) 생성 컬럼. 같은 지점을 가리는 기준이다 |
| `from_api`                                            | `source`가 `api:`로 시작하는지. 생성 컬럼                       |

인덱스는 `geog`의 GIST 하나와 `(type, source)`, `(type, region_code)`, `(type, lat_e5, lng_e5)` B-tree 셋이다. 마지막 것은 유일
인덱스다. 같은 종류의 같은 좌표는 한 행만 들어가고, 넣는 문장은 겹치면 넣지 않는다(`ON CONFLICT ... DO NOTHING`).

`safety_spot_slice`는 종류마다 마지막 업로드를 한 행으로 담는다. 키는 `(type, source)`이고 `row_count`(파일에서 읽어 넘긴 줄 수),
`saved_at`을 담는다. 관리자 시설 현황의 "마지막 갱신"이 이 표를 읽는다. 외부 API 조각은 여기에 기록하지 않는다.

### 종류별 뷰

DB 를 직접 볼 때 종류를 나눠 보려고 `safety_spot` 위에 종류별 뷰 8개를 둔다
(`V202611301200__create_safety_spot_type_views.sql`). 앱 코드는 뷰를 쓰지 않고 `safety_spot`만 읽고 쓴다.

| 뷰                              | `type`              | 테이블 공통 칸 외에 보이는 칸 |
|---------------------------------|---------------------|-------------------------------|
| `safety_spot_cctv`              | `cctv`              | `purpose`, `camera_count`     |
| `safety_spot_bell`              | `emergency_bell`    | 없음                          |
| `safety_spot_security_lamp`     | `security_lamp`     | `phone`                       |
| `safety_spot_street_lamp`       | `lamp`              | 없음                          |
| `safety_spot_police`            | `police`            | `phone`                       |
| `safety_spot_safehouse`         | `safehouse`         | `phone`                       |
| `safety_spot_pedestrian_signal` | `pedestrian_signal` | 없음                          |
| `safety_spot_crime_prone_area`  | `crime_prone_area`  | 없음                          |

- 공통 칸은 `id`, `source`, `region_code`, `name`, `address`, `lat`, `lng`, `created_at`이다. 그 종류에 값이 들어오지 않는 칸은
  뷰에서 뺐다.
- `safety_spot`의 칸을 바꾸거나 지우는 마이그레이션은 이 뷰들도 다시 만들어야 한다. 뷰가 쓰는 칸은 PostgreSQL 이 지우지 못하게 막는다.

```sql
SELECT name, address, purpose, camera_count FROM safety_spot_cctv WHERE region_code = '3000000';
```

접속 설정은 `db-core.yml`이 `BUEONGI_DB_URL`, `BUEONGI_DB_USERNAME`, `BUEONGI_DB_PASSWORD`로 받는다. 비밀번호는 기본값이 없고, `local` 프로파일만
개발용 값 `bueongi`를 준다. 마이그레이션 버전이 시각이라 `spring.flyway.out-of-order: true`로 둔다.

## 3. 서버가 켜질 때

1. Flyway 가 마이그레이션을 적용한다. 처음이면 `postgis` 확장과 세 표를 만든다.
2. Hibernate 가 엔티티(`SafetySpotPoint`)와 테이블이 맞는지 확인한다(`ddl-auto: validate`). 다르면 뜨지 않는다.
3. `SafetySpotCdnFiles`가 `cdn/`(`BUEONGI_FACILITY_DATA_DIR`)에서 안심귀갓길(`safepath/`)과 신선도(`manifest.json`)를 읽어 메모리에
   둔다. 지금은 이 디렉터리가 없어 건너뛴다. 시설은 CDN 에서 읽지 않는다.

업로드분과 API 조각은 DB 에 이미 있으므로 기동 때 다시 읽을 것이 없다.

**확정**: 새 DB 에 bootJar 를 띄워 Flyway 적용과 CDN 가로등 32,005건 반영을 확인했다(2026-11-25, CDN 파일을 지우기 전). 기동 로그 ERROR 0.

## 4. 실행 중에 바뀌는 두 경우

실행 중에 데이터가 바뀌는 길은 둘뿐이고, 둘 다 관리자가 실행한다. 한 번의 쓰기는 한 트랜잭션이다 (`JdbcTemplate.batchUpdate`, 1,000행씩, `reWriteBatchedInserts`).
읽는 쪽은 바뀌기 전이나 바뀐 뒤 둘 중 하나만 본다.

### 4-1. 관리자가 외부 API 받기를 실행할 때

관리자가 `POST /api/admin/safety-spots/{type}/fill`을 부르면 그 종류를 외부 API 로 받아 **없는 좌표만 추가한다**. 경로 요청은 외부 API 를 부르지 않는다. 계약은
[`API.md`](API.md)에 있다.

외부 API 는 쪽 단위로 준다. 한 번 실행에 `maxCalls` 쪽까지만 받고, 쪽마다 진행 위치를 `safety_spot_fill`에 남긴다.

```mermaid
sequenceDiagram
    participant Admin as 관리자
    participant Fill as SafetySpotFillService
    participant Api as 외부 API (공공데이터포털)
    participant DB as PostgreSQL

    Admin->>Fill: 보안등, 범위 3860000, 최대 2번
    Fill->>DB: 진행 위치 읽기 (없으면 1쪽)
    loop 2번 또는 마지막 쪽까지
        Fill->>Api: 자치단체 3860000 보안등 n쪽 요청
        Api-->>Fill: 시설 1,000건
        Fill->>DB: 없는 좌표만 추가 (appendNew)
        Fill->>DB: 진행 위치 저장 (다음 쪽 n+1)
    end
    Fill-->>Admin: calls 2, received 2000, saved 1553, nextPage 3, totalPages 10
```

| `safety_spot_fill` 칸                         | 뜻                                               |
|-----------------------------------------------|--------------------------------------------------|
| `type`, `scope`                               | 종류와 받는 범위. 둘이 합쳐 한 줄                |
| `next_page`                                   | 다음 실행이 받을 쪽                              |
| `total_pages`                                 | 원천이 알려 준 전체 쪽 수. 모르면 NULL           |
| `call_count`, `received_count`, `saved_count` | 1쪽부터 받기 시작한 뒤의 누적                    |
| `completed`                                   | 마지막 쪽까지 받았는지. true 면 더 부르지 않는다 |

중복 판정은 **같은 종류에 좌표 소수 5자리(약 1.1m)가 같은 행이 이미 있는가**다. CDN, 업로드, 전에 받은 API 데이터를 모두 본다. 한 번에 받은 묶음 안에서 좌표가 같은 것도 하나만 들어간다. 위
숫자는 2026-11-28 빈 DB 에 부천시를 받은 실측이고, 10쪽을 다 받으면 9,539건 가운데 7,407건이 들어간다. 다 받은 뒤 처음부터 다시 받으면 전부 중복이라 0건이 들어간다.

전에 받은 API 데이터는 지우지 않는다. 그래서 원천에서 없어진 시설은 DB 에 남고, 같은 좌표의 주소나 전화가 바뀌어도 옛 값이 남는다. 바로잡으려면 CSV 를 올린다(4-2).

받는 범위는 종류마다 다르다.

| 종류             | 받는 범위                                                                   |
|------------------|-----------------------------------------------------------------------------|
| 가로등, 치안시설 | 전국만. 원천이 지역 조건을 받지 않는다                                      |
| 보안등           | 전국 또는 자치단체 하나                                                     |
| 아동안전지킴이집 | 전국(범위 없이 쪽 번호 순서) 또는 자치단체 하나(그 자치단체 CCTV 들의 범위) |

### 4-2. 관리자가 CSV 를 올릴 때

행 하나를 넘길지 정하는 순서와 원본 CSV 파일별 순서도, 건수는 [CSV_TO_DB.md](CSV_TO_DB.md)에 있다.

```mermaid
sequenceDiagram
    participant Admin as 관리자 화면
    participant Upload as SafetySpotUploadService
    participant Disk as 업로드 폴더
    participant DB as PostgreSQL

    Admin->>Upload: 보안등 CSV 업로드
    Upload->>Upload: 헤더 해석, 좌표 변환, 빠진 지역 코드 채우기
    Upload->>Disk: facility-uploads/originals/security_lamp.csv (원본)
    Upload->>DB: 파일 출처 행 교체 + 업로드에 든 지역의 API 조각 삭제 (replaceUpload)
```

업로드는 그 종류의 **파일 출처 행(`upload`, `cdn`)을 대신한다.** 업로드에 든 지역 코드와 같은 API 조각은 지운다. 같은 시설을 좌표만 조금 달리 두 번
세지 않기 위해서다. 다른 지역의 API 조각은 남는다. 남은 API 행과 좌표(소수 5자리)가 같은 줄, 파일 안에서 좌표가 겹치는 줄은 넣지 않는다. 그래서
응답의 `saved`(넘긴 줄 수)보다 실제 행 수가 적을 수 있다. 실측(2026-11-29): CCTV 는 319,164줄을 넘겨 212,936행이 들어간다.

지역 코드가 빈 행은 `RegionCodeFinder`로 채운다. 20km 안에서 지역 코드가 있는 가장 가까운 CCTV 를 KNN(`<->`)으로 찾는다. 업로드는
`CellRegionCodeFinder`(`core-admin-safety-spot`)를 거쳐 약 1km 칸(0.01도)마다 한 번만 묻는다. CCTV 가
먼저 올라가 있어야 찾을 수 있다.

`.gz`로 올려도 되고(한도 128MB, `BUEONGI_FACILITY_UPLOAD_MAX_SIZE`), CCTV 원본은 압축 그대로 올린다. 원본 CSV 는 관리자 CSV 보기 화면용으로
`{BUEONGI_FACILITY_UPLOAD_DIR}/originals/{종류}.csv`에 종류마다 최신 하나만 둔다.

**확정**: 실제 원본을 올려 확인했다(2026-11-25). 같은 파일을 다시 올려도 중복이 생기지 않았다.

| 종류   |   행 수 | 시간(초) |
|--------|--------:|---------:|
| CCTV   | 319,164 |     12.4 |
| 비상벨 |  88,621 |      3.6 |
| 보안등 |  55,458 |      2.6 |

보안등 55,458행은 모두 지역 코드가 채워졌다.

### 원본 CSV 의 새 판이 나오면: 반영 절차

서버는 `data/source/`의 CSV 를 직접 적재하지 않으므로, 새 판은 관리자 화면에서 업로드한다.

1. **CCTV**: 공공데이터포털에서 받은 `CCTV정보.csv`(또는 `.gz` 그대로)를 CCTV 종류로 업로드한다.
2. **보안등**: 파일이 여러 개면 하나로 합쳐 올린다. 업로드는 종류마다 파일 하나이기 때문이다. 머리글이 가장 긴 파일(전국 표준데이터 13칸)을 기준으로 삼고, 칸이 적은 지자체 파일 행은 뒤를 빈칸으로
   채운다.

   ```python
   import csv, gzip, io
   def rows(path):                                   # cp949, utf-8 모두 온다
       raw = gzip.open(path).read() if path.endswith(".gz") else open(path, "rb").read()
       for encoding in ("utf-8-sig", "cp949"):
           try: return list(csv.reader(io.StringIO(raw.decode(encoding))))
           except UnicodeDecodeError: pass
   nation = rows("전국보안등정보표준데이터.csv.gz")       # 머리글 13칸
   merged = nation[:]
   for path in ["경상남도_고성군_보안등정보.csv.gz", "경상북도_칠곡군_보안등정보.csv.gz"]:
       extra = rows(path)                             # 머리글 11칸 - 앞 11칸이 전국과 같은지 확인하고
       assert extra[0] == nation[0][: len(extra[0])]
       merged += [row + [""] * (len(nation[0]) - len(extra[0])) for row in extra[1:]]
   with open("보안등_통합.csv", "w", newline="", encoding="utf-8") as f:
       csv.writer(f).writerows(merged)
   ```

3. **가로등**: 머리글이 다른 두 파일을 머리글 이름 기준으로 합쳐 올린다. 절차는 [가로등 문서](safety-spots/street-lamp.md)에 있다.
4. 받은 원본은 `data/source/`에도 보관해 둔다(관리자 CSV 화면의 원본 미리보기, 출처 추적용).

업로드하면 바로 반영되고 재시작 없이 유지된다. 교체 시각과 건수는 관리자 시설 현황 화면에 남는다.

## 5. 조회: DB 공간 질의

core 는 `SafetySpotSource`의 질의 메서드만 부른다. 구현은 `PostgisSafetySpotStore`다.

| 메서드                  | 하는 일                                                   |
|-------------------------|-----------------------------------------------------------|
| `findAlongPath`         | 경로 양옆 몇 m 안의 시설(`ST_DWithin`, geography 라 미터) |
| `findWithinRadius`      | 한 점에서 반경 안의 시설                                  |
| `findTypesNear`         | 여러 지점 중 어디서든 반경 안에 시설이 있는 종류          |
| `findLastUpload`        | 그 종류의 마지막 업로드 시각과 줄 수                      |
| `findByRegion`          | 지역 코드 하나의 시설                                     |
| `findNearestWithRegion` | 지역 코드가 있는 가장 가까운 시설(KNN `<->`)              |
| `countByOrigin`         | 파일 출처와 API 출처 건수(관리자 현황)                    |
| `countByRegion`         | 지역별 집계(관리자 지역 현황)                             |

`findAlongPath`와 `findWithinRadius`는 종류 여러 개를 한 번에 받는다. 요청 하나가 종류 수만큼 SQL 을 보내지 않게 하기 위해서다. 돌려주는 순서는 요청한 종류
순이고 같은 종류 안에서는 좌표 순이다.

같은 종류의 같은 좌표(소수 5자리)는 넣을 때 한 행만 남으므로 읽을 때 합치지 않는다. 겹치면 **API 출처가 남는다** (업로드가 API 행과 겹치는 줄을 넣지
않는다). 2026-11-29 까지는 행을 다 넣고 조회마다 `DISTINCT ON (lat_e5, lng_e5)`로 합쳤다.

시설 읽기는 `SafetySpotRepository`(JPA, 네이티브 SQL)가 하고, 묶음 넣기와 지역별 집계, 업로드 기록은 `PostgisSafetySpotStore`의 JDBC SQL 이
한다. 수십만 줄을 겹침 없이 넣는 일은 엔티티 저장으로 하지 않는다.

**실측(2026-11-29, 시설 4종 약 34만 행)**: 요청 하나가 보내는 SQL 수와 시간.

| 요청                       | 바꾸기 전     | 바꾼 뒤      |
|----------------------------|---------------|--------------|
| 주변 안심시설(서울시청)    | 10번, 8ms     | 2번, 5ms     |
| 경로(강남역-서울시청 10km) | 181번, 12.8초 | 10번, 0.33초 |
| 경로(시청-종로3가)         | 89번, 0.11초  | 13번, 0.03초 |

10km 경로의 12.8초는 같은 조회 문장이 여섯 번째 실행부터 도형을 모르는 실행 계획으로 굳어 한 번에 1.1초씩 걸린 것이다. 도형을 서브쿼리로 감싸 풀었다
(`SafetySpotRepository.findNear`의 주석).

**확정**: 실측(2026-11-25). 주변 안심시설 API 가 약 16ms(워밍 뒤), 서울 약 3km 경로의 회랑 질의가 종류당 4~20ms 였다.

## 6. 위치 공유 세션: Redis

공유 세션 하나는 Redis 키 넷으로 저장된다. `{토큰}`은 공유 URL 에 들어가는 무작위 문자열이다.

| 키                | 담는 것                                             |
|-------------------|-----------------------------------------------------|
| `share:{토큰}`    | 생성 시각, 만료 시각, 소유자 비밀값, 도착 예정 시각 |
| `location:{토큰}` | 마지막 위치, 남은 거리와 시간                       |
| `route:{토큰}`    | 경로 JSON(`StoredRoute`)                            |
| `viewer:{토큰}`   | 보호자가 보고 있는지                                |

```kotlin
// RedisShareSessionStore.kt:214-230 - 키 이름
const val SESSION_KEY_PREFIX: String = "share:"

fun shareKey(token: String): String {
    return "$SESSION_KEY_PREFIX$token"
}

fun locationKey(token: String): String {
    return "location:$token"
}

fun routeKey(token: String): String {
    return "route:$token"
}

fun viewerKey(token: String): String {
    return "viewer:$token"
}

// RedisShareSessionStore.kt:51 - 만료 시각에 Redis 가 키를 지운다
redis.expire(key, timeLeft)
```

세션은 최대 3시간 뒤 사라진다. 이름, 전화번호 같은 개인정보는 저장하지 않는다.

연결 주소는 `BUEONGI_REDIS_URL`(기본 `redis://localhost:6379`)이고, Spring Boot 자동구성의 `spring.data.redis.url`로
들어간다(`redis-core.yml`). 연결은 첫 사용 때 맺는다. 운영 코드의 저장소는 `RedisShareSessionStore` 하나뿐이고, `InMemoryShareSessionStore`는 테스트
픽스처(`storage/redis-core/src/testFixtures`)에만 있다.

```mermaid
flowchart LR
    APP["앱<br/>공유 만들기, 위치 보고, 경로 올리기"] --> REDIS["Redis<br/>만료 시각에 자동 삭제"]
    REDIS --> GUARD["보호자 화면<br/>위치, 경로 조회"]
    REDIS -. "접근 실패" .-> ERR["503 SHARE_STORE_UNAVAILABLE<br/>위치 공유 API 만"]
```

`/api/health`의 `locationStore`는 항상 `"redis"`다. 저장소 종류를 나타내는 값이지 연결 상태가 아니다.

## 7. 재시작하면 남는 것과 사라지는 것

| 데이터                                   | 저장 위치                                  | 재시작 후                                   |
|------------------------------------------|--------------------------------------------|---------------------------------------------|
| 안심시설(CDN, 업로드, API)               | PostgreSQL(운영 compose 의 `db-data` 볼륨) | 남음                                        |
| 위치 공유 세션                           | Redis                                      | 남음(만료 전까지)                           |
| 업로드 원본 CSV(미리보기용)              | 디스크 `data/facility-uploads/originals/`  | 남음. 컨테이너를 새로 만들면 사라짐         |
| 안심귀갓길, 신선도                       | 메모리(`SafetySpotCdnFiles`)               | 기동 때 CDN 파일에서 다시 읽음(지금은 없음) |
| 시설 교체 기록(마지막 업로드 시각, 건수) | PostgreSQL(`safety_spot_slice`)            | 남음                                        |
