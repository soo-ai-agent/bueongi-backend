# CSV 가 DB 에 저장되는 과정

관리자가 올린 안심시설 CSV 가 어떤 파일의 어떤 메서드를 거쳐 PostgreSQL 의 `safety_spot` 행이 되는지 정리한다.  
앞부분은 모든 종류에 공통인 순서와 위치를 맞추는 과정이고, 뒷부분은 `data/source/`에 보관한 원본 CSV 하나하나가 그 순서에서 어떻게 갈리는지다.

관련 문서:

- [DATA_STORAGE.md](DATA_STORAGE.md)(테이블 구조)
- [API.md](API.md)
- [원본 CSV 원장](../data/source/README.md)
- [안심시설별 문서](safety-spots/)

> 기준: 2026-12-01, `main`(한국 범위 검사 반영)<br>
> 건수: 빈 DB(PostgreSQL 16 + PostGIS)에 서버를 띄우고 `data/source` 원본을 실제로 올려 잰 값

## 한눈에 보기

CSV 는 서버가 스스로 읽지 않는다.  
관리자가 `POST /api/admin/safety-spot-types/{type}/uploads`로 올릴 때만 DB 에 들어간다.  
아래 건수는 파일을 하나씩 따로 올려 잰 값이다.

| 원본 CSV                                                     | 올리는 종류      | 읽은 줄 | 넘긴 줄 | 빠진 줄 |   DB 행 |
|--------------------------------------------------------------|------------------|--------:|--------:|--------:|--------:|
| `cctv/CCTV정보.csv.gz`                                       | `cctv`           | 377,278 | 319,140 |  58,138 | 212,915 |
| `bell/안전비상벨위치정보.csv.gz`                             | `emergency_bell` |  88,634 |  88,602 |      32 |  75,045 |
| `lamp/전국보안등정보표준데이터.csv.gz`                       | `security_lamp`  |  50,000 |  44,909 |   5,091 |  38,790 |
| `lamp/경상남도_고성군_보안등정보.csv.gz`                     | `security_lamp`  |  10,054 |  10,054 |       0 |   8,939 |
| `lamp/경상북도_칠곡군_보안등정보.csv.gz`                     | `security_lamp`  |     496 |     496 |       0 |     496 |
| `street-lamp/서울_가로등_위치정보.csv.gz`                    | `lamp`           |  19,316 |  19,291 |      25 |  19,289 |
| `street-lamp/전국스마트가로등표준데이터.csv.gz`              | `lamp`           |  12,714 |  12,714 |       0 |  12,457 |
| `police/경찰청_전국 지구대 파출소 주소 현황_20251231.csv.gz` | `police`         |   2,047 |       0 |   2,047 |       0 |

- 읽은 줄은 머리글과 빈 줄을 뺀 데이터 줄 수다(응답의 `received`).
- 넘긴 줄은 좌표와 종류별 규칙을 통과해 DB 로 넘긴 줄 수다(응답의 `saved`).  
  빠진 줄은 응답의 `skipped`다.
- DB 행은 실제로 `safety_spot`에 생긴 행 수다.  
  같은 종류에서 좌표 소수 5자리(약 1.1m)가 같은 줄은 한 행만 들어가므로 넘긴 줄보다 적다.
