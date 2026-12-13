---
paths:
  - "core/**/api/controller/**"
name: kotlin-controller
description: 컨트롤러 작성과 리뷰 규칙. core-<도메인> 의 api/controller 패키지, @RestController, 요청 DTO → 유스케이스 입력(Command) 변환, 인증 정보 추출, 애플리케이션 서비스 위임, 도메인 모델 → 응답 DTO 변환, HTTP 번역(동사·상태코드), REST 경로 규약을 다룰 때 사용한다. "엔드포인트 추가", "API 만들어줘" 요청에도 사용할 것.
---

# Controller

**자리:** `core/core-<도메인>/…/core/<도메인>/api/controller/XxxController.kt`

## 하는 일은 넷뿐

1. 요청 DTO -> 유스케이스 입력(`Command`) 변환 (변환 메서드는 DTO 가 가진다)

2. 인증 정보 추출 (`@AuthenticationPrincipal` 등)

3. 애플리케이션 서비스 위임

4. 돌려받은 도메인 모델 -> 응답 DTO 변환 (`XxxResponse.from(result)` - 변환 함수는 DTO 가 가진다).  
   `{result, data, error}` 같은 응답 래퍼를 쓰지 않는다.  
   실패는 `ApiControllerAdvice` 가 `ApiException` 을 `ProblemDetail` 로 번역한다(**kotlin-error**).  
   래퍼를 새로 씌우면 웹/모바일 클라이언트가 읽는 와이어 계약(API 계약 문서)이 깨진다.

그 밖의 일은 전부 애플리케이션 서비스에 맡긴다.  
컨트롤러에 `if` 로 된 업무 규칙이 보이면 위반이다.

**HTTP 번역은 컨트롤러 계층의 일이다.**  
성공 상태코드는 컨트롤러의 `@ResponseStatus` 가, 실패 상태코드는 같은 계층의 `ApiControllerAdvice` 가 예외의 실패 종류를 옮겨 붙인다(**kotlin-error**).  
애플리케이션 서비스/도메인 서비스/예외는 `HttpStatus`, `ResponseEntity`, `ProblemDetail` 을 모른다.

**응답 DTO 는 컨트롤러가 만든다.**  
애플리케이션 서비스는 도메인 모델을 돌려주고 `api/` 를 모른다(**kotlin-application-service**).  
컨트롤러는 `XxxResponse.from(result)` 한 번만 부른다 - 필드를 손으로 옮기거나 `map`, `for` 를 쓰지 않는다(**kotlin-dto**).  
웹 타입(`Pageable` 등)도 여기서 값으로 풀어 넘긴다.

```kotlin
@RestController
class TodoController(
    private val todoService: TodoService,
) {
    @GetMapping("/api/todos")
    fun list(
        @AuthenticationPrincipal member: MemberPrincipal,
        pageable: Pageable,
    ): List<TodoResponse> {
        val results: List<TodoResult> = todoService.list(member.id, pageable.pageNumber, pageable.pageSize)
        return TodoResponse.from(results)
    }

    // 생성은 201 — 상태코드 계약 (아래 "URL 은 REST 를 지킨다")
    @PostMapping("/api/todos")
    @ResponseStatus(HttpStatus.CREATED)
    fun create(
        @AuthenticationPrincipal member: MemberPrincipal,
        @Valid @RequestBody request: TodoCreateRequest,
    ): TodoResponse {
        val result: TodoResult = todoService.create(member.id, request.toCommand())
        return TodoResponse.from(result)
    }
}
```

```kotlin
// ❌ 차단 사유 셋이 한 메서드에 — 업무 규칙 분기, 리포지토리 직접 호출, try/catch
@PostMapping("/api/todos")
fun create(@RequestBody request: TodoCreateRequest): TodoEntity {   // 엔티티 반환도 위반
    if (request.title.isNullOrBlank()) {                            // 검증은 @Valid 의 일
        throw IllegalArgumentException("제목 필수")
    }
    return try {
        todoRepository.save(TodoEntity(request.title))              // 애플리케이션 서비스를 건너뜀
    } catch (e: Exception) {
        throw RuntimeException(e)                                   // 번역은 Advice 의 일
    }
}
```

