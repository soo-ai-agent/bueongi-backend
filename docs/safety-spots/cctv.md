# CCTV: 데이터 수집과 표시

CCTV 데이터가 어디서 와서 어떻게 저장되고 어디에 보이는지 정리한다.  
여러 시설에 공통인 저장 구조는 [DATA_STORAGE.md](../DATA_STORAGE.md)를 본다.

> 기준: 2026-11-25, 브랜치 `feat/nearby-safety-spot-counts`<br>
> 건수: `data/source` 원본을 실제 업로드 파서로 읽어 센 값

## 한눈에 보기

| 항목          | 내용                                             |
|---------------|--------------------------------------------------|
| 원천          | 공공데이터포털 전국 CCTV 표준데이터              |
| 들어오는 길   | 관리자 CSV 업로드                                |
| 외부 API 수집 | 없음                                             |
| 원본 CSV      | `data/source/cctv/CCTV정보.csv.gz` (CP949)       |
| 적재          | 377,278행 중 319,140행                           |
| 쓰는 곳       | 안전 점수, 경로 마커, 우회 경유지, 주변 안심시설 |

## CSV 읽기

원본 18개 필드 가운데 서버가 읽는 6개와 줄마다 넘길지 정하는 규칙은 [CSV_TO_DB.md의 CCTV 절](../CSV_TO_DB.md#cctv)에 있다.  
위치를 WGS84 로 맞추는 과정과 메서드 호출 순서도 같은 절에 있다.  
업로드 규격은 `core-admin-safety-spot`의 `csvFormatOf(CCTV)`다.

## 흐름

```mermaid
flowchart LR
    subgraph 수집
        A["관리자가 CSV 업로드<br/>.gz 그대로 가능"]
    end
    subgraph 저장
        B["업로드 규격으로 행 판정"] --> D["DB safety_spot<br/>origin=upload"]
    end
    subgraph 표시
        E1["안전 점수<br/>경로 30m 안 CCTV 수"]
        E2["경로 마커"]
        E3["우회 경유지 후보"]
        E4["주변 안심시설<br/>반경 500m"]
    end
    A --> B
    D --> E1
    D --> E2
    D --> E3
    D --> E4
```

- 업로드하면 DB의 CCTV 업로드 행(`origin=upload`)을 한 트랜잭션으로 바로 바꾼다.  
  재시작해도 DB에 남는다.
- 2026-12-01 실제 원본 업로드에서 319,140줄을 넘기는 데 10~11초 걸렸다.
- 좌표(소수 5자리)가 같은 CCTV는 넣을 때 한 행만 남긴다(2026-12-01 실측: 319,140줄을 넘겨 212,915행).
- 다른 시설의 지역 코드를 찾을 때 기준이 된다(가장 가까운 CCTV의 `개방자치단체코드`, 20km 안).
- 원본 CSV(`data/source`)는 서버가 직접 읽지 않는다.  
  관리자 CSV 목록(`GET /api/admin/safety-spot-csv-files`)에 보관본으로만 나온다.

## 갱신 방법

1. 공공데이터포털에서 새 판 CSV를 받는다.
2. 관리자 화면에서 CCTV로 업로드한다.  
   교체 시각과 건수가 관리자 화면에 남는다.
3. 받은 파일을 `data/source/cctv/`에 `.gz`로 보관한다.

공공데이터포털의 CCTV 조회 API(`cctv_info`)는 실측에서 쓸 수 없어 붙이지 않았다.

## 알아둘 점

- 주소는 `소재지지번주소`만 읽는다.  
  지번주소가 빈 행이 많아(예시 행도 비어 있음) 주소가 빈 마커가 생긴다.  
  `소재지도로명주소`는 읽지 않는다.
- 업로드한 시설은 DB(운영 compose의 `db-data` 볼륨)에, 관리자 미리보기용 원본 CSV(`originals/cctv.csv`)는 `facility-uploads` 볼륨에 남는다.
