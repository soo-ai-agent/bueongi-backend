# 코딩 스타일 (언어/프레임워크 무관)

bueongi의 **공통 코딩 스타일 문서**다. `.claude/skills/backend-spring-kotlin`·`frontend-react`
두 코딩 스킬은 공통 규칙(타입 명시·guard clause·과한 설계 금지·주석·에러 처리)을 각자 반복하지 않고
이 문서를 전제로 그 위에 언어별 규칙을 얹는다.

**우선순위**: 충돌 시 `CLAUDE.md`와 `backend/README.md`("코드 작성 규칙")가 이 문서보다 우선한다.
프로젝트 고유의 패턴·계층 계약은 `CLAUDE.md`(5·6절), `backend/README.md`, `docs/plan.md`를 본다.

## Quick Rules

- MUST make code work for intended behavior and edge cases.
- MUST separate high-level workflow from low-level implementation details.
- MUST give function parameters and return values explicit types when the language supports it.
- MUST keep type-only information from changing runtime dependencies or framework behavior.
- SHOULD prefer explicit models over raw dictionaries or tuples.
- SHOULD handle special cases first and leave the default flow last.
- SHOULD add types at boundaries and split responsibilities by reason to change.
- SHOULD normalize path, URL, and resource identifiers at system boundaries.
- SHOULD isolate side effects from pure business logic.
- MUST NOT create single-use abstractions or speculative configurability.
- MUST NOT change public contracts without explicit approval.
- MUST keep refactoring, behavior changes, and formatting-only changes separate.
- MUST verify uncertain library behavior before relying on it.

## 코드 품질 표준

1. **Functionality**: 모든 코드는 의도대로 동작해야 하며 예외/경계 케이스를 처리한다.
2. **Readability**: 변수와 함수명은 서술적이어야 하며, "매직 넘버"를 지양한다. 가능한 언어에서는 타입 힌트를 필수로 적용한다.
3. **Simplicity**: KISS, DRY 원칙을 따른다. 단, "DRY를 지키려고 잘못된 추상화를 만드는 것"보다는 약간의 중복이 낫다.
4. **Modern Practices**: 언어와 프레임워크의 최신 안정 버전 기능을 사용하되, 트랜스파일/추가 빌드가 필요한 문법은 도입 비용을 먼저 본다.
5. **Safety**: 민감 정보 노출과 미검증 입력을 차단한다.

## 과한 설계 금지

- 요청받지 않은 기능, 설정 옵션, 확장 포인트를 만들지 않는다.
- 한 번만 쓰이는 코드를 위해 abstraction, base class, framework를 추가하지 않는다.
- 실제로 발생할 수 없거나 호출자가 처리할 수 없는 실패 경로를 억지로 만들지 않는다.
- 작은 함수 몇 개와 명확한 흐름으로 충분하면, 더 큰 구조를 도입하지 않는다.
- 구현이 커졌다면 모든 줄이 요청과 직접 연결되는지 확인한다.

## 데이터 모델링 (No Raw Dictionaries / Tuples)

복잡한 데이터를 함수 사이로 넘길 때 의미 없는 `dict`/`Map`/`object`/`tuple`
사용을 피한다. 절대적으로 필요한 상황이 아니라면 명확한 구조체를 사용한다.

- **Pydantic / BaseModel** : API 스키마, 외부 입력 검증, 복잡한 설정값.
- **Dataclasses / 동등 구조** : 내부 상태 관리, 가벼운 데이터 컨테이너.
- **NamedTuple / 동등 불변 구조** : 불변·단순 데이터.
- **TypeScript interface / type** : 외부와 주고받는 형태와 내부 흐름을 분리해 정의.

행동 지침:

- **ENFORCE**: 2개 이상의 연관된 데이터를 반환하는 함수는 구조화된 객체를 반환한다.
- **AVOID**: `dict`, `tuple` 은 임시 조립, 외부 라이브러리 요구, 성능상 확인된 병목처럼 명확한 이유가 있을 때만 쓴다.
- **CHECK**: 코드를 확정하기 전, `dict[str, Any]` / `tuple` / `any` / `unknown` 대신 명시적 모델을 적용할 수 있는지 본다.
- **ORGANIZE**: 모델은 `models.*`, `schemas.*`, `types.*` 같은 한 곳에 모아 둔다.
- **NAME**: DTO, Schema, Model은 역할이 다르면 이름과 위치로 구분한다.
- **CONSISTENT**: 같은 개념은 한 가지 표현으로 — DTO·도메인·저장 계층에서 같은 데이터가 서로 다른 타입/이름/단위로 갈라지지 않게 한다. 원천(source of truth)을 하나로 두고 경계에서만 변환한다.