## 규칙

- 생성자 주입만 쓴다.  
  `@Autowired` 필드 주입 금지.

- 경로 규약은 아래 "URL 은 REST 를 지킨다"를 따른다.  
  **`/api/v1` 같은 버전 접두는 요구하지 않는다** - 기존 경로가 버전 없이 쓰이고 있으면 클라이언트가 이미 그 주소를 부른다.  
  관리자 API 는 `/api/admin/**` 아래에 둔다(경로 규약이지 모듈이 아니다).

- HTTP 동사 의미론을 지킨다: 조회 GET, 생성 POST, 전체 교체 PUT, 부분 변경 PATCH, 삭제 DELETE.  
  조회를 POST 로 하지 않고, 상태를 바꾸는 GET 을 만들지 않는다.  
  (이 규칙 전에 만든 `POST` 조회가 있더라도 새로 같은 꼴을 만들지 않는다.)

- **경로는 메서드의 매핑에 전체를 적는다.**  
  클래스에 `@RequestMapping` 을 두지 않는다 - 경로가 클래스와 메서드 두 곳에 나뉘면 한 엔드포인트의 주소를 알려고 두 줄을 이어 읽어야 하고, 경로 문자열로 검색해도 나오지 않는다.

- 요청 본문은 `@Valid` 를 붙여 검증한다.  
  쿼리 파라미터는 `toValidatedQuery` 같은 스키마 계층 함수로 검증한다.

- **컨트롤러에서 예외를 던지지 않는다**(`if (...) { throw ... }`).  
  경로 변수/쿼리 파라미터를 enum 으로 바꾸는 일은 스프링 `Converter` 가 한다.  
  파라미터를 그 타입으로 선언하면 된다(`@PathVariable status: TodoStatus`).  
  변환기는 `core-common` 의 `StringToTodoStatusConverter` 다.  
  변환기가 던진 `ApiException` 은 `ApiControllerAdvice` 가 그대로 응답으로 바꾼다.

- 예외를 `try/catch` 로 잡지 않는다.  
  `ApiControllerAdvice`(`core-common`)가 한 곳에서 `ProblemDetail` 로 번역한다.

- 엔티티/저장 모델을 반환하거나 파라미터로 받지 않는다.

- 컨트롤러에서 리포지토리/Store/도메인 서비스를 직접 부르지 않는다.  
  애플리케이션 서비스만 부른다.

- 응답은 항상 응답 DTO 로 내보낸다(`Map`, 도메인 모델을 그대로 내보내지 않는다).

- 컨트롤러 테스트(`@WebMvcTest`)는 부팅 모듈 `core-app` 의 `src/test` 에 둔다(**kotlin-test**).

## URL 은 REST 를 지킨다

**경로는 자원을 가리키고, 행위는 HTTP 동사가 말한다.**  
경로에 동사가 들어갔다면 그 동사는 이미 메서드 자리에 있어야 할 말이다.

| 규칙                          | X                                    | O                              |
|-------------------------------|--------------------------------------|--------------------------------|
| 자원은 복수형 명사            | `/api/user` `/api/getUser`           | `/api/users`                   |
| 행위는 경로가 아니라 메서드로 | `POST /api/users/create`             | `POST /api/users`              |
| 삭제도 메서드로               | `POST /api/users/1/delete`           | `DELETE /api/users/1`          |
| 단건은 식별자로               | `GET /api/users/findById?id=1`       | `GET /api/users/1`             |
| 걸러 보기는 질의 문자열로     | `GET /api/users/active`              | `GET /api/users?status=active` |
| 소속은 중첩으로               | `GET /api/orderItems?orderId=1`      | `GET /api/orders/1/items`      |
| 낱말 구분은 하이픈            | `/api/orderItems` `/api/order_items` | `/api/order-items`             |

**중첩은 한 겹까지.**  
`/orders/1/items/2/options` 처럼 깊어지면 아래 자원을 최상위로 올린다 - `/order-items/2/options`.  
식별자가 이미 유일하면 부모를 경로에 다시 쓸 이유가 없다.

