# CSV 업로드의 메서드 호출 순서

관리자가 CSV 를 올렸을 때 어느 파일의 어느 메서드가 어떤 순서로 불려 `safety_spot` 행이 되는지 정리한다. 앞부분은 모든 CSV 에 공통인
호출 순서이고, 뒷부분은 `data/source/`의 원본 CSV 마다 그 순서의 어느 갈래로 가는지다. 무엇이 걸러지고 몇 줄이 남는지(규칙과 건수)는
[CSV_TO_DB.md](CSV_TO_DB.md)가, 테이블 구조는 [DATA_STORAGE.md](DATA_STORAGE.md)가 다룬다.

> 기준: 2026-12-01, `main`(`563d8dca`)<br>
> 건수: [CSV_TO_DB.md](CSV_TO_DB.md)와 같은 실측(원본을 실제로 올려 잰 값)

## 한눈에 보기

| 단계 | 하는 일                     | 파일                                       | 메서드                                             |
|-----:|-----------------------------|--------------------------------------------|----------------------------------------------------|
|    1 | 요청 받기, 종류 확인        | `SafetySpotUploadController`               | `upload`                                           |
|    2 | 순서 조립                   | `SafetySpotUploadService`                  | `upload`                                           |
|    3 | 압축 풀기, 글자로 바꾸기    | `CsvText.kt`                               | `unzipIfNeeded`, `toCsvText`                       |
|    4 | 종류의 형식 고르기          | `SafetySpotCsvFormat`                      | `forType`                                          |
|    5 | 줄과 칸 나누기, 빈 줄 빼기  | `CsvTable`, `CsvRowSplitter`               | `CsvTable.read`, `CsvRowSplitter.split`            |
|    6 | 머리글에서 칸 번호 찾기     | `SafetySpotCsvFormat`, `CsvTable`          | `findColumns`, `findColumn`                        |
|    7 | 줄 하나를 시설 하나로       | `SafetySpotCsvFormat`, `CsvColumns`        | `readRow`, `location`, `name` 등                   |
|    8 | 종류별로 빼는 줄            | `CctvCsvFormat`                            | `skipReasonOf`                                     |
|    9 | 지역 코드가 빈 시설 채우기  | `RegionCodeFiller`, `RegionCodeFinder`     | `fill`, `find`                                     |
|   10 | DB 교체(한 트랜잭션)        | `PostgisSafetySpotStore`                   | `replaceUpload`, `insertNew`, `withoutTakenCoords` |
|   11 | 지우기, 이미 있는 좌표 읽기 | `SafetySpotRepository`                     | `deleteByTypeAndOrigin`, `findCoordKeys` 등        |
|   12 | 업로드 기록                 | `SafetySpotUploadRecordRepository`         | `save`                                             |
|   13 | 원본 저장                   | `SafetySpotUploadStore`, `SafetySpotFiles` | `saveOriginal`, `writeBytesSafely`                 |
|   14 | 응답                        | `SafetySpotUploadResponse`                 | `from`                                             |

1~9 단계와 14 단계는 `core/core-admin-safety-spot`에 있다(9 단계의 `RegionCodeFinder`만 `storage/db-core`). 10~13 단계는
`storage/db-core`에 있다. 종류별 형식 클래스는 `domain/csv/<시설명>/XxxCsvFormat`이다.

## 공통 호출 순서

요청 하나가 네 단계로 흐른다. `SafetySpotUploadService.upload`가 위에서 아래로 차례로 부른다. 아래는 그 본문에서 로그와 응답을
빼고 단계 번호를 붙인 것이다.

```kotlin
val csvBytes: ByteArray = unzipIfNeeded(bytes)
val result: SafetySpotCsvReadResult = reader.read(csvBytes, type)          // 1. CSV 를 시설 목록으로
if (result.points.isEmpty()) {
    throw EmptySafetySpotUploadException(received = result.received)
}
val regionCodeFiller = RegionCodeFiller(regionCodeFinder)
val points: List<SafetySpotPoint> = regionCodeFiller.fill(result.points)    // 2. 지역 코드 채우기
safetySpotWriter.replaceUpload(type, points)                                // 3. DB 교체
uploadStore.saveOriginal(type, csvBytes)                                    // 4. 원본 저장
```

