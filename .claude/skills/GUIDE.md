# 백엔드 코딩 규칙 스킬

> **이 폴더는 에이전트가 읽습니다.**  
> Kotlin 파일을 고칠 때 적용됩니다.  
> 저장소 루트가 곧 백엔드입니다.  
> `core/`, `storage/`, `clients/`, `support/` 가 루트 바로 아래에 있습니다.

Kotlin 1.9.25 + Spring Boot 3.4.0 + Java 21, Gradle 멀티모듈 백엔드의 규칙이다.

과설계 방지(YAGNI)는 사용자 레벨 `ponytail` 스킬이 담당하며 백엔드 작업에도 함께 적용된다.

**24종을 다 읽지 않는다.**  
아래 "항상" 다섯을 읽고, 나머지는 지금 고치는 파일이 무엇인지에 따라 골라 읽는다.

## 전제하는 구조: 예시를 옮길 때 이것에 맞춘다

| 항목        | 규약                                                                                                                  |
|-------------|-----------------------------------------------------------------------------------------------------------------------|
| 부팅 모듈   | `core/core-app` 하나뿐 (`bootRun`, `bootJar`, `@WebMvcTest`, `@SpringBootTest` 는 여기서만)                           |
| 도메인 모듈 | `core/core-<도메인>`: 도메인마다 모듈 하나                                                                            |
| 공용        | `core/core-common`(`ApiException`, `ApiControllerAdvice`), `core/core-enum`(여러 모듈이 쓰는 enum)                    |
| 저장        | `storage/db-core`(PostGIS), `storage/redis-core`(Redis)                                                               |
| 외부 연동   | `clients/client-*` (core-common 을 의존하지 않는다)                                                                   |
| 서비스      | 애플리케이션 서비스 `application/service/`(유스케이스, 트랜잭션) + 도메인 서비스 `domain/service/`(재사용 단위)       |
| 지원        | `support/logging`, `support/util`                                                                                     |
| DB          | **PostgreSQL 16 + PostGIS**, 스키마는 Flyway(`storage/db-core/src/main/resources/db/migration/`)                      |
| 에러 응답   | Spring `ProblemDetail` + `code` 속성. 응답 래퍼(`{result, data, error}`)는 없다                                       |
| 테스트      | JUnit5 + AssertJ + **mockito-kotlin 5.2.1**. 컨텍스트, DB 테스트는 `@Tag("context")`, `unitTest` 태스크가 그것을 뺀다 |
| 프로파일    | 기본(default) + `local`(`application-local.yml`). 비밀값은 환경변수, `.env.local`                                     |
| URL         | 자원 복수형, 하이픈, 동사 금지. 기존 경로는 승인 전까지 유지, `/api/v1` 버저닝은 요구하지 않는다                      |

## 일하는 방식

아래 Kotlin 규칙 24종과 별개로, 일을 맡았을 때의 순서/확인/보고는 [agentic-coding](agentic-coding/SKILL.md) 이 정한다.  
읽기 먼저, 작게 나눠 단계마다 확인, 설계 결정은 사용자에게 묻기, 확인한 것과 못한 것을 나눠 보고하기를 다룬다.  
코드 규칙과 어긋나면 5대 원칙을 따른다.

## 5대 원칙

아래 다섯 원칙은 어느 계층을 고치든 함께 읽는다.  
제 1원칙이 가장 앞서고, 나머지 네 원칙과 저장소의 모든 규칙이 여기에 종속된다.  
원칙의 본문은 각 스킬에 있고, 계층별 스킬은 이 원칙을 그 계층의 코드로 풀어 쓴 것이다.

| 원칙 | 스킬                                                                        | 한 줄 요약                                                                                  |
|-----:|-----------------------------------------------------------------------------|---------------------------------------------------------------------------------------------|
|    1 | [kotlin-principle-simplicity](kotlin-principle-simplicity/SKILL.md)         | 단순함이 최우선: 쉬운 단어, 한 개념은 한 낱말, 불필요한 분기 줄이기, 주석보다 코드 먼저     |
|    2 | [kotlin-principle-minimal-change](kotlin-principle-minimal-change/SKILL.md) | 최소 수정, 무파괴: 범위는 요청이 지목한 곳까지, 리팩터링과 동작 변경 분리, 옆 문제는 알리기 |
|    3 | [kotlin-principle-change-points](kotlin-principle-change-points/SKILL.md)   | 변경 지점 통제: 고칠 곳을 하나로, 타입 명시, `else` 없는 `when`, 도메인 이름                |
|    4 | [kotlin-principle-data-flow](kotlin-principle-data-flow/SKILL.md)           | 데이터 흐름: 경계 양쪽의 자료형 일치, 필요한 변환만 경계에서 한 번, 단일 원본               |
|    5 | [kotlin-principle-data-control](kotlin-principle-data-control/SKILL.md)     | 데이터 통제: `val` 만 가진 DTO, 인자 제자리 수정 금지, 게터는 복사본, 상태는 메서드로       |