## 읽히는 함수 구조

코드는 독자가 흐름을 먼저 이해하고 세부 구현으로 내려갈 수 있게 배치한다.
파일과 함수 모두 가능하면 Stepdown Rule을 따른다.

- 공개 함수나 entrypoint는 상단에서 전체 workflow를 드러낸다.
- 세부 계산, 변환, 검증, I/O 처리는 아래쪽의 작은 함수로 내린다.
- 하나의 함수 안에서 workflow orchestration과 세부 구현을 길게 섞지 않는다.
- 함수 이름은 동사로 시작하고, 수행하는 일이나 반환하는 값을 문장처럼 드러낸다.
- 함수는 짧게 유지하되, 단순한 코드를 억지로 쪼개지 않는다.
- 람다·익명 함수는 최소화한다. 짧고 자명한 것만 인라인으로 두고, 로직이 있거나 재사용·테스트가 필요하면 이름 붙인 함수로 뺀다 — 이름이 곧 설명이 된다.
- 화살표(`->`/`=>`)가 겹치는 코드(중첩 람다·긴 `.map{}.filter{}` 체인·`when` 다분기)는 이름 붙인 함수·중간 변수·early return으로 풀어 화살표 수를 줄인다.
- 섹션 순서와 helper 배치는 관련 파일의 기존 패턴을 우선 따른다.
- 흐름과 의도는 이름·구조만으로 읽혀야 한다 — 독자의 영어 독해력이나 주석에 기대지 않는다. 영어가 약한 사람도 흐름을 따라갈 수 있게, 긴 영어 표현 대신 이름 붙인 변수와 작은 함수로 푼다.

## 읽기 쉬운 분기와 예외 정책

분기와 예외 처리는 읽는 순서가 정책을 설명해야 한다. 사람이 조건의
부정과 중첩을 따라가며 해석하게 만들지 않는다.

- 특수 사례, 실패, 재시도 불가 조건은 먼저 `return` 하거나 `raise` 한다.
- 정상 흐름과 기본 정책은 마지막에 남긴다.
- 중첩된 `if` 보다 guard clause 를 우선 사용한다.
- 조건이 길거나 정책성이 있으면 변수, 상수, 작은 함수로 이름을 붙인다.
- `return True` / `return False` 만 남기지 말고 무엇이 참인지 드러나는 식을 쓴다.
- 알 수 없는 값에 대한 기본 정책은 마지막 줄에서 명확히 보이게 한다.

예외 재시도 정책처럼 판단 기준이 중요한 코드는 유지보수자가 조건의
우선순위와 기본 정책을 쉽게 읽고 판단할 수 있게 작성한다. 특정 형태를
기계적으로 따르기보다, "무엇을 먼저 제외하는지", "무엇을 별도로
판단하는지", "마지막 기본 정책은 무엇인지"가 코드에서 드러나야 한다.

## 타입 명시와 책임 분리

타입 힌트는 장식이 아니라 경계를 설명하는 도구다. 값의 모양이
중요하거나 여러 계층을 지나면 명시적 타입을 만든다.

- 함수 인자와 반환 타입은 언어가 지원하는 범위에서 명시한다.
- 지역 변수도 선언 시 자료형을 반드시 명시한다 — 값이 자명한 리터럴이라도(`const n: number = 5`, `val n: Int = 5`). 추론에 기대지 않고 타입을 눈에 보이게 둔다.
  - 예외: 구조분해 바인딩(`const { a, b } = obj`, `const [x, setX] = useState()`)과 함수 표현식 const(`const f = (…) => …`)는 값 바인딩이 아니라 각각 **원천 타입**과 위의 **함수 인자·반환 타입 명시** 규칙으로 대신한다(변수 자료형 표기가 물리적으로 불가하거나 시그니처가 이미 타입을 드러냄).