**상태코드도 계약이다.**  
생성은 201, 본문 없는 삭제는 204, 나머지 성공은 200. 실패를 200 으로 내리지 않는다.

**동사를 도저히 뺄 수 없는 요청**(검색/일괄 처리처럼 자원 하나로 안 떨어지는 것)은 그 행위를 **자원으로 이름 붙인다** - `POST /api/searches` 처럼.  
그래도 안 되면 예외임을 컨트롤러에 한 줄로 남긴다.

**이미 어긋난 기존 경로는 그대로 둔다.**  
`/api/users/create`, `/api/users/search` 같은 경로를 웹/모바일이 이미 부르고 있다면, 클라이언트와 한 번에, **사람 승인 후에만** 바꾼다.  
새 엔드포인트만 처음부터 이 규칙대로 만든다.

## 적발 신호

| 신호                                                        | 문제                                                                      | 심각도    |
|-------------------------------------------------------------|---------------------------------------------------------------------------|-----------|
| 엔티티/저장 모델을 반환하거나 파라미터로 받음               | 저장소 격리 붕괴                                                          | Critical  |
| 리포지토리/Store/도메인 서비스 직접 호출                    | 레이어 건너뛰기                                                           | Critical  |
| 컨트롤러 안 업무 규칙 분기                                  | 책임 침범                                                                 | Critical  |
| 컨트롤러의 `try/catch`                                      | 예외 처리 중복/누락                                                       | Critical  |
| 컨트롤러의 `throw`                                          | 변환/검증이 컨트롤러로 샌다 - Converter/요청 DTO/애플리케이션 서비스의 일 | Critical  |
| `@RequestBody` 에 `@Valid` 누락                             | 검증 우회                                                                 | Critical  |
| 응답을 새 래퍼(`ApiResponse` 등)로 감쌈                     | 와이어 계약 파손                                                          | Critical  |
| 승인 없이 기존 경로를 바꿈                                  | 웹/모바일 클라이언트 파손                                                 | Critical  |
| 새 엔드포인트의 상태를 바꾸는 GET / 조회용 POST             | HTTP 의미론 위반                                                          | Critical  |
| 새 엔드포인트 경로에 동사(`/create`, `/getUser`, `/delete`) | HTTP 동사와 중복 - REST 위반                                              | Critical  |
| 자원이 단수/camelCase (`/user`, `/orderItems`)              | 경로 규약 불일치                                                          | Important |
| 중첩 두 겹 이상                                             | 결합된 경로 - 상위 자원 변경에 끌려간다                                   | Important |
| 필드 주입                                                   | 테스트/불변성 저해                                                        | Important |
| 클래스 `@RequestMapping`                                    | 경로가 두 곳에 나뉜다                                                     | Important |
| 응답 DTO 없이 `Map`, 도메인 모델을 그대로 반환              | 응답 형식 불일치                                                          | Important |
| 응답 필드를 컨트롤러가 손으로 조립 (`from` 을 쓰지 않음)    | 응답 모양을 아는 곳이 둘이 된다                                           | Important |
| `Pageable` 같은 웹 타입을 애플리케이션 서비스에 그대로 넘김 | 웹 사정이 아래로 샌다                                                     | Important |

## 체크리스트

- [ ] 변환(요청 -> `Command`, 도메인 모델 -> 응답 DTO)/인증추출/위임 외의 로직이 없는가

- [ ] 엔티티/저장 모델이 시그니처에 없는가

- [ ] 응답 DTO 를 `XxxResponse.from(result)` 으로 만들어 내보내는가 (애플리케이션 서비스가 응답 DTO 를 돌려주지 않는가)

- [ ] 본문에 `@Valid` 가 있는가

- [ ] 클래스 `@RequestMapping` 없이 메서드 매핑에 전체 경로를 적었는가

- [ ] 새 경로가 복수형 명사이고 동사가 없는가 (하이픈 표기, 중첩 한 겹).  
  기존 경로는 건드리지 않았는가

- [ ] 애플리케이션 서비스만 참조하는가
