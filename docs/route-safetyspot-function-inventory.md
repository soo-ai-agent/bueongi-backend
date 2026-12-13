# route, safetyspot 서비스 함수 목록 - 추상화 레벨 검토용

route 모듈(`core/core-route`)과 안심시설 저장 모듈(`storage/db-core`)의 서비스 영역 클래스와 함수를 파일 단위로 정리한 목록이다.

각 함수가 어떤 동작 유형인지 표시해서, 한 클래스 안에 서로 다른 유형이 섞여 있는지(추상화 레벨이 맞는지)를 검토하는 데 쓴다.

> 작성 기준 시점: 2026-11-25<br>
> 기준 브랜치: `feat/nearby-safety-spot-counts`

## 동작 유형 분류

CRUD처럼 함수 하나가 한 유형만 갖는 것을 목표로 한다.  
이 문서에서 쓰는 유형은 아래 여덟 가지다.

| 유형 | 뜻                                                                  | 예                           |
|------|---------------------------------------------------------------------|------------------------------|
| 조회 | 갖고 있는 것을 조건에 맞게 꺼낸다                                   | `findByRegion`, `findByType` |
| 선별 | 여러 후보 중 조건에 맞는 것만 남기거나 고른다                       | `pick`, `findAlongPath`      |
| 계산 | 입력으로부터 수치나 판정 결과를 만든다                              | `score`, `isNight`           |
| 변환 | 한 형태의 데이터를 다른 형태로 바꾼다(내용은 그대로)                | `toGeoPoints`                |
| 조립 | 여러 재료를 모아 응답이나 모델 하나로 만든다                        | `assemble`, `build`          |
| 저장 | 상태를 바꾼다(파일 쓰기, DB 행 교체)                                | `save`, `appendNew`          |
| 흐름 | 다른 컴포넌트를 순서대로 불러 유스케이스를 완성한다(자기 판단 없음) | `RouteOptionService.find`    |

한 함수에 두 유형이 겹쳐 있으면 쪼갤 후보다.  
한 클래스의 공개 함수들이 서로 다른 유형이면 클래스를 나눌 후보다.

## 1. route 모듈: domain/service

### RouteOptionService (`domain/service/RouteOptionService.kt`)

경로 비교 유스케이스(`POST /api/routes`)의 흐름 조립.  
도메인 서비스 계층.

| 함수          | 공개 | 유형 | 역할                                                          |
|---------------|------|------|---------------------------------------------------------------|
| `find(route)` | 공개 | 흐름 | 아래 단계를 순서대로 부른다. 기본 경로가 없으면 예외를 던진다 |

`find`가 부르는 단계는 다음과 같다.

1. 기본 경로 검색(`RouteFinder.find`)
2. 재검색(`reroute`)이 아니면 시설 뭉치 계산, 경유지 고르기, 우회 경로 검색
3. 중복 제거(`RouteCandidateMerger.merge`)
4. 유형 배정(`RouteTypeAssigner.assignOneRoutePerType`)
5. 응답 조립(`RouteOptionAssembler.assemble`)

이름 변경 이력은 다음과 같다.

- 원래 이름 `safeCompare`는 비교(내부 단계)를 말하고 반환(경로 옵션 목록)을 말하지 못해 `findRouteOptions`로 바꿨다 (2026-09-26).
- 클래스 이름 `SafeRouteService`가 safe 하나만 돌려주는 것처럼 읽혀, 클래스를 `RouteOptionService`로 바꾸고 메서드는 `find`로 줄였다(2026-11-21).
- 엔드포인트를 `POST /api/routes/safe-compare`에서 `POST /api/routes`로 바꿨다.  
  모바일이 동시에 배포되므로 옛 경로는 남기지 않았다.
- 컨트롤러도 실제로 다루는 대상(경로 선택지)을 클래스 이름이 말하게 했다.  
  `RouteController.findRouteOptions`를 `RouteOptionController.find`로 바꿨다(2026-11-23).  
  경로 `POST /api/routes`는 그대로다.

자기 판단은 "기본 경로가 없으면 예외"와 "reroute면 우회 생략" 분기 둘뿐이고 나머지는 협력자 호출이다.  
유형이 하나로 통일되어 있다.

### RouteFinder (`domain/service/RouteFinder.kt`)

Tmap에서 경로를 받아 오는 조회 창구.