### 1. CSV 를 시설 목록으로 읽기

```mermaid
sequenceDiagram
    autonumber
    actor A as 관리자
    participant C as SafetySpotUploadController
    participant U as SafetySpotUploadService
    participant R as SafetySpotCsvReader
    participant T as CsvTable
    participant F as XxxCsvFormat
    participant L as CsvColumns

    A->>C: POST /api/admin/safety-spots/(type)/upload
    C->>C: SafetySpotType.ofCode(type)
    Note right of C: 모르는 종류면 400 UNKNOWN_SAFETY_SPOT_TYPE
    C->>U: upload(type, file.bytes)
    U->>U: unzipIfNeeded(bytes)
    U->>R: read(csvBytes, type)
    R->>F: SafetySpotCsvFormat.forType(type)
    R->>T: CsvTable.read(bytes)
    T->>T: toCsvText(bytes): UTF-8, 안 되면 CP949
    T->>T: CsvRowSplitter.split(text), withoutBlankRows(rows)
    T-->>R: CsvTable(header, rows)
    R->>F: findColumns(table)
    F->>T: findColumn(후보 머리글) x 11
    F-->>R: CsvColumns
    loop 데이터 줄마다
        R->>F: readRow(row, columns)
        F->>L: location(row)
        alt 좌표가 없거나 범위 밖
            F-->>R: CsvRowSkipped(NO_COORDINATE)
        else 좌표가 있음
            F->>F: skipReasonOf(row, columns)
            F->>L: name, address, phone, purpose, cameraCount, regionCode
            F-->>R: CsvRowLoaded(SafetySpotPoint) 또는 CsvRowSkipped
        end
    end
    R-->>U: SafetySpotCsvReadResult(coordSystem, received, points)
    Note right of U: points 가 비면 EmptySafetySpotUploadException<br/>400 VALIDATION_FAILED, DB 와 원본 모두 그대로
```

- `CsvColumns.location`은 위도, 경도 칸이 있으면 `GeoPoint.orNull`로 바로 읽는다. 없으면 X, Y 칸을 읽어 `toLatLng`로
  바꾼다(`Epsg5179.toWgs84`, `Epsg5174.toWgs84`).
- `skipReasonOf`는 기본이 "빼지 않는다"이고, `CctvCsvFormat`만 덮어쓴다.
- 이 단계에서 지역 코드는 CSV 칸 값 그대로다. 칸이 없거나 비면 `null`로 남는다.

### 2. 지역 코드 채우기

```mermaid
sequenceDiagram
    autonumber
    participant U as SafetySpotUploadService
    participant RF as RegionCodeFiller
    participant RC as RegionCodeFinder
    participant P as PostgisSafetySpotStore
    participant J as SafetySpotRepository

    U->>RF: RegionCodeFiller(regionCodeFinder).fill(points)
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

- 지역 코드를 찾으려면 CCTV 가 먼저 DB 에 있어야 한다. 그래서 CCTV 를 가장 먼저 올린다.

### 3. DB 교체

```mermaid
sequenceDiagram
    autonumber
    participant U as SafetySpotUploadService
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

- `id`는 시퀀스 `safety_spot_id_seq`에서 1,000개씩 미리 받아 두어, `flush` 한 번에 INSERT 가 묶여 나간다.
- `lat_e5`, `lng_e5`는 DB 가 만드는 생성 열이다. 앱은 같은 값을 `SafetySpotCoordKey.of`(`Math.rint`)로 계산해 겹침을 미리 거른다.

### 4. 원본 저장과 응답

```mermaid
sequenceDiagram
    autonumber
    participant U as SafetySpotUploadService
    participant O as SafetySpotUploadStore
    participant C as SafetySpotUploadController

    U->>O: saveOriginal(type, csvBytes)
    O->>O: File.writeBytesSafely: 임시 파일에 쓰고 바꿔 끼운다
    Note right of O: originals/(type).csv, 종류마다 최신 하나
    U->>U: log.info(received, saved, skipped)
    U-->>C: SafetySpotUploadResponse.from(type, result, saved)
    C-->>C: 200 (type, coordSystem, received, saved, skipped)
```

- 원본은 DB 교체가 성공한 뒤에 저장한다. DB 교체가 실패하면 원본도 올리기 전 그대로다.