- `None`, `null`, `undefined`, optional 값은 타입에서 명확히 드러낸다.
- `null`/`undefined`/`None` 같은 불명확한 값은 최소화한다. 없음이 꼭 필요할 때만 타입(Optional 등)으로 드러내고, 습관적 nullable 선언이나 빈 기본값 남발은 피한다.
- null 사용을 적극 자제한다 — null 반환보다 빈 컬렉션·기본값·부재를 나타내는 전용 타입을 우선한다. nullable은 정말 필요한 경계에서만 쓴다.
- **`?`(nullable·optional) 기호는 최소화가 기본이다.** 기본값·빈 컬렉션·부재 전용 타입으로 없앨 수 있으면 없앤다. 그래도 선언해야 한다면(와이어/저장 계약, '없음'이 실제 상태인 경우) **선언부에 왜 없음이 가능한지 1줄 주석을 의무로 남긴다** — 이 사유 주석은 무주석 원칙의 허용 예외다.
- `unknown` 도 `any` 처럼 자제한다 — 경계에서 즉시 좁혀 명시 타입으로 바꾼다.
- 값의 집합이 닫혀 있으면(상태·종류·구분 코드) 원시 문자열이나 매직 넘버 대신 enum(또는 Kotlin sealed class / TS union type)으로 선언한다. 타입이 허용 값의 범위를 스스로 설명하게 한다.
- 단일 객체와 collection은 타입과 이름에서 구분한다. 예: `user` / `users`.
- collection 타입은 element, key, value의 의미까지 드러내는 표기를 쓴다.
- 반복되는 callable이나 복합 타입은 이름 있는 type alias나 동등한 구조로 표현한다.
- `dict[str, Any]` 와 의미 없는 `tuple` 은 임시 조립이나 외부 응답 처리에만 제한한다.
- 외부 입력, 프로세스 간 메시지, API 요청/응답은 DTO/스키마로 분리한다.
- DTO 는 직렬화/검증 경계를 표현하고, 비즈니스 로직은 service 나 handler 에 둔다.
- 서버, 클라이언트, DTO, 실행 로직이 한 파일에 섞이면 먼저 역할별 분리를 검토한다.
- 타입을 맞추기 위해 가짜 초기값이나 실제 값과 다른 placeholder를 넣지 않는다.
- 타입 전용 선언이나 import가 runtime dependency, circular dependency, framework decode 동작을 바꾸지 않게 한다.
- 같은 symbol은 프로젝트가 정한 canonical source에서 가져오고, re-export와 구현 module을 섞어 중복 import하지 않는다.
- 함수는 하나의 변경 이유를 갖게 한다. 책임 분리는 변경 이유가 다를 때 적용한다.
- 단순한 코드까지 억지로 쪼개지 않는다.

## 경계 값과 배치

외부 경계에서 들어온 값은 안쪽 코드가 다루기 좋은 형태로 한 번 정규화한다.
정규화 뒤에는 raw string, loosely typed object, domain value를 섞지 않는다.

- filesystem path, URL, resource id는 경계에서 프로젝트 표준 타입이나 value object로 바꾼다.
- class/static state와 instance state는 선언 위치, 이름, 타입으로 구분한다.
- line wrapping은 프로젝트 formatter나 linter 계약을 우선한다.
- formatter 계약이 없으면 줄 수보다 의미 단위, 소유 범위, diff 안정성을 우선한다.

## UI·스타일·서비스 분리

한 파일이 화면 렌더·스타일 정의·데이터 호출을 모두 떠안지 않게 한다.

- **스타일은 별도 파일로 분리한다.** 컴포넌트 TS 안에 스타일 정의(StyleSheet.create, 큰 인라인 style 객체, CSS-in-JS)를 두지 않는다.
  - React Native: `Foo.tsx` 의 스타일은 `Foo.styles.ts` 로 뺀다.
  - 웹: 전역/컴포넌트 CSS 파일 또는 채택한 디자인시스템(Tailwind 토큰)으로 표현한다. 인라인 `style={{}}` 객체는 지양한다(동적 계산 값 한둘만 예외).
- **UI 로직과 서비스 로직을 분리한다.** 컴포넌트는 렌더에 집중하고, 데이터 조회·외부 API 호출·비즈니스 규칙은 hook(`useX`)이나 service(`features/*/services`·`api/*`)로 내린다. 화면 파일에서 API 클라이언트를 직접 호출하지 않는다.

## 부작용과 의존성

순수한 판단 로직과 외부 세계에 영향을 주는 코드를 분리한다. 테스트가 쉬워지고
실패 지점이 명확해지는 방향을 우선한다.