| 함수                                         | 공개    | 유형        | 역할                                                              |
|----------------------------------------------|---------|-------------|-------------------------------------------------------------------|
| `find(query)`                                | 공개    | 조회        | 검색 옵션 3종(추천, 대로우선, 최단)으로 받은 경로를 후보로 모은다 |
| `findSafer(query, routeList, waypointPlans)` | 공개    | 조회 + 선별 | 경유지 계획마다 우회 경로를 받고, 거리 한도를 넘는 것은 버린다    |
| `maxDetourDistanceMeters(query, routeList)`  | 비공개  | 계산        | 우회 허용 한도(최단거리의 +20%, +35%, +60%)                       |
| `fetch(query, searchOption, waypoints)`      | 비공개  | 조회        | Tmap 클라이언트 호출 한 번을 감싼다(좌표, 후보 모델 변환 포함)    |
| `TmapRoute.toRouteCandidate()`               | 파일 내 | 변환        | Tmap 경로를 후보 모델(`RouteCandidate`)로                         |
| `List<NavStep>.toNavigationSteps()`          | 파일 내 | 변환        | Tmap 안내 단계를 `NavigationStep` 목록으로                        |
| `List<TmapCoord>.toGeoPoints()`              | 파일 내 | 변환        | Tmap 좌표 목록을 `GeoPoint` 목록으로                              |
| `GeoPoint.toTmapCoord()`                     | 파일 내 | 변환        | `GeoPoint`를 Tmap 좌표로                                          |

우회 허용 한도는 안전 선호(`SafetyPreference`)마다 다르다.  
`BALANCED`는 +20%, `SAFE`는 +35%, `SAFEST`는 +60%다.

`findSafer`는 조회(우회 경로 받기)와 선별(거리 한도 거르기)이 한 함수에 있다.  
이름은 조회(find)만 말한다.

이름 변경 이력은 다음과 같다.

- 한 번만 쓰이던 `RouteRequest.endName()`은 호출부(`fetch`)로 합쳤다.
- 클래스 이름(`RouteFinder`)이 이미 경로를 말해, 메서드 이름의 `RouteList`를 지웠다.  
  `findRouteList`는 `find`로, `findSaferRouteList`는 `findSafer`로, 비공개 `fetchRoute`는 `fetch`로 줄였다(2026-11-23).

### RouteCandidateMerger (`domain/service/RouteCandidateMerger.kt`)

Tmap이 중복해서 주는 비슷한 경로를 하나로 뭉친다.

| 함수                                    | 공개   | 유형 | 역할                                                              |
|-----------------------------------------|--------|------|-------------------------------------------------------------------|
| `merge(routeList)`                      | 공개   | 선별 | 같은 경로(`identityKey`)와 거의 같은 경로(90% 이상 겹침)를 버린다 |
| `isNearDuplicateOfAny(candidate, kept)` | 비공개 | 계산 | 이미 남긴 경로 중 하나라도 거의 같은지                            |
| `isNearDuplicate(first, second)`        | 비공개 | 계산 | 두 경로가 15m 안으로 붙어 가는 길이가 짧은 쪽의 90% 이상인지      |

`merge` 본문의 중첩 반복 안에 있던 겹침 판정을 2026-11-30 `isNearDuplicateOfAny`, `isNearDuplicate`로 꺼냈다.  
한쪽 기준으로만 재면 짧은 경로가 긴 경로 안에 포함될 때를 놓쳐서 양쪽으로 재어 큰 값을 쓴다.

`merge`는 원래 이름이 `toCandidates`(변환)였는데 실제는 두 단계 중복 제거가 주제라, 클래스 이름과 같은 `merge`로 바꿨다(2026-09-26).  
후보 모델 변환은 `RouteFinder`로 옮겼다.

### RouteTypeAssigner (`domain/service/RouteTypeAssigner.kt`)

후보마다 안전 점수를 매기고 앱 표시 유형(안심, 빠름, 기본)마다 경로 하나씩 고른다.

| 함수                                         | 공개     | 유형        | 역할                                                          |
|----------------------------------------------|----------|-------------|---------------------------------------------------------------|
| `assignOneRoutePerType(candidates)`          | internal | 계산 + 선별 | 점수 계산(`SafetyScorer` 호출) 후 고르기를 아래 함수에 맡긴다 |
| `pickIndexPerType(candidates)`               | 비공개   | 선별        | 아래 셋을 순서대로 불러 유형마다 후보 하나를 고른다           |
| `pickSafe(candidates)`                       | 비공개   | 선별        | 안심: 점수 최고                                               |
| `pickFast(candidates, safeIndex)`            | 비공개   | 선별        | 빠름: 안심을 뺀 나머지 중 시간 최단                           |
| `pickMain(candidates, safeIndex, fastIndex)` | 비공개   | 선별        | 일반: 앞의 둘과 우회 후보를 뺀 나머지 중 점수 최고            |