## 항상

| 스킬                                                  | 다루는 것                                                                     |
|-------------------------------------------------------|-------------------------------------------------------------------------------|
| [kotlin-common](kotlin-common/SKILL.md)               | 자료형, 불변성, 조건문 풀어쓰기, 이름, 예외, 주석, 검증                       |
| [kotlin-abstraction](kotlin-abstraction/SKILL.md)     | 이름 짓기와 추상화 레벨: 함수를 어떻게 쪼개고 무엇이라 부를지, 어느 층에 둘지 |
| [kotlin-module-layout](kotlin-module-layout/SKILL.md) | 새 파일을 어느 모듈, 패키지에 둘지, 의존 방향, 도메인 경계                    |
| [kotlin-test](kotlin-test/SKILL.md)                   | 한 메서드 = 한 기능, mockito-kotlin 범위, 계층별 테스트 대상, `context` 태그  |
| [kotlin-minimal-tests](kotlin-minimal-tests/SKILL.md) | 쓸지 말지, 몇 개 쓸지, 무엇을 확인할지, 가짜를 언제 쓸지: 하나부터, 결과 확인 |

## 책임을 누구에게 줄지

판단과 계산을 어느 객체에 둘지는 [oop-responsibility-design](oop-responsibility-design/SKILL.md) 이 정한다.  
애플리케이션 서비스가 길어질 때, 종류별 분기가 늘 때, 값을 꺼내 바깥에서 계산하는 코드를 볼 때 읽는다.  
8단계 상세 과정은 같은 폴더의 `reference.md` 에 있다.  
Kotlin 규칙 24종과 별개이고, 어긋나면 5대 원칙을 따른다.

## 리뷰할 때

바뀐 코드를 리뷰할 때는 [code-reviewer](code-reviewer/SKILL.md) 를 쓴다.  
처음 보는 사람의 눈으로 함수 이름과 추상화 높이를 먼저 보고, 그다음 바뀐 파일에 맞는 스킬의 적발 신호를 한 줄씩 댄다.  
코드는 고치지 않고 지적만 남긴다.  
함수 이름과 추상화 높이는 다른 스킬이 다르게 말해도 지적하고, 다르게 말한다는 사실을 덧붙인다.

맞게 동작하는지(버그와 운영 위험)는 [spring-kotlin-code-review](spring-kotlin-code-review/SKILL.md) 로 따로 본다.  
트랜잭션, 프록시, API 계약, JPA, 보안, 배포 순서, 빠진 테스트를 다룬다.  
두 스킬은 보는 것이 달라 함께 돌린다.

`spring-kotlin-code-review` 는 바깥에서 가져온 영어 스킬이다.  
출처는 `JetBrains/skills`, 원본은 `Kotlin/kotlin-backend-agent-skills` (MIT) 다.  
원문 그대로 두어 이 폴더의 다른 스킬과 형식이 다르고, 라이선스는 그 폴더의 `LICENSE` 에 있다.  
이 스킬의 조언이 저장소 스킬과 어긋나면 저장소 스킬을 따른다.

## 커밋할 때

커밋 메시지, 커밋 나누기, 커밋 전 검증은 [commit-convention](commit-convention/SKILL.md) 을 따른다.  
섞인 변경이나 이미 만든 커밋을 역할별로 나누는 절차는 [commit-splitting](commit-splitting/SKILL.md) 이 맡는다.  
그 스킬대로 `git log --format=%s -20` 의 기존 형식이 앞선다.  
이 저장소는 `type(scope): 제목` 이다.

## 기능 하나를 만들 때: 아래에서 위로

새 도메인은 이 순서로 만든다.  
아래에서 위로 쌓아야 상위 계층이 이미 있는 것을 조립하게 된다.