## CSV 별 호출 순서

공통 순서 가운데 CSV 마다 갈리는 곳은 다섯 군데다. 형식 클래스(`forType`), 좌표를 읽는 길(`CsvColumns.location`), 종류별로 빼는 줄
(`skipReasonOf`), 지역 코드 채우기(`RegionCodeFiller.fill`), 그리고 넘길 줄이 없을 때의 400 이다. 아래 그림은 그 갈래만 메서드 이름으로
그리고, 나머지 공통 호출은 한 칸으로 줄였다.

| CSV                       | 형식 클래스                    | `location`이 읽는 칸     | `skipReasonOf`         | 지역 코드 채우기    |
|---------------------------|--------------------------------|--------------------------|------------------------|---------------------|
| `cctv/CCTV정보`           | `CctvCsvFormat`                | `WGS84위도`, `WGS84경도` | 방범 목적 4종이 아니면 | 없음(칸 값 사용)    |
| `bell/안전비상벨위치정보` | `BellCsvFormat`                | `WGS84위도`, `WGS84경도` | 기본(빼지 않음)        | 없음(칸 값 사용)    |
| `lamp/` 3개               | `LampCsvFormat(SECURITY_LAMP)` | `위도`, `경도`           | 기본(빼지 않음)        | 고성군, 칠곡군 파일 |
| `street-lamp/` 2개        | `LampCsvFormat(STREET_LAMP)`   | `위도`, `경도`           | 기본(빼지 않음)        | 서울 파일           |
| `police/` 지구대 파출소   | `PoliceCsvFormat`              | 없음(좌표 칸이 없다)     | 부르지 않음            | 부르지 않음         |

### CCTV

```mermaid
flowchart TD
    A["CCTV정보.csv.gz 377,278줄"] --> B["SafetySpotCsvFormat.forType(CCTV)<br/>CctvCsvFormat"]
    B --> C["CctvCsvFormat.findColumns<br/>WGS84위도, WGS84경도, 관리기관명, 소재지지번주소,<br/>설치목적구분, 카메라대수, 개방자치단체코드"]
    C --> D["SafetySpotCsvFormat.readRow"]
    D --> E{"CsvColumns.location<br/>hasLatLng: GeoPoint.orNull"}
    E -- "null 4줄" --> S1["CsvRowSkipped(NO_COORDINATE)"]
    E -- "좌표" --> F{"CctvCsvFormat.skipReasonOf<br/>CsvColumns.purpose 가 방범 목적인가"}
    F -- "아니오 58,110줄" --> S2["CsvRowSkipped(NOT_SECURITY_PURPOSE)"]
    F -- "예 319,164줄" --> G["CsvRowLoaded(SafetySpotPoint)<br/>regionCode = 개방자치단체코드"]
    G --> H["RegionCodeFiller.fill<br/>모두 regionCode 가 있어 그대로"]
    H --> I["PostgisSafetySpotStore.replaceUpload"]
    I --> J{"withoutTakenCoords<br/>findCoordKeys, SafetySpotCoordKey.of"}
    J -- "겹침 106,228줄" --> S3["persist 하지 않는다"]
    J -- "새 좌표" --> K["EntityManager.persist, flush<br/>safety_spot 212,936행"]
    K --> L["SafetySpotUploadStore.saveOriginal<br/>originals/cctv.csv"]
```

- 업로드에 지역 코드가 있으므로 `deleteByTypeAndOriginAndApiScopeIn`도 불린다. CCTV 는 외부 API 받기가 없어 지울 행은 없다.

### 비상벨

```mermaid
flowchart TD
    A["안전비상벨위치정보.csv.gz 88,634줄"] --> B["SafetySpotCsvFormat.forType(BELL)<br/>BellCsvFormat"]
    B --> C["BellCsvFormat.findColumns<br/>WGS84위도, WGS84경도, 설치위치, 소재지지번주소,<br/>개방자치단체코드"]
    C --> D["SafetySpotCsvFormat.readRow"]
    D --> E{"CsvColumns.location<br/>hasLatLng: GeoPoint.orNull"}
    E -- "null 13줄" --> S1["CsvRowSkipped(NO_COORDINATE)"]
    E -- "좌표 88,621줄" --> F["skipReasonOf: 기본, null<br/>CsvRowLoaded(SafetySpotPoint)"]
    F --> G["RegionCodeFiller.fill<br/>모두 regionCode 가 있어 그대로"]
    G --> H["PostgisSafetySpotStore.replaceUpload"]
    H --> I{"withoutTakenCoords"}
    I -- "겹침 13,570줄" --> S2["persist 하지 않는다"]
    I -- "새 좌표" --> J["EntityManager.persist, flush<br/>safety_spot 75,051행"]
    J --> K["SafetySpotUploadStore.saveOriginal<br/>originals/emergency_bell.csv"]
```