동점이면 앞선 후보가 이긴다.  
2026-11-30 한 함수(38줄)에서 셋을 한꺼번에 고르던 것을 유형마다 이름 있는 함수로 나눴다.

계산은 `SafetyScorer`에 맡기고 있어서 실질은 선별이다.  
"점수 매기기"와 "유형별 고르기"가 한 본문에 있어 고르기를 `pickIndexPerType`으로 분리했다(2026-09-26).

### RouteTypeCatalog (`domain/service/RouteTypeCatalog.kt`)

유형별 표시 문구(이름, 설명, 태그)의 고정 사전.

| 함수              | 공개 | 유형 | 역할                                  |
|-------------------|------|------|---------------------------------------|
| `displayOf(type)` | 공개 | 조회 | `RouteType`에 맞는 표시 정보를 꺼낸다 |

유형이 하나다.

### RouteOptionAssembler (`domain/service/RouteOptionAssembler.kt`)

점수 매긴 경로들을 앱 응답 모델(`RouteOption`)로 조립한다.

| 함수                                          | 공개     | 유형 | 역할                                                      |
|-----------------------------------------------|----------|------|-----------------------------------------------------------|
| `assemble(scoredRoutes, origin, destination)` | internal | 조립 | 점수순 정렬 후 마커, 태그, 출처를 붙여 응답 목록을 만든다 |
| `buildTags(scoredRoute)`                      | 비공개   | 조립 | 유형 고정 태그와 밀도 기준을 넘긴 태그를 모은다           |

예전에 이 클래스에 있던 함수 둘은 응답 DTO 쪽으로 옮겨졌다.

- 점수 문구(`describe`)는 `api/response/RouteOption.kt`의 비공개 함수다.
- 데이터 출처 표기(예전 `buildProvenance`)는 `api/response/DataSource.kt`의 상수 `DataSource.LIVE`다.

전부 조립 계열로 통일되어 있다.

## 2. route 모듈: domain/safety/service

### SafetySpotWaypointPlanner (`domain/safety/service/SafetySpotWaypointPlanner.kt`)

안심시설 뭉치로 우회 경로의 경유지를 계획한다.  
원래 이름은 `SafeWaypointFinder`였는데 조회(find)가 아니라 뭉치 계산과 조합 선별이 주제이고, 재료가 안심시설(SafetySpot)임을 이름에 담아 바꿨다(2026-09-26).

| 함수                                                  | 공개   | 유형        | 역할                                                                     |
|-------------------------------------------------------|--------|-------------|--------------------------------------------------------------------------|
| `cluster(routePath)`                                  | 공개   | 조회 + 계산 | 경로 양옆 150m 안의 시설을 격자로 묶어 많이 뭉친 순 최대 6개 뭉치를 낸다 |
| `pick(origin, destination, clusters)`                 | 공개   | 선별 + 조립 | 경로 중간의 뭉치만 남긴 뒤 경유지 계획을 만든다                          |
| `filterMiddleClusters(origin, destination, clusters)` | 비공개 | 선별        | 진행률 20~80%이고 옆이탈이 직선거리의 25% 이하인 뭉치만 남긴다           |
| `buildPlans(placed)`                                  | 비공개 | 조립        | 상위 3곳 각각(단일)과 상위 2곳 묶음(쌍)으로 계획을 만든다                |

격자 묶기와 정렬은 결과 타입인 `SafetySpotCluster`(`domain/safety/model/SafetySpotCluster.kt`)가 갖는다.

| 함수                 | 공개            | 유형 | 역할                                                       |
|----------------------|-----------------|------|------------------------------------------------------------|
| `from(spots)`        | 공개(companion) | 계산 | 평균점에 가장 가까운 실제 시설을 대표 좌표로 뭉치를 만든다 |
| `groupByCell(spots)` | 공개(companion) | 계산 | 시설을 격자 칸(`CELL_DEG`)으로 묶고 많이 뭉친 순으로 낸다  |

`cluster`의 변천은 다음과 같다.