- database write, file write, API call, message sending은 전용 함수나 adapter로 격리한다.
- business rule은 가능한 한 입력값만으로 결과를 계산하게 둔다.
- side effect 함수는 호출 경계, 실패 처리, 재시도 정책이 드러나게 이름과 타입을 정한다.
- lower-level layer가 higher-level layer에 의존하지 않게 한다.
- 계층 경계는 `CLAUDE.md`(5·6절)와 `backend/README.md`("코드 작성 규칙")를 따른다.
- public API, database field, externally used function은 명시 승인 없이 이름이나 의미를 바꾸지 않는다.
- public contract에는 import path, method signature, wire field, enum value, error shape, lifecycle guarantee가 포함될 수 있다.

## 변경 단위와 호환성

변경은 작고 검토 가능해야 한다. 독자가 diff만 보고 의도와 위험을 분리해
판단할 수 있어야 한다.

- refactoring과 behavior change를 같은 작업에 섞지 않는다.
- formatting-only change와 logic change를 같은 diff에 섞지 않는다.
- public contract 변경이 필요하면 먼저 compatibility 또는 migration plan을 제시한다.
- public API, database field, externally used function rename은 명시 승인 후 진행한다.
- style 또는 type-only 변경 중 contract 변경이 필요해지면 별도 작업으로 분리한다.
- 임시 우회, 예외, 비자명한 결정은 이유와 제거 조건을 가까운 문서나 코드에 남긴다.

## 이름 짓기

- 길더라도 의미가 드러나는 이름을 쓴다. 축약은 표준이거나 도메인에서 통용될 때만 쓴다.
- 부정형 변수(`isNotReady`)는 피하고 긍정형(`isReady`)으로 만든 뒤 부정 연산자를 쓴다.
- 함수 이름은 동사로 시작한다. 무엇을 하는지/무엇을 반환하는지가 이름만으로 보이게 한다.

## 주석

- **기본은 무주석 — 주석은 메서드 명이 대신한다.** 설명이 필요해지는 코드 블록은 주석을 다는 대신 의도가 드러나는 이름의 메서드·변수로 추출한다. 주석은 특별한 경우(코드로 표현할 수 없는 외부 규격·경계 계약, 의도적 규칙 이탈의 사유, nullable `?` 선언의 사유)에만 1줄로 남긴다.

- 코드를 그대로 옮겨 적는 주석은 쓰지 않는다. ("// 카운터 증가" 금지)
- 의도, 트레이드오프, 코드만으로 드러나지 않는 제약을 설명할 때만 주석을 단다.
- public API 문서는 실제 signature, 반환 계약, nullable 값, 재사용 조건을 정확히 유지한다.
- private workflow라도 allocation, cleanup, rollback 같은 lifecycle 보장을 소유하면 그 보장을 남긴다.
- 임시 workaround, 예외, 비자명한 결정은 이유와 제거 조건을 설명한다.
- AI가 제거하면 안 되는 제약은 관련 코드 가까이에 둔다.
- "이번 변경에서 무엇을 바꿨다" 같은 변경 이력성 주석은 코드에 남기지 않는다. 그 정보는 커밋 메시지에 둔다.
- 주석은 팀 공용어(한국어)로 쓴다. 코드는 영어라도, "왜"의 설명은 읽는 사람의 언어로 남긴다.
- 주석은 짧게 — 핵심(왜)만 한두 줄로. 장황한 문단이나 코드와 겹치는 설명은 줄인다.

## 에러 처리

- 광범위한 `catch (Exception)` / `catch (e)` 으로 모든 것을 묻지 않는다. 잡은 만큼 구분해 다룬다.
- 외부 호출의 실패는 호출자가 의미 있게 처리할 수 있는 형태로 변환한다(도메인 예외, Result 타입 등).
- 사용자에게 보여줄 메시지와 로그용 메시지는 분리한다. 민감 정보는 사용자 메시지에 넣지 않는다.

## 행동 규칙 (Behavior Rules)

- **Brief & Professional**: 불필요한 서술은 생략하고, 필요할 때만 짧고 간결하게 설명한다.
- **Think First**: 복잡한 코드를 생성하기 전, 기존 로직에 미칠 영향을 먼저 분석한다.
- **No Hallucinations**: 모르는 라이브러리나 함수에 대해 아는 척하지 않는다. 공식 문서를 확인하거나 모른다고 정직하게 답한다.
- **Verify, Don't Trust**: 라이브러리 동작, 데이터 형태, 외부 응답은 추정하지 말고 작은 스크립트나 테스트로 직접 확인한 뒤 코드에 반영한다.
- **Incremental**: 요청이 방대할 경우 단계별로 나누거나 파일 단위로 쪼개서 진행한다.
