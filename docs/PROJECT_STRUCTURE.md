# 프로젝트 구조

도메인마다 모듈을 하나씩 둡니다.  
한 기능의 컨트롤러부터 서비스까지가 한 모듈 안에서 끝납니다.  
레이어 이름과 패키지 규약은 [team-dodn/spring-boot-kotlin-template](https://github.com/team-dodn/spring-boot-kotlin-template)을 따릅니다.

```text
core/
├── core-app/                # 유일한 실행 모듈: application.yml, /api/health, /api/app-info, 웹 테스트
├── core-route/              # 경로 비교(후보 수집, 안전 점수, 경로변 시설)
├── core-share/              # 위치 공유, 관리자 공유 조회
├── core-place/              # 장소 검색
├── core-safety-spot/        # 주변 안심시설 조회, 관리자가 실행하는 외부 API 받기(fill)
├── core-auth/               # 로그인, JWT, SecurityConfig
├── core-admin-safety-spot/  # 관리자 시설 현황, CSV 파일 보기와 업로드
├── core-common/             # 둘 이상의 도메인이 쓰는 것, 앱 전역 웹 설정(advice, CORS, 필터)
└── core-enum/               # 여러 계층이 함께 쓰는 enum
storage/
├── db-core/                 # PostgreSQL + PostGIS(Flyway). 안심시설, 마지막 업로드, 받기 진행 위치, CSV 원본 보관
└── redis-core/              # Redis. 위치 공유 세션
clients/                     # 외부 API 어댑터: core, storage를 참조하지 않음
├── client-place/            # 장소 검색 계약(외부 호출 없음)
├── client-tmap-place/       # 장소 검색 Tmap 구현(client-place 계약을 구현)
├── client-tmap/             # Tmap 보행 경로
├── client-datagokr-security-lamp/   # 보안등(공공데이터포털)
├── client-safetydata-street-lamp/   # 가로등(재난안전데이터)
├── client-safemap/          # 치안시설(생활안전지도)
└── client-safe182/          # 아동안전지킴이집(안전Dream)
support/
├── logging/                 # 로그 형식, traceId
└── util/                    # 도메인 지식 없는 범용 함수(좌표 변환, 통계, 포맷 등)

docs/                        # API 계약, 외부 서비스, 저장 구조, 안심시설 종류별 문서
deploy/                      # 운영 배포(docker-compose, Caddy)
web/                         # 관리자 웹(admin/)과 보호자 웹(guardian/). React + Vite. Gradle 빌드와 무관하고 이미지도 따로
data/source/                 # 안심시설 원본 CSV(gzip) 보관
.claude/skills/              # 에이전트가 읽는 스킬: 코딩 규칙(kotlin-*), 객체 설계, 일하는 방식, 문서 형식
.github/workflows/           # CI, 스킬 리뷰, 이미지 배포(백엔드, 웹)
compose.yaml                 # 로컬 개발용 PostGIS, Redis
```

- 도메인 모듈 안은 `api/`와 `domain/`으로 나눕니다.  
  `api/`에는 `controller/`, `request/`, `response/`를 둡니다.  
  `domain/`에는 `service/`, `model/`, 필요하면 `config/`, `error/`를 둡니다.  
  역할별 폴더는 파일이 10개를 넘을 때부터 나눕니다.
- 한 도메인 안에 주제가 여럿이면 `domain/` 아래를 주제로 먼저 나누고 그 안에 `service/`, `model/`, `error/`를 둡니다.  
  예: `core-safety-spot`의 `domain/fill`, `domain/nearby`, `domain/police`.  
  예: `core-route`의 `domain/safety`, `domain/marker`.  
  예: `core-admin-safety-spot`의 `domain/upload`, `domain/csvviewer`, `domain/status`, `domain/csvparser`.
- `service/`에 서비스와 도구가 섞여 구분이 안 되면 `service/`에는 `@Service`만 두고, 도구는 역할 이름 폴더로 옮깁니다.  
  예: `core-admin-safety-spot`의 `domain/csvparser/format`, `reader`.  
  서비스 하나만 쓰는 도구는 `implement`에 둡니다.  
  방향은 `AdminSafetySpotPackageRuleTest`가 지킵니다.
- 도메인 모듈끼리는 참조하지 않습니다.  
  공유가 필요하면 `core-common`이나 `storage` 인터페이스를 거칩니다.
- storage 모듈은 저장 기술마다 하나입니다.  
  도메인은 패키지로 가르고, 그 아래를 저장 매체(`common`, `postgis`, `file`)로, 다시 역할(`store`, `model`)로 나눕니다.  
  예: `storage/db-core/.../db/core/safetyspot/postgis/store/`.  
  `common`은 어느 매체에도 묶이지 않는 창구 인터페이스와 값 타입입니다.  
  `redis-core`는 매체가 하나라 도메인 아래에 바로 `store`, `model`을 둡니다.
- `/api/admin/**`은 모듈이 아니라 경로 규약입니다.  
  관리자 조회도 그 데이터를 가진 도메인 모듈이 답합니다.
- `@WebMvcTest`, `@SpringBootTest`는 `core-app`에만 둡니다.  
  모듈을 넘나드는 테스트 대역은 `java-test-fixtures`로 노출합니다.  
  예: `storage:redis-core`의 `InMemoryShareSessionStore`.  
  예: `storage:db-core`의 `FakeSafetySpotSource`, `FakeSafetySpotWriter`.
- 모듈마다 자기 설정 yml을 갖고(`db-core.yml`, `client-tmap.yml` 등), `application.yml`이 `spring.config.import`로 합칩니다.
- DB 스키마는 Flyway가 관리합니다.  
  마이그레이션 파일은 `storage/db-core/src/main/resources/db/migration/`에 둡니다.