1. 원래 이름은 `findSafetySpotClusters`(조회)였다.  
   실제는 corridor 조회, 격자 묶기, 평균 중심 계산, 정렬과 절단까지 하는 계산이라 `clusterSafetySpots`로 바꿨다(2026-09-26).
2. 뭉치 하나의 대표 좌표 고르기는 결과 타입이 갖도록 `SafetySpotCluster.from(spots)`으로 옮겼다(2026-11-21).
3. 조회(시설 저장소를 읽음)와 계산(받은 목록만 씀)이 한 함수에 있어, 비공개 `findNearRoute`와 `groupIntoClusters` 둘로 나눴다(2026-11-21).
4. `groupIntoClusters`의 격자 묶기와 정렬은 `SafetySpotCluster.groupByCell(spots)`으로 옮겼다(2026-11-23).  
   격자 크기 상수 `CELL_DEG`도 함께 옮겼다.  
   최대 6개로 자르기(`MAX_CLUSTERS`)만 `cluster`에 남겼다.
5. 클래스 이름이 이미 말하는 SafetySpot과 Waypoint를 메서드 이름에서 지웠다.  
   `clusterSafetySpots`는 `cluster`로, `pickWaypoints`는 `pick`으로 줄였다(2026-11-23).  
   비공개 `findSpotsNearRoute`는 `findNearRoute`로 줄였다.
6. 시설 조회가 종류 여러 개를 한 번에 읽는 `SafetySpotSource.findAlongPath` 한 줄이 되었다.  
   그래서 비공개 `findNearRoute`를 없애고 `cluster` 본문에 넣었다(2026-11-29).

`pick`은 거르기(선별)와 계획 만들기(조립) 두 단계가 있어, 본문을 비공개 `filterMiddleClusters`와 `buildPlans` 둘로 나눴다(2026-09-26).  
호출부가 한 곳뿐이라 공개 함수는 하나로 유지했다.  
경유지 묶음의 낱말은 `combo`(줄임말)에서 `plan`(계획)으로 통일했다.  
계획 하나가 우회 경로 요청 한 번이 된다.

### SafetyScorer (`domain/safety/service/SafetyScorer.kt`)

경로 하나의 안전 점수를 매긴다.  
경로 근처 시설을 시설 저장소에서 읽어 세고, 계산은 `SafetyScoreCalculator`에, 응답 칸 조립은 `SafetyScoreDetail.from`에 맡긴다.

| 함수                               | 공개   | 유형 | 역할                                                            |
|------------------------------------|--------|------|-----------------------------------------------------------------|
| `findCoverage(paths)`              | 공개   | 조회 | 경로 표본점 주변 1km 에 자료가 실린 점수 항목                   |
| `score(path)`                      | 공개   | 계산 | 커버리지를 스스로 구해 아래 `score`를 부른다(편의 오버로드)     |
| `score(path, coverage)`            | 공개   | 계산 | 시설 세기, 가중치 고르기, 계산, 응답 칸 조립을 차례로 부른다    |
| `hasDataNear(item, spotTypesNear)` | 비공개 | 계산 | 한 항목의 자료가 표본점 주변에 있는지                           |
| `countAlong(path)`                 | 비공개 | 조회 | 경로 30m 안의 종류별 시설 수와 100m 안의 범죄주의구간 수를 센다 |
| `divisorKm(routeKm)`               | 비공개 | 계산 | 길이 0 인 경로도 밀도를 나눌 수 있는 길이                       |

### SafetyScoreCalculator (`domain/safety/service/SafetyScoreCalculator.kt`)

시설 수로 점수(0~100)를 계산하는 순수 계산이다.  
시설 저장소를 모른다.  
반포화점과 감점 상수도 여기 있다.

| 함수                                               | 공개   | 유형 | 역할                                               |
|----------------------------------------------------|--------|------|----------------------------------------------------|
| `calculate(counts, km, weights, coverage)`         | 공개   | 계산 | 가중 평균 후 위험 감점. 점수 낼 항목이 없으면 null |
| `fillsOf(counts, km)`                              | 비공개 | 계산 | 개수와 밀도로 항목별 채움 정도(0~1)                |
| `densityAndCountFill(count, km, halfDensityPerKm)` | 비공개 | 계산 | 밀도 채움과 개수 채움을 반씩 섞는다                |
| `weightedSum(fills, weights, coverage)`            | 비공개 | 계산 | 자료 있는 항목의 가중합                            |
| `applyRiskPenalty(normalized, riskCount, km)`      | 비공개 | 계산 | 범죄주의구간 밀도만큼 감점(최대 0.20)              |
| `fill(value, halfPoint)`                           | 비공개 | 계산 | 포화 곡선 `v/(v+half)`                             |
| `saturate(value, saturationCeiling)`               | 비공개 | 계산 | 0~1로 자르는 비율                                  |