- 같은 종류를 다시 올리면 먼저 올린 것을 대신한다.  
  그래서 보안등과 가로등은 파일을 하나로 합쳐 올린다 ([보안등](#보안등-파일-3개), [가로등](#가로등-파일-2개)).

## 공통 순서

요청 하나가 다섯 단계로 흐른다.  
`UploadService.upload`가 위에서 아래로 차례로 부른다.  
아래는 그 본문에서 로그와 응답을 빼고 단계 번호를 붙인 것이다.  
2 단계(위치 맞추기)는 1 단계 안에서 줄마다 일어난다.

```kotlin
val csvBytes: ByteArray = unzipIfNeeded(bytes)
val result: SafetySpotCsvReadResult = SafetySpotCsv.open(csvBytes, type).readPoints() // 1, 2. CSV 를 시설 목록으로
if (result.points.isEmpty()) {
    throw EmptySafetySpotUploadException(received = result.received)
}
val regionCodeFiller = UploadRegionCodeFiller(regionCodeFinder)
val points: List<SafetySpotPoint> = regionCodeFiller.fill(result.points)    // 3. 지역 코드 채우기
safetySpotWriter.replaceUpload(type, points)                                // 4. DB 교체
uploadStore.saveOriginal(type, csvBytes)                                    // 5. 원본 저장
```

### 1. CSV 를 시설 목록으로 읽기

```mermaid
sequenceDiagram
    autonumber
    actor A as 관리자
    participant C as UploadController
    participant U as UploadService
    participant R as SafetySpotCsv
    participant T as CsvTable
    participant F as SafetySpotCsvFormat
    participant L as SafetySpotCsvLocationReader

    A->>C: POST /api/admin/safety-spot-types/(type)/uploads
    Note right of C: (type)은 StringToSafetySpotTypeConverter 가 바꾼다.<br/>모르는 종류면 400 UNKNOWN_SAFETY_SPOT_TYPE
    C->>U: upload(type, file.bytes)
    U->>U: unzipIfNeeded(bytes)
    U->>R: SafetySpotCsv.open(csvBytes, type)
    R->>F: csvFormatOf(type)
    R->>T: CsvTable.read(bytes)
    T->>T: toCsvText(bytes): UTF-8, 안 되면 CP949
    T->>T: CsvRowSplitter.split(text), withoutBlankRows(rows)
    T-->>R: CsvTable(header, rows)
    U->>R: readPoints()
    loop 데이터 줄마다
        R->>F: readRow(table, row)
        F->>L: read(table, row)
        L->>T: text(row, 위도와 경도 머리글)
        alt 좌표가 없거나 범위 밖
            F-->>R: SafetySpotCsvRowResult.Skipped(NO_COORDINATE)
        else 좌표가 있음
            F->>T: text(row, 목적 머리글)
            F->>F: isSecurityPurpose(purpose)
            F->>T: text(row, 이름, 주소, 전화, 카메라대수, 지역 코드 머리글)
            F-->>R: SafetySpotCsvRowResult.Loaded(SafetySpotPoint) 또는 Skipped
        end
    end
    R-->>U: SafetySpotCsvReadResult(coordSystem, received, points)
    Note right of U: points 가 비면 EmptySafetySpotUploadException<br/>400 VALIDATION_FAILED, DB 와 원본 모두 그대로
```

- 파일은 `.csv`와 `.csv.gz`를 모두 받는다.  
  앞 두 바이트가 gzip 표시(`1f 8b`)면 풀어서 읽는다(`unzipIfNeeded`).
- UTF-8 파일 맨 앞의 표시(BOM)는 떼고 읽는다.  
  UTF-8 로 읽히지 않는 파일은 CP949 로 읽는다(`toCsvText`).
- 따옴표로 감싼 칸 안의 쉼표와 줄바꿈은 칸을 나누지 않는다(`CsvRowSplitter`).
- 머리글 이름은 종류마다 후보가 정해져 있고, 앞의 후보부터 찾아 처음 있는 칸을 쓴다(`CsvTable.text`).
- 종류별로 빼는 규칙은 CCTV 하나뿐이다.  
  `설치목적구분`이 생활방범, 다목적, 어린이보호, 차량방범이 아니면 뺀다(`SafetySpotCsvFormat`의 `securityPurposes`).
- 지역 코드 칸은 `개방자치단체코드`, 없으면 `제공기관코드`다.  
  이 단계에서는 칸 값 그대로이고, 칸이 없거나 비면 `null`로 남는다.
- 관리자 CSV 보기 화면도 같은 판정(`readRow`)을 쓴다.  
  보기에서는 지역 코드를 채우지 않는다.

### 2. 위치를 하나로 맞추기

CSV 마다 좌표가 담긴 칸과 좌표계가 다르다.  
`SafetySpotCsvLocationReader.read`가 줄마다 좌표를 **WGS84 위경도 하나로** 맞추고, DB 는 그 위경도로 공간 질의용 열과 겹침 판단용 열을 만든다.

```mermaid
flowchart TD
    A["CSV 한 줄"] --> R["SafetySpotCsvLocationReader.read"]
    R --> B{"readLatLng<br/>hasLatLng: 위도, 경도 칸이 있는가"}
    B -- "예: CCTV, 비상벨, 보안등, 가로등" --> C["numberAt(위도), numberAt(경도)<br/>WGS84 그대로 읽는다"]
    B -- "아니오" --> D{"X좌표, Y좌표 값이 있는가"}
    D -- "아니오: 치안시설 원본" --> N["null: NO_COORDINATE"]
    D -- "예" --> E{"형식의 좌표계<br/>xyCoordSystem"}
    E -- "EPSG5179: 치안시설" --> F["Epsg5179.toWgs84(x, y)"]
    E -- "EPSG5174: 비상벨 옛 판" --> G["Epsg5174.toWgs84(x, y)"]
    C --> H{"isInKorea<br/>위도 33~39, 경도 124~132"}
    F --> H
    G --> H
    H -- "범위 밖, 숫자 아님" --> N
    H -- "통과" --> I["GeoPoint(lat, lng)<br/>소수는 원본 그대로"]
    I --> J["DB lat, lng<br/>DOUBLE PRECISION"]
    J --> K["생성 열 geog<br/>ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography"]
    J --> L["생성 열 lat_e5, lng_e5<br/>round(값 x 100000), 유일 키 (type, lat_e5, lng_e5)"]
```

- 맞추는 것은 좌표계다.  
  평면좌표(X, Y)는 위경도로 바꾸고, 응답의 `coordSystem`은 이 CSV 를 실제로 읽은 좌표계를 알린다.
- 범위도 하나로 맞춘다.  
  위경도 칸을 읽든 평면좌표를 바꾸든 한국 범위(위도 33~39, 경도 124~132) 밖이면 뺀다(`isInKorea`).  
  외부 API 로 받은 좌표도 같은 범위로 거르므로, 들어오는 길과 상관없이 기준이 같다.  
  원본에 있는 잘못된 좌표(예: 서울특별시 강북구청이 경도 120.0)가 여기서 빠진다.  
  실측(2026-12-01): CCTV 24줄, 비상벨 19줄.  
  2026-12-01 전에는 위경도 칸을 읽는 길이 지구 전체 범위만 보아 이 줄들이 들어갔다.
- 소수 자리는 자르지 않는다.  
  `lat`, `lng`는 원본 값 그대로이고, 같은 지점인지는 소수 5자리(약 1.1m)인 `lat_e5`, `lng_e5`로만 본다.  
  앱은 넣기 전에 같은 값을 `SafetySpotCoordKey.of`(`Math.rint`)로 계산해 겹침을 거른다(4 단계).
- 거리 질의는 `geog`(구면, 미터)로 한다.  
  위도에 따라 칸 크기가 달라지는 문제가 없다.
- 위도와 경도가 서로 바뀐 줄을 바로잡지 않는다.  
  한국 범위 밖이 되어 빠진다.  
  외부 API 의 평면좌표만 X, Y 가 바뀐 경우를 알아본다 (`KoreanProjectedCoordinate`).

### 3. 지역 코드 채우기

```mermaid
sequenceDiagram
    autonumber
    participant U as UploadService
    participant RF as UploadRegionCodeFiller
    participant RC as RegionCodeFinder
    participant P as PostgisSafetySpotStore
    participant J as SafetySpotRepository

    U->>RF: UploadRegionCodeFiller(regionCodeFinder).fill(points)
    loop 시설마다
        alt regionCode 가 있음
            RF->>RF: 그대로 둔다
        else regionCode 가 null
            RF->>RF: findByCell(point): 약 1km 칸마다 한 번만
            RF->>RC: find(point.toGeoPoint())
            RC->>P: findNearestWithRegion(CCTV, point, 20km)
            P->>J: findNearestWithRegion(type, wkt, meters): 네이티브 SQL
            J-->>RC: 가장 가까운 CCTV
            RC-->>RF: 그 CCTV 의 regionCode(없으면 null)
            RF->>RF: point.copy(regionCode = ...)
        end
    end
    RF-->>U: List(SafetySpotPoint)
```

- 좌표로 찾는 지역 코드는 20km 안에서 가장 가까운 CCTV 의 `개방자치단체코드`다.  
  약 1km 칸(위경도 소수 2자리)마다 한 번만 찾는다.
- CCTV 가 먼저 DB 에 있어야 찾을 수 있다.  
  그래서 CCTV 를 가장 먼저 올린다.  
  못 찾으면 지역 코드는 빈 채로 들어간다.

### 4. DB 교체

```mermaid
sequenceDiagram
    autonumber
    participant U as UploadService
    participant P as PostgisSafetySpotStore
    participant J as SafetySpotRepository
    participant E as EntityManager
    participant UR as SafetySpotUploadRecordRepository

    U->>P: replaceUpload(type, points)
    P->>P: regionCodesOf(points)
    P->>P: transactions.executeWithoutResult 시작
    P->>J: deleteByTypeAndOrigin(type, UPLOAD): JPQL DELETE
    opt 지역 코드가 하나라도 있으면
        P->>J: deleteByTypeAndOriginAndApiScopeIn(type, API, regionCodes)
    end
    P->>P: insertNew(type, points, UPLOAD, apiScope = null)
    loop 1,000개 묶음마다
        P->>P: withoutTakenCoords(type, chunk)
        P->>J: findCoordKeys(type, 묶음의 latE5 들): JPQL
        P->>P: SafetySpotCoordKey.of(point)로 DB 와 묶음 안 겹침 빼기
        loop 새 좌표의 시설마다
            P->>E: persist(point.copy(origin, apiScope))
        end
        P->>E: flush(): INSERT 1,000행을 한 번에
        P->>E: clear()
    end
    P->>UR: save(SafetySpotUploadRecord(type, rowCount, now))
    P->>P: 트랜잭션 끝(commit)
    Note right of P: 도중에 실패하면 지운 것까지 모두 되돌아간다
```

- 같은 좌표는 소수 5자리(약 1.1m)까지 같은 것이다.  
  파일 안에서 겹치는 줄과, 남아 있는 API 행과 겹치는 줄이 여기서 걸린다.
- `id`는 시퀀스 `safety_spot_id_seq`에서 1,000개씩 미리 받아 두어, `flush` 한 번에 INSERT 가 묶여 나간다.
- 지우기와 넣기가 한 트랜잭션이라, 도중에 실패하면 올리기 전 상태로 남는다.  
  읽는 쪽은 바뀌기 전이나 바뀐 뒤 하나만 본다.
- 다른 종류의 행과 다른 지역의 API 행은 건드리지 않는다.

### 5. 원본 저장과 응답

```mermaid
sequenceDiagram
    autonumber
    participant U as UploadService
    participant O as SafetySpotUploadStore
    participant C as UploadController

    U->>O: saveOriginal(type, csvBytes)
    O->>O: File.writeBytesSafely: 임시 파일에 쓰고 바꿔 끼운다
    Note right of O: originals/(type).csv, 종류마다 최신 하나
    U->>U: log.info(received, saved, skipped)
    U-->>C: UploadResponse.from(type, result, saved)
    C-->>C: 200 (type, coordSystem, received, saved, skipped)
```

- 디스크에 두는 원본은 관리자 CSV 보기 화면용이다.  
  종류마다 최신 하나만 남는다.  
  운영 배포에서는 `facility-uploads` 볼륨에 있다.
- 원본은 DB 를 바꾼 뒤에 둔다.  
  DB 에 넣다가 실패하면 원본도 올리기 전 그대로라, 보기 화면이 DB 와 어긋나지 않는다.

### CSV 칸이 DB 열이 되는 자리

| `safety_spot` 열           | 넣는 값                                               |
|----------------------------|-------------------------------------------------------|
| `type`                     | 올린 경로의 `{type}`                                  |
| `origin`                   | `upload`                                              |
| `api_scope`                | NULL(외부 API 로 받은 행만 받은 범위를 담는다)        |
| `lat`, `lng`               | 위도, 경도 칸. 없으면 X좌표, Y좌표를 바꾼 값          |
| `name`                     | 종류별 이름 칸. 없으면 NULL                           |
| `address`                  | 종류별 주소 칸. 없으면 NULL                           |
| `phone`                    | 치안시설의 `전화번호` 칸. 나머지 종류는 NULL          |
| `purpose`                  | CCTV 의 `설치목적구분`. 나머지 종류는 NULL            |
| `camera_count`             | CCTV 의 `카메라대수`. 0 이하이거나 숫자가 아니면 NULL |
| `region_code`              | 지역 코드 칸. 없으면 좌표로 찾은 값                   |
| `geog`, `lat_e5`, `lng_e5` | DB 가 `lat`, `lng`에서 만든다(생성 열)                |
| `id`, `created_at`         | DB 가 붙인다                                          |

칸의 값은 앞뒤 공백을 떼고 넣는다.  
빈 칸은 NULL 이다.

## 파일별 순서

파일마다 실제 CSV 의 필드를 먼저 적고, 그 뒤에 순서도를 둔다.  
표의 "첫 줄의 값"은 그 파일의 첫 데이터 줄이고, `safety_spot` 열이 `-`인 필드는 서버가 읽지 않는다.

CSV 마다 갈리는 곳은 다섯 군데다.  
형식(`csvFormatOf`), 좌표를 읽는 길(`SafetySpotCsvLocationReader.read`), 종류별로 빼는 줄(`isSecurityPurpose`)이 셋이다.  
나머지 둘은 지역 코드 채우기(`UploadRegionCodeFiller.fill`)와 넘길 줄이 없을 때의 400 이다.  
순서도는 그 갈래만 메서드 이름으로 그리고, 나머지 공통 호출은 한 칸으로 줄였다.

| CSV                       | 형식(`SafetySpotCsvFormat`)  | `location`이 읽는 칸     | 목적으로 빼는 줄       | 지역 코드 채우기    |
|---------------------------|------------------------------|--------------------------|------------------------|---------------------|
| `cctv/CCTV정보`           | `csvFormatOf(CCTV)`          | `WGS84위도`, `WGS84경도` | 방범 목적 4종이 아니면 | 없음(칸 값 사용)    |
| `bell/안전비상벨위치정보` | `csvFormatOf(BELL)`          | `WGS84위도`, `WGS84경도` | 없음                   | 없음(칸 값 사용)    |
| `lamp/` 3개               | `csvFormatOf(SECURITY_LAMP)` | `위도`, `경도`           | 없음                   | 고성군, 칠곡군 파일 |
| `street-lamp/` 2개        | `csvFormatOf(STREET_LAMP)`   | `위도`, `경도`           | 없음                   | 서울 파일           |
| `police/` 지구대 파출소   | `csvFormatOf(POLICE)`        | 없음(좌표 칸이 없다)     | 부르지 않음            | 부르지 않음         |

### CCTV

`cctv/CCTV정보.csv.gz`를 `cctv`로 올린다.  
CP949, 18칸이다.

| 필드               | 첫 줄의 값                     | `safety_spot` 열 |
|--------------------|--------------------------------|------------------|
| `개방자치단체코드` | `3000000`                      | `region_code`    |
| `관리번호`         | `202630000000800991`           | -                |
| `관리기관명`       | 서울특별시 종로구청            | `name`           |
| `소재지도로명주소` | 서울특별시 종로구 숭인동2길 30 | -                |
| `소재지지번주소`   | (빈 칸)                        | `address`        |
| `설치목적구분`     | 생활방범                       | `purpose`        |
| `카메라대수`       | `3`                            | `camera_count`   |
| `카메라화소수`     | `200`                          | -                |
| `촬영방면정보`     | 360도 전방면                   | -                |
| `보관일수`         | `30`                           | -                |
| `설치연월`         | `201312`                       | -                |
| `관리기관전화번호` | 02-2148-3033                   | -                |
| `WGS84위도`        | `37.57814`                     | `lat`            |
| `WGS84경도`        | `127.0202`                     | `lng`            |
| `데이터기준일자`   | 2026-05-18                     | -                |
| `데이터갱신구분`   | (빈 칸)                        | -                |
| `데이터갱신시점`   | 2026-05-19 22:58:23            | -                |
| `최종수정시점`     | 2026-05-18 15:24:22            | -                |

```mermaid
flowchart TD
    A["CCTV정보.csv.gz 377,278줄"] --> B["csvFormatOf(CCTV)"]
    B --> C["읽는 머리글<br/>WGS84위도, WGS84경도, 관리기관명, 소재지지번주소,<br/>설치목적구분, 카메라대수, 개방자치단체코드"]
    C --> D["SafetySpotCsvFormat.readRow"]
    D --> E{"SafetySpotCsvLocationReader.read<br/>위경도 칸, 한국 범위 안인가"}
    E -- "null 28줄" --> S1["SafetySpotCsvRowResult.Skipped(NO_COORDINATE)"]
    E -- "좌표" --> F{"isSecurityPurpose<br/>목적이 securityPurposes 에 있는가"}
    F -- "아니오 58,110줄" --> S2["SafetySpotCsvRowResult.Skipped(NOT_SECURITY_PURPOSE)"]
    F -- "예 319,140줄" --> G["SafetySpotCsvRowResult.Loaded(SafetySpotPoint)<br/>regionCode = 개방자치단체코드"]
    G --> H["UploadRegionCodeFiller.fill<br/>모두 regionCode 가 있어 그대로"]
    H --> I["PostgisSafetySpotStore.replaceUpload"]
    I --> J{"withoutTakenCoords<br/>findCoordKeys, SafetySpotCoordKey.of"}
    J -- "겹침 106,225줄" --> S3["persist 하지 않는다"]
    J -- "새 좌표" --> K["EntityManager.persist, flush<br/>safety_spot 212,915행"]
    K --> L["SafetySpotUploadStore.saveOriginal<br/>originals/cctv.csv"]
```

- 한 지점에 카메라가 여러 대면 원본이 줄을 나눠 주므로 같은 좌표가 많다.  
  그 줄들이 한 행으로 줄어든다.
- 212,915행 모두 지역 코드가 있다.  
  다른 종류가 좌표로 지역 코드를 찾을 때 이 행들이 기준이 된다.  
  그래서 CCTV 를 먼저 올린다.
- 주소는 `소재지지번주소`만 읽는다.  
  첫 줄처럼 지번주소가 빈 줄은 주소가 NULL 로 들어간다.
- 업로드에 지역 코드가 있으므로 `deleteByTypeAndOriginAndApiScopeIn`도 불린다.  
  CCTV 는 외부 API 받기가 없어 지울 행은 없다.
- 빠진 28줄 가운데 24줄은 좌표가 숫자이지만 한국 범위 밖이다([2. 위치를 하나로 맞추기](#2-위치를-하나로-맞추기)).

### 비상벨

`bell/안전비상벨위치정보.csv.gz`를 `emergency_bell`로 올린다.  
CP949, 24칸이다.

| 필드                 | 첫 줄의 값                         | `safety_spot` 열 |
|----------------------|------------------------------------|------------------|
| `개방자치단체코드`   | `3000000`                          | `region_code`    |
| `관리번호`           | `202630000000900002`               | -                |
| `안전비상벨관리번호` | 화장실-002호                       | -                |
| `설치목적`           | 약자보호                           | -                |
| `설치장소유형`       | 화장실                             | -                |
| `설치위치`           | 서울시 종로구 보건소 화장실        | `name`           |
| `소재지도로명주소`   | 서울특별시 종로구 자하문로 19길 36 | -                |
| `소재지지번주소`     | 서울특별시 종로구 옥인동 45-30     | `address`        |
| `WGS84위도`          | `37.5732`                          | `lat`            |
| `WGS84경도`          | `127.0016`                         | `lng`            |
| `연계방식`           | 양방향                             | -                |
| `경찰연계유무`       | N                                  | -                |
| `경비업체연계유무`   | N                                  | -                |
| `관리사무소연계유무` | Y                                  | -                |
| `부가기능`           | 통화, 경보                         | -                |
| `안전비상벨설치연도` | `2024`                             | -                |
| `최종점검일자`       | 2026-05-18                         | -                |
| `최종점검결과구분`   | Y                                  | -                |
| `관리기관명`         | 종로구 보건소 보건정책과           | -                |
| `관리기관전화번호`   | 02-2148-3516                       | -                |
| `데이터기준일자`     | 2026-05-18                         | -                |
| `데이터갱신구분`     | (빈 칸)                            | -                |
| `데이터갱신시점`     | 2026-05-19 22:58:29                | -                |
| `최종수정시점`       | 2026-05-18 15:26:20                | -                |

```mermaid
flowchart TD
    A["안전비상벨위치정보.csv.gz 88,634줄"] --> B["csvFormatOf(BELL)"]
    B --> C["읽는 머리글<br/>WGS84위도, WGS84경도, 설치위치, 소재지지번주소,<br/>개방자치단체코드"]
    C --> D["SafetySpotCsvFormat.readRow"]
    D --> E{"SafetySpotCsvLocationReader.read<br/>위경도 칸, 한국 범위 안인가"}
    E -- "null 32줄" --> S1["SafetySpotCsvRowResult.Skipped(NO_COORDINATE)"]
    E -- "좌표 88,602줄" --> F["isSecurityPurpose: 거르는 목적 없음, true<br/>SafetySpotCsvRowResult.Loaded(SafetySpotPoint)"]
    F --> G["UploadRegionCodeFiller.fill<br/>모두 regionCode 가 있어 그대로"]
    G --> H["PostgisSafetySpotStore.replaceUpload"]
    H --> I{"withoutTakenCoords"}
    I -- "겹침 13,557줄" --> S2["persist 하지 않는다"]
    I -- "새 좌표" --> J["EntityManager.persist, flush<br/>safety_spot 75,045행"]
    J --> K["SafetySpotUploadStore.saveOriginal<br/>originals/emergency_bell.csv"]
```

- 비상벨 형식의 좌표계는 EPSG:5174 지만, 이 파일은 `WGS84위도`, `WGS84경도` 칸이 있어 X, Y 를 바꾸는 길로는 가지 않는다.  
  응답의 `coordSystem`도 `wgs84`다.  
  위도, 경도 칸이 없는 옛 판 CSV 만 EPSG:5174 로 바꿔 읽는다.
- 빠진 32줄 가운데 19줄은 좌표가 숫자이지만 한국 범위 밖이다([2. 위치를 하나로 맞추기](#2-위치를-하나로-맞추기)).

### 보안등: 파일 3개

`lamp/` 폴더의 세 파일을 `security_lamp`로 올린다.  
전국 파일(`전국보안등정보표준데이터.csv.gz`)은 CP949, 13칸이다.

| 필드               | 첫 줄의 값                        | `safety_spot` 열 |
|--------------------|-----------------------------------|------------------|
| `보안등위치명`     | 대관령048                         | `name`           |
| `설치개수`         | `1`                               | -                |
| `소재지도로명주소` | (빈 칸)                           | -                |
| `소재지지번주소`   | 강원도 평창군 대관령면 유천리 804 | `address`        |
| `위도`             | `37.65835875`                     | `lat`            |
| `경도`             | `128.5989934`                     | `lng`            |
| `설치연도`         | (빈 칸)                           | -                |
| `설치형태`         | (빈 칸)                           | -                |
| `관리기관전화번호` | 033-330-2394                      | -                |
| `관리기관명`       | 강원도 평창군청                   | -                |
| `데이터기준일자`   | 2022-09-29                        | -                |
| `제공기관코드`     | `4281000`                         | `region_code`    |
| `제공기관명`       | 강원특별자치도 평창군             | -                |

자치단체 파일 둘(`경상남도_고성군_보안등정보.csv.gz`, `경상북도_칠곡군_보안등정보.csv.gz`)은 UTF-8 이고 위 표의 앞 11칸만 있다.  
`제공기관코드`, `제공기관명`이 없어 지역 코드를 좌표로 찾는다.

```mermaid
flowchart TD
    A["보안등_통합.csv 60,550줄<br/>전국 + 고성군 + 칠곡군"] --> B["csvFormatOf(SECURITY_LAMP)"]
    B --> C["읽는 머리글<br/>위도, 경도, 보안등위치명, 소재지지번주소, 제공기관코드"]
    C --> D["SafetySpotCsvFormat.readRow"]
    D --> E{"SafetySpotCsvLocationReader.read<br/>위경도 칸, 한국 범위 안인가"}
    E -- "null 5,091줄, 모두 전국 파일" --> S1["SafetySpotCsvRowResult.Skipped(NO_COORDINATE)"]
    E -- "좌표 55,459줄" --> F["isSecurityPurpose: 거르는 목적 없음, true<br/>SafetySpotCsvRowResult.Loaded(SafetySpotPoint)"]
    F --> G{"UploadRegionCodeFiller.fill<br/>regionCode 가 있는가"}
    G -- "전국 파일: 제공기관코드" --> H["그대로"]
    G -- "고성군, 칠곡군: null" --> R["findByCell<br/>RegionCodeFinder.find<br/>findNearestWithRegion(CCTV, 20km)"]
    H --> I["PostgisSafetySpotStore.replaceUpload"]
    R --> I
    I --> J{"withoutTakenCoords"}
    J -- "겹침 7,234줄" --> S2["persist 하지 않는다"]
    J -- "새 좌표" --> K["EntityManager.persist, flush<br/>safety_spot 48,225행"]
    K --> L["SafetySpotUploadStore.saveOriginal<br/>originals/security_lamp.csv"]
```

파일별로 따로 올렸을 때와 합쳐 올렸을 때의 건수다.

| 올린 파일    | 읽은 줄 | 넘긴 줄 |  DB 행 |
|--------------|--------:|--------:|-------:|
| 전국         |  50,000 |  44,909 | 38,790 |
| 고성군       |  10,054 |  10,054 |  8,939 |
| 칠곡군       |     496 |     496 |    496 |
| 셋을 합친 것 |  60,550 |  55,459 | 48,225 |

- 업로드는 종류마다 파일 하나다.  
  따로 올리면 나중 파일이 앞의 것을 지우므로, 셋을 하나로 합쳐 올린다.  
  합치는 방법은 [DATA_STORAGE.md](DATA_STORAGE.md)의 "원본 CSV 의 새 판이 나오면"에 있다.
- 합쳐 올린 48,225행 모두 지역 코드가 있다(자치단체 16곳).  
  고성군과 칠곡군 줄은 CCTV 를 먼저 올려 두었기 때문에 찾았다.
- 외부 API 로 받은 보안등 행 가운데 이번 업로드에 든 지역의 것은 `deleteByTypeAndOriginAndApiScopeIn`이 지운다.

### 가로등: 파일 2개

`street-lamp/` 폴더의 두 파일을 `lamp`로 올린다.  
둘 다 CP949 다.

서울 파일(`서울_가로등_위치정보.csv.gz`)은 3칸이다.  
지역 코드 칸이 없어 좌표로 찾는다.

| 필드       | 첫 줄의 값      | `safety_spot` 열 |
|------------|-----------------|------------------|
| `관리번호` | 가락지하차도-01 | `name`           |
| `위도`     | `37.495254`     | `lat`            |
| `경도`     | `127.107417`    | `lng`            |

스마트가로등 파일(`전국스마트가로등표준데이터.csv.gz`)은 27칸이다.  
이름으로 읽는 칸이 없어 `name`은 NULL 이다.

| 필드                   | 첫 줄의 값                       | `safety_spot` 열 |
|------------------------|----------------------------------|------------------|
| `스마트가로등유형`     | `1`                              | -                |
| `시도명`               | 경상북도                         | -                |
| `시군구명`             | 김천시                           | -                |
| `도로명`               | 아포대로                         | -                |
| `소재지도로명주소`     | (빈 칸)                          | -                |
| `소재지지번주소`       | 경상북도 김천시 남면 초곡리 1040 | `address`        |
| `위도`                 | `36.141564`                      | `lat`            |
| `경도`                 | `128.185039`                     | `lng`            |
| `스마트가로등형태`     | `1`                              | -                |
| `점등상태여부`         | Y                                | -                |
| `센서종류`             | 동작감지센서                     | -                |
| `센싱정보서비스`       | (빈 칸)                          | -                |
| `CCTV유무`             | N                                | -                |
| `WiFi유무`             | N                                | -                |
| `GPS수신기유무`        | N                                | -                |
| `비콘유무`             | N                                | -                |
| `조명제어여부`         | Y                                | -                |
| `위급상황신고가능여부` | N                                | -                |
| `앱서비스명`           | (빈 칸)                          | -                |
| `앱서비스제공내용`     | (빈 칸)                          | -                |
| `기타서비스`           | (빈 칸)                          | -                |
| `설치연도`             | `2024`                           | -                |
| `관리기관명`           | 경상북도 김천시                  | -                |
| `관리기관전화번호`     | 054-420-6891                     | -                |
| `데이터기준일자`       | 2026-05-07                       | -                |
| `제공기관코드`         | `5060000`                        | `region_code`    |
| `제공기관명`           | 경상북도 김천시                  | -                |

```mermaid
flowchart TD
    A["가로등_통합.csv 32,030줄<br/>서울 + 스마트가로등"] --> B["csvFormatOf(STREET_LAMP)"]
    B --> C["읽는 머리글<br/>위도, 경도, 관리번호, 소재지지번주소, 제공기관코드"]
    C --> D["SafetySpotCsvFormat.readRow"]
    D --> E{"SafetySpotCsvLocationReader.read<br/>위경도 칸, 한국 범위 안인가"}
    E -- "null 25줄, 모두 서울 파일" --> S1["SafetySpotCsvRowResult.Skipped(NO_COORDINATE)"]
    E -- "좌표 32,005줄" --> F["isSecurityPurpose: 거르는 목적 없음, true<br/>SafetySpotCsvRowResult.Loaded(SafetySpotPoint)"]
    F --> G{"UploadRegionCodeFiller.fill<br/>regionCode 가 있는가"}
    G -- "스마트가로등: 제공기관코드" --> H["그대로"]
    G -- "서울: null" --> R["findByCell<br/>RegionCodeFinder.find<br/>findNearestWithRegion(CCTV, 20km)"]
    H --> I["PostgisSafetySpotStore.replaceUpload"]
    R --> I
    I --> J{"withoutTakenCoords"}
    J -- "겹침 259줄" --> S2["persist 하지 않는다"]
    J -- "새 좌표" --> K["EntityManager.persist, flush<br/>safety_spot 31,746행"]
    K --> L["SafetySpotUploadStore.saveOriginal<br/>originals/lamp.csv"]
```

| 올린 파일    | 읽은 줄 | 넘긴 줄 |  DB 행 |
|--------------|--------:|--------:|-------:|
| 서울         |  19,316 |  19,291 | 19,289 |
| 스마트가로등 |  12,714 |  12,714 | 12,457 |
| 둘을 합친 것 |  32,030 |  32,005 | 31,746 |

- 두 파일은 머리글이 달라 머리글 이름 기준으로 합친다.  
  방법은 [가로등 문서](safety-spots/street-lamp.md)의 "갱신 방법"에 있다.
- 서울 파일에서 빠진 25줄은 위도가 `0`이고 경도가 범위 밖 숫자인 줄이다.
- 이름은 `보안등위치명`을 먼저 찾고 없으면 `관리번호`를 쓴다.  
  스마트가로등 줄은 둘 다 없어 `name`이 NULL 이다.

### 치안시설

`police/경찰청_전국 지구대 파출소 주소 현황_20251231.csv.gz`를 `police`로 올리면 들어가지 않는다.  
CP949, 6칸이고 좌표 칸이 없다.

| 필드     | 첫 줄의 값                    | `safety_spot` 열 |
|----------|-------------------------------|------------------|
| `연번`   | `1`                           | -                |
| `시도청` | 서울청                        | -                |
| `경찰서` | 서울중부                      | -                |
| `관서명` | 을지                          | -                |
| `구분`   | 지구대                        | -                |
| `주소`   | 서울특별시 중구 퇴계로49길 13 | -                |

```mermaid
flowchart TD
    A["지구대 파출소 주소 현황.csv.gz 2,047줄"] --> B["csvFormatOf(POLICE)"]
    B --> C["읽는 머리글<br/>관서명, 주소 만 있음<br/>위도, 경도, X좌표, Y좌표 칸 없음"]
    C --> D["SafetySpotCsvFormat.readRow"]
    D --> E{"SafetySpotCsvLocationReader.read<br/>readLatLng: 위경도 칸도 X, Y 칸도 없음"}
    E -- "null 2,047줄" --> S1["SafetySpotCsvRowResult.Skipped(NO_COORDINATE)"]
    S1 --> F["SafetySpotCsvReadResult<br/>points 0개"]
    F --> G["UploadService.upload<br/>EmptySafetySpotUploadException"]
    G --> H["400 VALIDATION_FAILED<br/>replaceUpload, saveOriginal 모두 부르지 않는다"]
```

- 치안시설은 외부 API 받기로 넣는다([치안시설 문서](safety-spots/police.md)).
- 좌표가 있는 치안시설 CSV 를 구하면 올릴 수 있다.  
  그때는 `위도`, `경도`나 `X좌표`, `Y좌표`(EPSG:5179), `시설명` 또는 `관서명`, `주소`, `전화번호` 칸을 읽는다.

## 코드에서 찾는 곳

| 번호 | 하는 일                      | 파일                                                  | 메서드                                             |
|-----:|------------------------------|-------------------------------------------------------|----------------------------------------------------|
|    1 | 요청 받기, 종류 확인         | `UploadController`, `StringToSafetySpotTypeConverter` | `upload`, `convert`                                |
|    2 | 순서 조립                    | `UploadService`                                       | `upload`                                           |
|    3 | 압축 풀기, 글자로 바꾸기     | `CsvText.kt`                                          | `unzipIfNeeded`, `toCsvText`                       |
|    4 | CSV 열기, 종류의 형식 고르기 | `SafetySpotCsv`, `SafetySpotCsvFormatByType.kt`       | `open`, `csvFormatOf`                              |
|    5 | 줄과 칸 나누기, 빈 줄 빼기   | `CsvTable`, `CsvRowSplitter`                          | `CsvTable.read`, `CsvRowSplitter.split`            |
|    6 | 머리글 이름으로 칸 읽기      | `CsvTable`                                            | `text`, `hasColumn`                                |
|    7 | 줄 하나를 시설 하나로        | `SafetySpotCsvFormat`, `SafetySpotCsvLocationReader`  | `readRow`, `read`                                  |
|    8 | 종류별로 빼는 줄             | `SafetySpotCsvFormat`                                 | `isSecurityPurpose`                                |
|    9 | 지역 코드가 빈 시설 채우기   | `UploadRegionCodeFiller`, `RegionCodeFinder`          | `fill`, `find`                                     |
|   10 | DB 교체(한 트랜잭션)         | `PostgisSafetySpotStore`                              | `replaceUpload`, `insertNew`, `withoutTakenCoords` |
|   11 | 지우기, 이미 있는 좌표 읽기  | `SafetySpotRepository`                                | `deleteByTypeAndOrigin`, `findCoordKeys` 등        |
|   12 | 업로드 기록                  | `SafetySpotUploadRecordRepository`                    | `save`                                             |
|   13 | 원본 저장                    | `SafetySpotUploadStore`, `SafetySpotFiles`            | `saveOriginal`, `writeBytesSafely`                 |
|   14 | 응답                         | `UploadResponse`                                      | `from`                                             |

1~9 번과 14 번은 `core/core-admin-safety-spot`에 있다.  
다만 3, 5 번의 범용 파서(`CsvText.kt`, `CsvTable`, `CsvRowSplitter`)는 `support/util`에 있다.  
9 번의 `RegionCodeFinder`는 `storage/db-core`에 있다.  
10~13 번은 `storage/db-core`에 있다.  
종류별 형식 값은 `SafetySpotCsvFormatByType.kt`의 `csvFormatOf` 한 곳에 있다.

폴더 이름이 역할이다.  
`service/`에는 `@Service` 클래스만 있다.

| 폴더                      | 역할                                               |
|---------------------------|----------------------------------------------------|
| `domain/upload/service`   | 업로드 한 번의 순서를 지휘하는 서비스              |
| `domain/upload/implement` | 서비스가 쓰는 도구(지역 코드 채우기)               |
| `domain/csvparser/format` | 시설 종류마다 읽을 머리글과 뺄 행                  |
| `domain/csvparser/reader` | CSV 를 열어 행마다 판정하고 시설 목록을 만든다     |
| `domain/csvparser/model`  | 행 판정 결과와 읽기 결과 값                        |
| `support/util` 의 `csv`   | 바이트를 글자로, 글자를 표로 바꾼다. 시설을 모른다 |

| 파일                               | 경로                                                                                     |
|------------------------------------|------------------------------------------------------------------------------------------|
| `UploadController`                 | `core/core-admin-safety-spot/.../api/controller/UploadController.kt`                     |
| `UploadService`                    | `core/core-admin-safety-spot/.../domain/upload/service/UploadService.kt`                 |
| `SafetySpotCsv`                    | `core/core-admin-safety-spot/.../domain/csvparser/reader/SafetySpotCsv.kt`               |
| `UploadRegionCodeFiller`           | `core/core-admin-safety-spot/.../domain/upload/implement/UploadRegionCodeFiller.kt`      |
| `CsvText.kt`                       | `support/util/.../support/util/csv/CsvText.kt`                                           |
| `CsvTable`                         | `support/util/.../support/util/csv/CsvTable.kt`                                          |
| `CsvRowSplitter`                   | `support/util/.../support/util/csv/CsvRowSplitter.kt`                                    |
| `SafetySpotCsvFormat`              | `core/core-admin-safety-spot/.../domain/csvparser/format/SafetySpotCsvFormat.kt`         |
| `SafetySpotCsvFormatByType.kt`     | `core/core-admin-safety-spot/.../domain/csvparser/format/SafetySpotCsvFormatByType.kt`   |
| `SafetySpotCsvLocationReader`      | `core/core-admin-safety-spot/.../domain/csvparser/format/SafetySpotCsvLocationReader.kt` |
| `RegionCodeFinder`                 | `storage/db-core/.../safetyspot/common/store/RegionCodeFinder.kt`                        |
| `PostgisSafetySpotStore`           | `storage/db-core/.../safetyspot/postgis/store/PostgisSafetySpotStore.kt`                 |
| `SafetySpotRepository`             | `storage/db-core/.../safetyspot/postgis/store/SafetySpotRepository.kt`                   |
| `SafetySpotUploadRecordRepository` | `storage/db-core/.../safetyspot/postgis/store/SafetySpotUploadRecordRepository.kt`       |
| `SafetySpotCoordKey`               | `storage/db-core/.../safetyspot/postgis/model/SafetySpotCoordKey.kt`                     |
| `SafetySpotUploadStore`            | `storage/db-core/.../safetyspot/file/store/SafetySpotUploadStore.kt`                     |

`...`는 `src/main/kotlin/io/soo/bueongi/` 아래 모듈 패키지(`core/admin/safetyspot`, `storage/db/core`)다.