| #   | 스킬                                                              | 언제                                                                                                     |
|-----|-------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------|
| 1   | [kotlin-entity](kotlin-entity/SKILL.md)                           | 테이블, 상태 변경: `@Entity`, `protected set` + 행위 메서드, 애그리게이트 (JPA 를 쓰는 storage 모듈만)   |
| 2   | [kotlin-migration](kotlin-migration/SKILL.md)                     | **테이블을 바꾸면 반드시 함께**: PostgreSQL/PostGIS Flyway 파일 이름, 자리, 무중단 배포 순서             |
| 3   | [kotlin-repository](kotlin-repository/SKILL.md)                   | 쿼리 추가, 공간 쿼리, 대량 적재: Store 인터페이스, 페이징, N+1, 시퀀스 키 배치                           |
| 4   | [kotlin-domain-service](kotlin-domain-service/SKILL.md)           | 재사용 단위: `Finder`, `Appender`, `Calculator`. 저장 모델과 도메인 사이 변환, 한 모델에 둘 수 없는 판단 |
| 5   | [kotlin-application-service](kotlin-application-service/SKILL.md) | 업무 흐름: 유스케이스 조립, `@Transactional` 경계, 도메인 모델 반환                                      |
| 6   | [kotlin-dto](kotlin-dto/SKILL.md)                                 | 요청, 응답 형태: `Request`, `Response` 이름 규약, 검증 애너테이션                                        |
| 7   | [kotlin-controller](kotlin-controller/SKILL.md)                   | 엔드포인트: `@RestController`, 요청 변환, 인증 정보 추출                                                 |

## 상황에 따라

| 스킬                                        | 언제                                                                                                                |
|---------------------------------------------|---------------------------------------------------------------------------------------------------------------------|
| [kotlin-style](kotlin-style/SKILL.md)       | 조건, 분기, 반복의 Kotlin 문법: sealed 상태, `else` 없는 `when`, null 좁히기, 함수 본문 모양, 코루틴 취소 예외      |
| [kotlin-error](kotlin-error/SKILL.md)       | 실패 분기를 만들 때: 실패 종류와 code 만 갖는 `ApiException`, HTTP 번역은 컨트롤러 계층, `ProblemDetail`, 로그 레벨 |
| [kotlin-auth](kotlin-auth/SKILL.md)         | 로그인, 권한, "내 것만 조회": 소유자 스코프, 401, 403, 404 구분                                                     |
| [kotlin-client](kotlin-client/SKILL.md)     | 외부 API 연동: 처음 붙일 때 실응답부터 확인하는 법, `clients/client-*`, `internal` 캡슐화, 타임아웃, 쿼터, 폴백     |
| [kotlin-config](kotlin-config/SKILL.md)     | 설정값, 접속 정보, API 키: 모듈별 yml, default, `local` 프로파일, 비밀값 주입, 로컬 PostGIS                         |
| [kotlin-logging](kotlin-logging/SKILL.md)   | 로그를 남길 때: 레벨 기준, `{}` 치환, 넣으면 안 되는 것, 서버의 로그 감시가 읽을 줄                                 |
| [kotlin-api-docs](kotlin-api-docs/SKILL.md) | API 계약 문서를 고칠 때: 손으로 쓰는 문서, (도입 시) REST Docs                                                      |

## 문서 구조

스킬 24종 모두 같은 모양이다.  
마지막 두 절만 봐도 리뷰는 된다.

- **규칙**: 지켜야 할 것
- **적발 신호**: 리뷰에서 잡아낼 패턴과 심각도
- **체크리스트**: 작업을 끝내기 전 확인할 것

## 심각도: 정의는 여기 한 곳

| 심각도         | 뜻                                                                 | 리뷰에서                                            |
|----------------|--------------------------------------------------------------------|-----------------------------------------------------|
| **Critical**   | 계층 붕괴, 데이터, 보안 사고, 와이어 계약 파손, 변경이 번지는 구조 | **머지 차단.** 머지 전에 고친다                     |
| **Important**  | 유지보수성, 가독성, 과설계                                         | 수정 권장 코멘트. 고치지 않으면 PR 에 이유를 남긴다 |
| **Code Smell** | 취향에 가까운 작은 냄새                                            | 참고 코멘트. 그 줄을 고칠 일이 생기면 함께 고친다   |

각 스킬의 적발 신호 표는 이 세 단계만 쓴다.

## 예시 코드

예시는 가상 Todo 도메인이다.  
공간 쿼리처럼 좌표가 필요한 예시는 가상 정류장(Station) 도메인을 쓴다.  
경로와 모듈 이름은 위 「전제하는 구조」를 따른다 (`core/core-<도메인>`, `storage/db-core`).  
특정 프로젝트의 이름, 도메인, 실코드는 적지 않는다.