자료 있는 항목의 가중치 합은 `SafetyWeights.coveredSum(coverage)`가, 소수 반올림과 항목 이름 목록은 `SafetyScoreDetail.from`이 갖는다.

2026-11-30 에 셋으로 나눴다.  
전에는 한 클래스(231줄)에 시설 조회, 점수 공식, 반올림과 응답 조립이 함께 있었고 비공개 11개 중 9개가 시설 저장소를 쓰지 않는 계산이었다.  
한 번만 쓰이던 비공개 `spotTypesOf(axis)`는 `SPOT_TYPES_BY_ITEM.getValue(item)`으로 합쳤다.  
안심귀갓길 항목과 그 함수 둘(`hasSafePathNear`, `safePathOverlapRatio`)은 자료가 없어 2026-11-30 지웠다.

### SafetyWeightsCatalog (`domain/safety/service/SafetyWeightsCatalog.kt`)

시간대(주간, 야간)에 따른 축별 가중치 사전.

| 함수              | 공개 | 유형 | 역할                                     |
|-------------------|------|------|------------------------------------------|
| `weightsAt(time)` | 공개 | 조회 | 밤이면 `NIGHT`, 낮이면 `DAY` 가중치      |
| `isNight(time)`   | 공개 | 계산 | 서울 월별 일출, 일몰표로 밤인지 판정한다 |

조회와 그 판정 재료가 같이 있다.  
프로덕션에서 `isNight`를 부르는 곳은 `weightsAt`뿐이고, 나머지 사용처는 `SafetyWeightsCatalogTest`다.

## 3. route 모듈: domain/marker/service

### RouteMarkerBuilder (`domain/marker/service/RouteMarkerBuilder.kt`)

미니맵에 찍을 마커(출발, 도착, 경로 주변 시설)를 만든다.

| 함수                               | 공개 | 유형 | 역할                                                    |
|------------------------------------|------|------|---------------------------------------------------------|
| `build(origin, destination, path)` | 공개 | 조립 | 출발, 도착 마커와 종류별 corridor 내 시설 마커를 모은다 |

`build`가 쓰는 보조 함수는 다른 파일에 있다.

- 종류마다 최대 12개를 경로를 따라 고르게 뽑기: `support/util`의 `List<T>.pickEvenly(count)`(`EvenPick.kt`)
- 시설을 마커로 바꾸기: `domain/marker/model/SafetySpotPoi.kt`의 `SafetySpotPoint.toPoi(markerType)`
- 미니맵 백분율 좌표로 바꾸기: 같은 파일의 `List<SafetySpotPoi>.toMiniMapPercent()`

예전의 비공개 `spreadAlongPath`는 `pickEvenly`로 옮겨져 지금은 없다.  
클래스 안에는 조립 하나만 남았다.

`build`는 원래 `buildMarkers`였는데 클래스 이름(`RouteMarkerBuilder`)이 이미 마커를 말해 줄였다(2026-11-23).

## 4. safetyspot 패키지: storage/db-core

시설은 PostgreSQL + PostGIS의 `safety_spot` 테이블에 있다.  
이 절은 2026-11-29 코드 기준으로 다시 썼다.  
경로는 `storage/db-core/.../db/core/safetyspot/` 아래이고, 폴더는 저장 매체(`common`, `postgis`, `file`)로 가른다.

### SafetySpotSource (`common/store/SafetySpotSource.kt`)

읽기 창구 인터페이스. route 모듈이 보는 것은 이 인터페이스뿐이다.  
같은 종류의 같은 좌표(소수 5자리)는 넣을 때 한 행만 남는다.

