# 코드 작성 규칙

모든 백엔드 코드와 리뷰에 적용합니다.  
레이어별 예시와 리뷰 절차는 이 저장소의 [`.claude/skills/`](../.claude/skills/README.md)(`kotlin-*` 스킬)에 있습니다.

## 레이어와 모듈

1. Controller는 요청 변환, 인증 정보 추출과 서비스 위임만 합니다.  
   응답 DTO는 서비스가 `XxxResponse.from(...)`으로 만들어 돌려줍니다.  
   검증은 스키마 계층에서 합니다.  
   본문 DTO의 `@Valid`를 쓰거나, 요청 DTO가 만들어질 때 스스로 검사합니다(예: `RouteRequest`, `NearbySafetySpotsRequest`의 좌표 범위).
2. 업무 흐름은 각 도메인 모듈의 `domain/*`에서 조율합니다.
3. 상세 구현은 구현 레이어로 분리하고 재사용 가능한 단위로 씁니다(예: `SafetyScorer`, `SafetySpotWaypointPlanner`, `RouteFinder`).
4. 저장소 접근은 storage 모듈(`storage:db-core`, `storage:redis-core`)로 격리합니다.  
   DB, 파일과 Redis 접근 코드는 storage 밖에 두지 않습니다.
5. 참조는 상위에서 하위로 한 방향입니다: `core-app` -> `core-<도메인>` -> (`core-common`, `core-enum`, storage, clients, support).  
   storage와 clients는 서로 참조하지 않고 `core-<도메인>`, `core-common`도 참조하지 않습니다.  
   둘이 쓸 수 있는 것은 support와, storage의 `core-enum`(저장하는 enum)뿐입니다.  
   clients 안에서는 구현 모듈이 자기 계약 모듈만 참조합니다(`client-tmap-place` -> `client-place`).  
   support는 아무것도 참조하지 않습니다.  
   도메인 모듈끼리는 참조하지 않습니다.
6. 외부 시스템과 프레임워크에 의존하는 로직은 도메인 모델 밖(clients, storage)에 둡니다.

## 이름

7. 클래스 이름은 대상(도메인, 역할, 책임)을 나타냅니다.  
   구현 레이어는 `~Finder`, `~Scorer`, `~Planner`, `~Assembler`처럼 역할이 드러나게 짓습니다.
8. 메서드 이름은 그 클래스 맥락에서 하는 동작을 나타냅니다.  
   클래스가 대상을 충분히 말하면 `list`, `create`처럼 짓고, 모호하면 `getById`, `listActive`처럼 조건이나 대상을 덧붙입니다.
9. 저장소 계층은 `findBy...`, `existsBy...`, `save`, `deleteBy...`처럼 의도가 드러나게 짓습니다(예: `ShareSessionStore.findByToken`).
10. 도메인 용어(route, place, share, safetySpot)를 클래스와 메서드 이름에 일관되게 씁니다.

## 도메인 모델

11. 상태 변경 규칙과 불변식은 엔티티 메서드에 둡니다(예: `ShareSession.withLocation()`, `isExpired()`).  
    밖에서 필드를 직접 바꾸지 않습니다.
12. 애그리게이트 경계를 넘는 상태 변경은 루트 엔티티를 통해 합니다.
13. 도메인 서비스는 유스케이스 조율에 집중합니다(예: `ShareService`, `RouteOptionService`).

## 기초 문법과 가독성

14. 코드를 모르는 사람도 흐름을 따라갈 수 있게 기초 문법으로 씁니다.  
    널 단언(`!!`), 리플렉션과 기교는 쓰지 않습니다.  
    조건 분기는 한 줄로 압축하지 않고 여러 줄 블록(`{ }`)으로 씁니다.
15. 클래스에는 "왜 이렇게 했는지"를 한국어로 남깁니다.  
    수학, 동시성처럼 본질적으로 어려운 코드는 한 파일에 모으고 테스트로 정답을 보증합니다.
16. 웹 DTO, 도메인 입력과 저장 모델을 계층별로 나누고, 변환 메서드(`toReport`, `toStoredRoute` 등)는 DTO 안 한 곳에 모읍니다.  
    저장 모델은 불변 data class로 둡니다.
17. 최상위 `class`, `data class`, `enum class`, `interface`, `object`는 이름이 같은 개별 `.kt` 파일에 둡니다.  
    중첩 타입만 소유 클래스 파일 안에 둡니다.

## URL

18. 경로는 자원을 가리키고, 행위는 HTTP 메서드가 말합니다.  
    자원은 복수형 명사와 하이픈 표기(`/api/safety-spots`), 단건은 경로 식별자, 걸러 보기는 쿼리 문자열로 나타내며 중첩은 한 겹까지만 둡니다.  
    경로에 `create`, `end`, `search` 같은 동사를 넣지 않습니다.  
    생성은 201, 본문 없는 삭제는 204, 그 외 성공은 200을 돌려줍니다.  
    경로는 메서드의 매핑(`@GetMapping("/api/...")`)에 전체를 적고, 클래스에 `@RequestMapping`을 두지 않습니다.
    - 이 규칙 전에 만든 경로 일부(`/share/create`, `/share/{token}/end`, `/api/places/search` 등)는 어긋나 있습니다.  
      웹과 모바일이 이미 부르고 있어 클라이언트와 한 번에, 사람 승인 후에만 바꿉니다.
    - 새 엔드포인트는 처음부터 이 규칙대로 만듭니다.