- `BellCsvFormat`의 좌표계는 EPSG:5174 지만, 이 파일은 `WGS84위도`, `WGS84경도` 칸이 있어 `CsvColumns.toLatLng`는 불리지 않는다.
  응답의 `coordSystem`도 `wgs84`다.

### 보안등: 파일 3개

세 파일을 하나로 합쳐 `security_lamp`로 올린다([CSV_TO_DB.md](CSV_TO_DB.md#보안등-파일-3개)).

```mermaid
flowchart TD
    A["보안등_통합.csv 60,550줄<br/>전국 + 고성군 + 칠곡군"] --> B["SafetySpotCsvFormat.forType(SECURITY_LAMP)<br/>LampCsvFormat"]
    B --> C["LampCsvFormat.findColumns<br/>위도, 경도, 보안등위치명, 소재지지번주소, 제공기관코드"]
    C --> D["SafetySpotCsvFormat.readRow"]
    D --> E{"CsvColumns.location<br/>hasLatLng: GeoPoint.orNull"}
    E -- "null 5,091줄, 모두 전국 파일" --> S1["CsvRowSkipped(NO_COORDINATE)"]
    E -- "좌표 55,459줄" --> F["skipReasonOf: 기본, null<br/>CsvRowLoaded(SafetySpotPoint)"]
    F --> G{"RegionCodeFiller.fill<br/>regionCode 가 있는가"}
    G -- "전국 파일: 제공기관코드" --> H["그대로"]
    G -- "고성군, 칠곡군: null" --> R["findByCell<br/>RegionCodeFinder.find<br/>findNearestWithRegion(CCTV, 20km)"]
    H --> I["PostgisSafetySpotStore.replaceUpload"]
    R --> I
    I --> J{"withoutTakenCoords"}
    J -- "겹침 7,234줄" --> S2["persist 하지 않는다"]
    J -- "새 좌표" --> K["EntityManager.persist, flush<br/>safety_spot 48,225행"]
    K --> L["SafetySpotUploadStore.saveOriginal<br/>originals/security_lamp.csv"]
```

- 외부 API 로 받은 보안등 행 가운데 이번 업로드에 든 지역의 것은 `deleteByTypeAndOriginAndApiScopeIn`이 지운다.

### 가로등: 파일 2개

두 파일을 하나로 합쳐 `lamp`로 올린다([CSV_TO_DB.md](CSV_TO_DB.md#가로등-파일-2개)).

```mermaid
flowchart TD
    A["가로등_통합.csv 32,030줄<br/>서울 + 스마트가로등"] --> B["SafetySpotCsvFormat.forType(STREET_LAMP)<br/>LampCsvFormat"]
    B --> C["LampCsvFormat.findColumns<br/>위도, 경도, 관리번호, 소재지지번주소, 제공기관코드"]
    C --> D["SafetySpotCsvFormat.readRow"]
    D --> E{"CsvColumns.location<br/>hasLatLng: GeoPoint.orNull"}
    E -- "null 25줄, 모두 서울 파일" --> S1["CsvRowSkipped(NO_COORDINATE)"]
    E -- "좌표 32,005줄" --> F["skipReasonOf: 기본, null<br/>CsvRowLoaded(SafetySpotPoint)"]
    F --> G{"RegionCodeFiller.fill<br/>regionCode 가 있는가"}
    G -- "스마트가로등: 제공기관코드" --> H["그대로"]
    G -- "서울: null" --> R["findByCell<br/>RegionCodeFinder.find<br/>findNearestWithRegion(CCTV, 20km)"]
    H --> I["PostgisSafetySpotStore.replaceUpload"]
    R --> I
    I --> J{"withoutTakenCoords"}
    J -- "겹침 259줄" --> S2["persist 하지 않는다"]
    J -- "새 좌표" --> K["EntityManager.persist, flush<br/>safety_spot 31,746행"]
    K --> L["SafetySpotUploadStore.saveOriginal<br/>originals/lamp.csv"]
```

- 이름은 `보안등위치명`을 먼저 찾고 없으면 `관리번호`를 쓴다. 스마트가로등 줄은 둘 다 없어 `name`이 NULL 이다.

### 치안시설

```mermaid
flowchart TD
    A["지구대 파출소 주소 현황.csv.gz 2,047줄"] --> B["SafetySpotCsvFormat.forType(POLICE)<br/>PoliceCsvFormat"]
    B --> C["PoliceCsvFormat.findColumns<br/>관서명, 주소 만 찾음<br/>위도, 경도, X좌표, Y좌표 칸 없음"]
    C --> D["SafetySpotCsvFormat.readRow"]
    D --> E{"CsvColumns.location<br/>hasLatLng 아님, numberAt(xIndex = null)"}
    E -- "null 2,047줄" --> S1["CsvRowSkipped(NO_COORDINATE)"]
    S1 --> F["SafetySpotCsvReadResult<br/>points 0개"]
    F --> G["SafetySpotUploadService.upload<br/>EmptySafetySpotUploadException"]
    G --> H["400 VALIDATION_FAILED<br/>replaceUpload, saveOriginal 모두 부르지 않는다"]
```

- 좌표가 있는 치안시설 CSV 라면 `X좌표`, `Y좌표`를 `CsvColumns.toLatLng`가 `Epsg5179.toWgs84`로 바꿔 읽는다.

## 관련 코드 경로

| 파일                               | 경로                                                                               |
|------------------------------------|------------------------------------------------------------------------------------|
| `SafetySpotUploadController`       | `core/core-admin-safety-spot/.../api/controller/SafetySpotUploadController.kt`     |
| `SafetySpotUploadService`          | `core/core-admin-safety-spot/.../domain/csv/service/SafetySpotUploadService.kt`    |
| `SafetySpotCsvReader`              | `core/core-admin-safety-spot/.../domain/csv/service/SafetySpotCsvReader.kt`        |
| `RegionCodeFiller`                 | `core/core-admin-safety-spot/.../domain/csv/service/RegionCodeFiller.kt`           |
| `CsvText.kt`                       | `core/core-admin-safety-spot/.../domain/csv/model/CsvText.kt`                      |
| `CsvTable`                         | `core/core-admin-safety-spot/.../domain/csv/model/CsvTable.kt`                     |
| `CsvRowSplitter`                   | `core/core-admin-safety-spot/.../domain/csv/model/CsvRowSplitter.kt`               |
| `SafetySpotCsvFormat`              | `core/core-admin-safety-spot/.../domain/csv/model/SafetySpotCsvFormat.kt`          |
| `CsvColumns`                       | `core/core-admin-safety-spot/.../domain/csv/model/CsvColumns.kt`                   |
| `XxxCsvFormat`                     | `core/core-admin-safety-spot/.../domain/csv/<시설명>/XxxCsvFormat.kt`              |
| `RegionCodeFinder`                 | `storage/db-core/.../safetyspot/common/store/RegionCodeFinder.kt`                  |
| `PostgisSafetySpotStore`           | `storage/db-core/.../safetyspot/postgis/store/PostgisSafetySpotStore.kt`           |
| `SafetySpotRepository`             | `storage/db-core/.../safetyspot/postgis/store/SafetySpotRepository.kt`             |
| `SafetySpotUploadRecordRepository` | `storage/db-core/.../safetyspot/postgis/store/SafetySpotUploadRecordRepository.kt` |
| `SafetySpotCoordKey`               | `storage/db-core/.../safetyspot/postgis/model/SafetySpotCoordKey.kt`               |
| `SafetySpotUploadStore`            | `storage/db-core/.../safetyspot/file/store/SafetySpotUploadStore.kt`               |

`...`는 `src/main/kotlin/io/soo/bueongi/` 아래 모듈 패키지(`core/admin/safetyspot`, `storage/db/core`)다.