| 멤버                                             | 유형 | 역할                                             |
|--------------------------------------------------|------|--------------------------------------------------|
| `findWithinRadius(types, center, radiusMeters)`  | 선별 | 중심에서 반경 안 시설(여러 종류를 한 번에)       |
| `findTypesNear(points, radiusMeters)`            | 계산 | 여러 지점 중 어디서든 반경 안에 시설이 있는 종류 |
| `findAlongPath(types, path, withinMeters)`       | 선별 | 경로 양옆 띠 안 시설(여러 종류를 한 번에)        |
| `findByRegion(type, regionCode)`                 | 조회 | 한 지역의 시설                                   |
| `findNearestWithRegion(type, center, maxMeters)` | 선별 | 지역 코드가 있는 가장 가까운 시설(없으면 null)   |
| `countByOrigin(type)`                            | 계산 | 출처별 건수                                      |
| `countByRegion()`                                | 계산 | 지역과 종류별 건수                               |
| `findLastUpload(type)`                           | 조회 | 마지막 업로드 시각과 줄 수(없으면 null)          |

### SafetySpotWriter (`common/store/SafetySpotWriter.kt`)

쓰기 창구 인터페이스.

| 멤버                             | 유형 | 역할                                                             |
|----------------------------------|------|------------------------------------------------------------------|
| `replaceUpload(type, points)`    | 저장 | 그 종류의 업로드 행을 바꾸고, 업로드에 든 지역의 API 행을 지운다 |
| `appendNew(type, scope, points)` | 저장 | API로 받은 시설 중 없는 좌표만 넣고, 새로 넣은 수를 돌려준다     |

쓰는 곳은 둘이다.

- `replaceUpload`: 관리자 업로드(`core-admin-safety-spot`의 `UploadService`)
- `appendNew`: 관리자가 실행하는 외부 API 받기(`core-safety-spot`의 `*FillService` 4종)

### PostgisSafetySpotStore (`postgis/store/PostgisSafetySpotStore.kt`)

두 인터페이스의 구현체.  
시설 읽기는 `SafetySpotRepository`에 맡기고, 엔티티로 다루지 않는 일(묶음 넣기, 지역별 집계, 업로드 기록)만 JDBC SQL 로 직접 한다.  
업로드 교체는 지우고 넣기를 한 트랜잭션으로 묶는다.

| 함수                                        | 공개           | 유형 | 역할                                                        |
|---------------------------------------------|----------------|------|-------------------------------------------------------------|
| `findWithinRadius`, `findAlongPath`         | 공개(override) | 선별 | 좌표를 WKT로 바꿔 `findNear`에 넘긴다                       |
| `findTypesNear`                             | 공개(override) | 계산 | 지점들을 MULTIPOINT 로 묶어 근처에 있는 종류를 묻는다       |
| `findByRegion`, `findNearestWithRegion`     | 공개(override) | 조회 | 지역 질의, 가장 가까운 시설 질의                            |
| `countByOrigin`, `countByRegion`            | 공개(override) | 계산 | 출처별, 지역별 건수 질의                                    |
| `findLastUpload(type)`                      | 공개(override) | 조회 | `safety_spot_upload`의 업로드 기록                          |
| `replaceUpload(type, points)`               | 공개(override) | 저장 | 업로드 행(`origin = upload`) 교체                           |
| `appendNew(type, scope, points)`            | 공개(override) | 저장 | 새 좌표만 `origin = api`, `api_scope = scope`로 추가        |
| `findNear(types, wkt, meters)`              | 비공개         | 선별 | 도형에서 거리 안 시설 질의. 요청한 종류 순으로 돌려준다     |
| `insertNew(type, points, origin, apiScope)` | 비공개         | 저장 | 1,000개씩 `persist` 후 `flush`, `clear`. 넣은 수를 돌려준다 |
| `withoutTakenCoords(type, chunk)`           | 비공개         | 선별 | DB 와 묶음 안에서 이미 있는 좌표를 뺀다                     |
| `pointWkt`, `pathWkt`                       | companion      | 변환 | 좌표와 경로를 WKT로                                         |


### SafetySpotRepository (`postgis/store/SafetySpotRepository.kt`)

`SafetySpotPoint` 엔티티의 JPA 리포지토리.  
공간 조회 셋은 거리 조건이 PostGIS 함수라 네이티브 SQL 이고, 나머지는 메서드 이름 쿼리나 JPQL 이다.

| 함수                                       | 유형 | 역할                                |
|--------------------------------------------|------|-------------------------------------|
| `findNear(types, wkt, meters)`             | 선별 | 도형에서 거리 안의 시설(좌표 순)    |
| `findTypesNear(wkt, meters)`               | 계산 | 도형에서 거리 안에 시설이 있는 종류 |
| `findByRegion(type, regionCode)`           | 조회 | 한 지역의 시설                      |
| `findNearestWithRegion(type, wkt, meters)` | 선별 | 지역 코드가 있는 가장 가까운 시설   |
| `countByTypeAndOrigin(type, origin)`       | 계산 | 업로드 행 또는 API 행 수            |
| `findCoordKeys(type, latE5s)`              | 조회 | 그 위도들에 있는 좌표 키            |
| `countByRegion(api, minLat, ...)`          | 계산 | 지역, 종류별 건수와 중심점 합계     |
| `deleteByTypeAndOrigin(type, origin)`      | 저장 | 한 출처의 행을 한 문장으로 지운다   |
| `deleteByTypeAndOriginAndApiScopeIn(...)`  | 저장 | 그 지역들에서 받은 API 행을 지운다  |

종류 칸의 와이어 값(`emergency_bell` 등)과 enum 사이 변환은 `SafetySpotTypeConverter`가 한다.  
출처 칸(`upload`, `api`)은 `SafetySpotOriginConverter`가 한다.

### SafetySpotUploadRecordRepository (`postgis/store/SafetySpotUploadRecordRepository.kt`)

종류마다 마지막 업로드(`safety_spot_upload` 테이블)의 JPA 리포지토리다.  
키는 종류의 와이어 값이다.  
따로 적은 함수 없이 `findById`, `save`만 쓴다.

### SafetySpotFillRepository (`postgis/store/SafetySpotFillRepository.kt`)

외부 API 받기가 어디까지 갔는지(`safety_spot_fill` 테이블)의 JPA 리포지토리.  
키는 (종류 와이어 값, 범위)다.

| 함수                                           | 유형 | 역할                                      |
|------------------------------------------------|------|-------------------------------------------|
| `findByTypeCodeAndScope(typeCode, scope)`      | 조회 | 한 종류, 한 범위의 진행 위치(없으면 null) |
| `findByTypeCodeOrderByUpdatedAtDesc(typeCode)` | 조회 | 한 종류의 모든 범위 진행 위치             |
| `save(fill)`                                   | 저장 | 진행 위치를 넣거나 바꾼다(JPA 기본)       |

다음 쪽으로 넘기는 계산은 모델(`postgis/model/SafetySpotFill.kt`의 `start`, `afterPage`)이 갖는다.

### SafetySpotUploadStore (`file/store/SafetySpotUploadStore.kt`)

관리자가 올린 CSV 원본을 `{uploadDir}/originals/{code}.csv`에 종류마다 최신 하나만 둔다.  
시설 자체는 DB에 있다.

| 함수                        | 공개 | 유형 | 역할                                      |
|-----------------------------|------|------|-------------------------------------------|
| `saveOriginal(type, bytes)` | 공개 | 저장 | 올린 CSV 원본을 종류마다 최신 하나만 둔다 |
| `listOriginals()`           | 공개 | 조회 | 보관된 CSV 원본 목록                      |
| `hasUpload(type)`           | 공개 | 조회 | 그 종류의 업로드 원본이 있는지            |

### SafetySpotCsvFileStore (`file/store/SafetySpotCsvFileStore.kt`)

`data/source/` 아래 종류 폴더(`cctv`, `bell`, `lamp`, `street-lamp`, `police`)의 원본 CSV와 업로드 원본을 목록과 바이트로 내준다.  
폴더 위치는 `BUEONGI_FACILITY_SOURCE_DIR`(기본 `data/source`)다.  
행 판정은 `core-admin-safety-spot`의 `domain/csvparser/format/SafetySpotCsvFormat`이 한다.  
쪽으로 자르는 것은 `domain/csvviewer/implement/CsvViewerPageBuilder`가 한다.

| 함수                                                   | 공개   | 유형 | 역할                                                 |
|--------------------------------------------------------|--------|------|------------------------------------------------------|
| `list()`                                               | 공개   | 조회 | 원본 폴더와 업로드 원본의 CSV 파일 목록              |
| `find(origin, name)`                                   | 공개   | 조회 | 목록에서 그 출처와 이름의 파일을 찾는다. 없으면 null |
| `read(file)`                                           | 공개   | 조회 | 파일 하나의 바이트                                   |
| `toSourceFile(file, type)`, `toUploadFile(file, type)` | 비공개 | 변환 | 파일을 `SafetySpotCsvFile`로                         |

### RegionCodeFinder (`common/store/RegionCodeFinder.kt`)

좌표가 속한 자치단체 코드를 가장 가까운 CCTV로 찾는다.

| 함수          | 공개 | 유형 | 역할                                                |
|---------------|------|------|-----------------------------------------------------|
| `find(point)` | 공개 | 조회 | 20km 안의 가장 가까운 CCTV의 지역 코드(없으면 null) |

### 테스트 대역 (`src/testFixtures`)

`FakeSafetySpotSource`는 PostGIS 구현과 같은 규칙을 메모리 격자 색인(`GridSpatialIndex`)으로 흉내 낸다.  
`FakeSafetySpotWriter`는 받은 것을 그대로 기억한다.  
둘 다 `java-test-fixtures`로 다른 모듈의 테스트에 노출한다.

## 5. 유형이 겹치거나 이름과 어긋난 함수: 검토 후보

위 표에서 유형이 둘 이상이거나, 이름이 말하는 유형과 실제가 다른 함수만 모았다.  
고치라는 판정이 아니라 검토 입구다.

| 대상                                      | 무엇이 겹쳤나                            | 판정 |
|-------------------------------------------|------------------------------------------|------|
| `RouteFinder.findSafer`                   | 조회 + 선별(거리 한도)                   | 유지 |
| `RouteCandidateMerger.merge`              | 이름은 변환(`toCandidates`), 실제는 선별 | 해소 |
| `RouteTypeAssigner.assignOneRoutePerType` | 점수 계산 위임 + 유형별 선별             | 해소 |
| `SafetySpotWaypointPlanner.cluster`       | 이름은 조회(find), 실제는 계산           | 해소 |
| `SafetySpotWaypointPlanner.pick`          | 선별 + 조합 조립                         | 해소 |
| `SafetyScorer`(클래스)                    | 비공개 15개에 세 묶음                    | 보류 |
| `PostgisSafetySpotStore`(클래스)          | 질의와 저장                              | 유지 |
| `SafetyWeightsCatalog.isNight`            | 프로덕션 사용처는 `weightsAt`뿐          | 유지 |

판정마다 근거는 다음과 같다.

- `RouteFinder.findSafer`: 한도 계산은 비공개 `maxDetourDistanceMeters`로 분리했다.  
  한도 거르기 자체는 "쓸 만한 우회 경로 조회"라는 주제의 일부라 함수는 유지한다.
- `RouteCandidateMerger.merge`: `toCandidates`를 `merge`로 바꿔 클래스 이름(Merger)이 말하는 주제와 맞췄다.  
  겹침 판정은 비공개 `isNearDuplicate`로 꺼냈다.
- `RouteTypeAssigner.assignOneRoutePerType`: 유형별 고르기를 비공개 `pickIndexPerType`으로 분리했다.  
  그 안을 `pickSafe`, `pickFast`, `pickMain`으로 다시 나눴다.
- `SafetySpotWaypointPlanner.cluster`: `clusterSafetySpots`를 거쳐 `cluster`로 바꿨다.  
  클래스도 `SafeWaypointFinder`에서 `SafetySpotWaypointPlanner`로 바꿨다.
- `SafetySpotWaypointPlanner.pick`: 비공개 `filterMiddleClusters`와 `buildPlans`로 분리했다. combo 낱말은 plan으로 통일했다.
- `SafetyScorer`: 공개 함수 유형은 계산 하나로 통일돼 있고, 나눠도 쓰는 곳이 이 클래스뿐이라 지금은 얻는 게 없다.  
  세기(`countAlong`)를 다른 곳이 또 쓰게 되면 그때 분리한다.
- `PostgisSafetySpotStore`: 읽기와 쓰기 두 창구를 한 클래스가 구현한다.  
  둘 다 같은 테이블과 출처 규칙을 써서 나누면 SQL과 좌표 중복 규칙이 두 파일로 갈린다.
- `SafetyWeightsCatalog.isNight`: 일출, 일몰 경계 판정 자체가 테스트로 검증할 규칙이라 공개로 둔다.  
  비공개로 내리고 `weightsAt` 결과로 우회 검증하면 테스트가 더 흐려진다.

반대로 유형이 하나로 깔끔한 것은 다음과 같다.

- `RouteOptionService`(흐름)
- `RouteTypeCatalog`(조회)
- `RouteOptionAssembler`(조립)
- `RouteMarkerBuilder`(조립)
- `SafetySpotUploadStore`(저장과 조회 짝)
