---
paths:
  - "**/*.kt"
name: kotlin-style
description: Kotlin 의 조건·분기·반복 문법 규칙. sealed 타입 상태 표현, else 없는 when, null 좁히기, `?.` 사슬 풀어쓰기, 변수 선언에 조건문 금지, 람다 분기(?.let·takeIf) 금지, 화살표(->) 최소화, forEach 와 for 의 구분, 빈 컬렉션 접근, 컬렉션 조인, 함수 본문 모양(블록 본문·식 본문), 코루틴 취소 예외를 다룬다. when 분기·sealed·null 처리·코루틴 예외를 작성하거나 리뷰할 때 kotlin-common 과 항상 함께 사용한다. "코틀린 스타일", "when 분기", "sealed", "null 처리" 요청에도 사용할 것.
---

# Kotlin 문법: 조건/분기/반복

**원칙 - 코드에 의도와 로직이 그대로 읽혀야 하고, 처음 보는 사람도 설명 없이 이해할 수 있어야 한다.**

아래 규칙은 전부 이 원칙의 적용이다: 분기를 람다와 `->` 뒤에 숨기지 않고, 케이스 누락을 컴파일러가 잡게 하고, 불가능한 상태를 타입에서 지운다.

규칙에 없는 상황은 이 질문으로 판단한다 - "처음 보는 사람이 이 조건과 흐름을 설명 없이 따라갈 수 있는가?"

**다루는 것** - 분기/반복/상태 표현에서 Kotlin 문법 때문에 달라지는 규칙.

**다루지 않는 것** - 자료형/불변성/람다 체이닝 일반 규칙은 `kotlin-common` 에 있다.  
실패 표현(예외 설계)은 `kotlin-error` 에 있다.  
서버-클라이언트 계약은 API 계약 문서와 `kotlin-dto`, `kotlin-controller` 에 있다.

바쁘면 아래 표만 보면 된다.  
근거와 예시는 본문에 있다.

## 핵심 요약

| 상황                 | 규칙                                                                                                               |
|----------------------|--------------------------------------------------------------------------------------------------------------------|
| 도메인 상태 표현     | `sealed interface` - enum + nullable 조합으로 불가능한 상태를 만들지 않는다                                        |
| 상태 분기            | `else` 없는 `when`, 식(expression)으로 사용                                                                        |
| null 처리            | `?:` 조기 반환으로 좁히기 (`!!` 금지는 `kotlin-common`)                                                            |
| 조건 실행            | `?.let`, `takeIf` 같은 람다 분기 금지 - 여러 줄 `if () { }` 블록으로 (한 줄 `if … else …` 금지)                    |
| `->` 기호            | 람다 파라미터 이름/콜백 타입 최소화 - `when` 가지는 예외                                                           |
| 실패 표현            | `kotlin-error` 를 따른다 - 도메인 실패를 `Result`, `runCatching` 으로 바꾸지 않는다                                |
| 코루틴에서 예외 잡기 | `CancellationException` 은 반드시 다시 던지기                                                                      |
| 컬렉션 접근          | `first()` 대신 `firstOrNull()`                                                                                     |
| 함수 본문            | 블록 본문(`{ return … }`)이 기본, 식 본문은 `=` 바로 뒤에서 줄을 바꿀 때만 (한 줄 `fun x(): T = …` 은 쓰지 않는다) |

## 1. 상태를 먼저 올바르게 표현한다

분기가 복잡해지는 원인의 절반은 조건문이 아니라 데이터 모양이다.

**도메인 상태는 sealed 타입으로 표현한다.**  
enum 과 nullable 필드의 조합은 불가능한 상태를 표현 가능하게 만들고, 그 상태를 막느라 쓰는 곳마다 방어 분기가 생긴다.

```kotlin
// ❌ "PAID 인데 paidAt == null" 이 표현 가능 → 쓰는 곳마다 null 확인
data class OrderResult(
    val status: OrderStatus,
    val paidAt: Instant?,
)

// ✅ 불가능한 상태가 타입에서 사라짐
sealed interface OrderResult {
    data class Pending(
        val id: Long,
    ) : OrderResult
    data class Paid(
        val id: Long,
        val paidAt: Instant,
    ) : OrderResult
}
```

sealed 타입의 자리는 도메인 모델과 같다 - `core/core-<도메인>/.../domain/model/`.  
상태에 딸린 값이 없어 단순 열거로 충분하면 기존 enum 규칙(`kotlin-module-layout` 의 `core-enum` 배치)을 그대로 쓴다.  
엔티티의 상태 컬럼은 enum + `@Enumerated(STRING)` 그대로다(`kotlin-entity`) - sealed 변환은 도메인 서비스가 한다.

**`Pair`, `Triple` 은 함수 경계를 넘기지 않는다.**  
`result.first` 가 무엇인지는 작성자만 안다.  
지역 임시값을 넘어서면 `data class` 로 이름을 붙인다 ("raw map/tuple 대신 명시적 모델" - **kotlin-common** "자료형"의 Kotlin 적용).

## 2. 분기

**sealed 타입 분기에는 `else` 를 쓰지 않는다.**  
`else` 가 없어야 새 하위 타입이 생겼을 때 처리 누락을 컴파일러가 잡는다.

```kotlin
// ❌ Refunded 가 추가돼도 컴파일 통과 — 조용히 else 로 흘러감
when (order) {
    is Pending -> show(order)
    is Paid -> show(order)
    else -> {}
}

// ✅ Refunded 추가 시 이 지점에서 컴파일 에러
when (order) {
    is Pending -> show(order)
    is Paid -> show(order)
}
```

**`when` 은 값을 반환하는 식으로 쓴다.**  
모든 가지가 값을 내야 하므로 빠진 가지가 저절로 드러난다.

**특수 사례는 함수 맨 위에서 끝낸다.**  
이 아래는 정상 흐름만 남는다 (guard clause).

```kotlin
val user: User? = userFinder.findById(id)
if (user == null) {
    return null
}
require(user.isActive) { "inactive user: $id" }
// 여기부터는 정상 흐름
```

**`?.` 를 두 번 이상 잇지 않는다 - 단계마다 `if` 로 푼다.**  
끝에 `.orEmpty()`, `?: 기본값`이 붙어 있어도 같다.  
한 줄로 보이지만 그 안에 null 검사가 단계 수만큼 숨어 있고, 어느 단계에서 비었는지 읽는 사람이 알 수 없다.

```kotlin
// ❌ 네 단계의 null 검사가 한 줄에 눌려 있다
val items = response?.searchResult?.page?.items.orEmpty()

// ✅ 단계마다 이름과 타입이 남고, 비는 자리가 보인다
if (response == null) {
    return emptyList()
}
val searchResult: SearchResult? = response.searchResult
if (searchResult == null) {
    return emptyList()
}
val page: SearchPage? = searchResult.page
if (page == null) {
    return emptyList()
}
val items: List<SearchItem> = page.items
```

`?.` 한 번과 그 자리의 기본값(`name?.trim().orEmpty()`, `x ?: default`)은 그대로 쓴다 - 단계가 하나라 숨는 것이 없다.

**변수 선언에 조건문을 넣지 않는다.**  
`val x = if (…) { … } else { … }` 처럼 선언 오른쪽에 분기 블록을 두면, 변수 하나를 읽으려고 블록 전체를 따라가야 하고 선언 줄이 길어진다.

**기본값으로 선언하고, 조건에 따른 변화는 그 아래 `if` 문으로 쓴다.**

```kotlin
// ❌ 선언 안에 분기 — 값이 무엇인지 블록을 다 읽어야 안다
val todos: List<Todo> =
    if (query.openOnly) {
        openTodos
    } else {
        openTodos + todoFinder.listDone(query.memberId)
    }

// ✅ 기본값으로 선언하고, 조건은 아래에서 더한다
val todos: ArrayList<Todo> = ArrayList(openTodos)
if (!query.openOnly) {
    todos.addAll(todoFinder.listDone(query.memberId))
}
```

선언이 평범한 값 하나로 끝나고, 분기가 자라도 선언 줄은 그대로다.  
같은 분기가 여러 곳에서 반복될 때만 함수로 내린다 - 한 번 쓰이는 분기를 이 규칙 때문에 함수로 빼지는 않는다(kotlin-common "지나가기만 하는 함수는 호출부로 합친다").

예외는 enum/sealed 의 소진 검사뿐이다 - `val label: String = when (type) { … }` 는 컴파일러에게 누락을 잡히려고 쓰는 관용구다(위 1/2절).  
`x ?: default` 같은 값 선택 한 줄은 분기문이 아니므로 그대로 쓴다.

**분기에 람다를 쓰지 않는다 - `if () {}` 로 쓴다.**  
`?.let { }`, `takeIf { }`, `?.let { } ?: run { }` 은 `if` 를 람다로 흉내 낸 것이다.  
조건이 어디 있는지 숨기고, 동작마저 다르다.

```kotlin
// ❌ if/else 흉내 — let 블록이 null 을 반환하면 run 까지 "함께" 실행됨
user?.let { greet(it) } ?: run { showLogin() }

// ✅ 조건이 보이고, 동작이 정확함 — 한 줄로 접지 않고 여러 줄 블록으로
if (user != null) {
    greet(user)
} else {
    showLogin()
}
```

값 선택 한 줄(`x ?: default`)은 람다가 아니므로 그대로 쓴다.  
**`?:` 뒤에서 흐름을 바꾸지 않는다** - `?: throw`, `?: return`, `?: continue`, `?: break`, `?: error(...)` 를 쓰지 않는다.  
줄 끝에 예외나 이탈이 숨어 흐름이 한눈에 안 보인다.  
nullable 로 받고 `if` 블록으로 풀어 쓴다.

```kotlin
// X
val file: CsvFile = fileStore.find(origin, name) ?: throw CsvFileNotFoundException(name)

// O - 없을 때 무슨 일이 일어나는지가 한 블록으로 보인다
val file: CsvFile? = fileStore.find(origin, name)
if (file == null) {
    throw CsvFileNotFoundException(name)
}
```

람다 금지는 제어 흐름에만 적용된다 - 컬렉션 변환 람다는 3번 규칙을 따른다.

**`->` 기호도 최소화한다.**  
`->` 가 나오는 자리는 셋이고, 각각 다르게 다룬다.

- 파라미터 하나짜리 람다에 이름을 붙이지 않는다.  
  `{ user -> save(user) }` 대신 `it` 이나 메서드 참조 `::save`.

- 콜백 파라미터(함수 타입 `(T) -> R`)는 꼭 필요할 때만 만든다.  
  결과를 값으로 반환받아 호출부에서 `if () {}` 로 분기하면 흐름이 코드에 보인다.

```kotlin
// ❌ 제어 흐름이 콜백 람다 안으로 숨음
fetchUser(id, onSuccess = { show(it) }, onError = { showRetry() })

// ✅ 흐름이 호출부에 보임
val user: User? = userFinder.findById(id)
if (user != null) {
    show(user)
} else {
    showRetry()
}
```

- `when` 가지의 `->` 는 람다가 아니라 문법이다.  
  케이스 누락을 컴파일러가 잡으려면 `when` 이 필요하므로, `when` 의 `->` 는 최소화 대상이 아니다.

**스마트 캐스트가 안 되면(`var`, 다른 모듈의 프로퍼티) 지역 `val` 에 담고 판단한다.**  
`?.` 를 줄줄이 다는 것보다 한 번 담는 쪽이 읽기 쉽다.

## 3. 반복

**판단/누적이 들어가는 반복은 `kotlin-common` 대로 `for` 로 풀어서 쓴다.**  
`map`, `associateBy` 는 최소한으로 쓴다(kotlin-common "조건문/반복문").

**`forEach` 는 부수효과 전용이다.**  
값을 만들려면 `for` 로 모은다.

**조기 종료가 필요하면 `for` 를 쓴다.**  
`forEach` 안의 `return` 은 함정이다.

```kotlin
// ❌ 바깥 함수 전체가 종료됨
items.forEach { if (it.isBad) return }

// ✅ 의도가 그대로 보임
for (item in items) {
    if (item.isBad) {
        break
    }
}
```

**빈 컬렉션에서 던지는 접근을 기본값으로 쓰지 않는다.**  
`first()`, `last()`, 인덱스 접근 대신 `firstOrNull()`, `getOrNull()`.  
없음을 어떻게 다룰지는 그 자리에서 명시한다(`if (x == null) { throw ... }` 블록, `?: 기본값`).

**중첩 루프로 두 컬렉션을 맞추고 있다면 조인이다.**  
인덱스(Map)를 먼저 만들고, 짝이 없는 경우를 `for` 안에서 보이게 다룬다.

```kotlin
// ❌ O(n×m), 짝이 없으면 first() 에서 던짐
val rows: List<Row> = orders.map { order -> Row(order, users.first { it.id == order.userId }) }

// ✅ 인덱스는 변환 한 단계로, 판단은 for 안에 보이게
val userById: Map<Long, User> = users.associateBy { it.id }
val rows: MutableList<Row> = mutableListOf()
for (order in orders) {
    // 짝 없는 주문은 결과에서 제외한다
    val user: User? = userById[order.userId]
    if (user == null) {
        continue
    }
    rows.add(Row(order, user))
}
```

## 4. 함수 본문: 블록 본문이 기본, 한 줄 식 본문은 쓰지 않는다

**함수 본문은 블록(`{ return … }`)으로 쓰는 것이 기본이다.  
`fun x(): T = …` 를 한 줄에 쓰는 식 본문은 쓰지 않는다.**

한 줄짜리 위임이라도 같다.  
한 줄 식 본문은 로직이 자라는 순간 `=` 뒤에 체인이 붙기 시작하고, 블록으로 되돌리는 diff 가 로직 변경과 섞인다.  
처음부터 블록이면 줄 추가가 곧 diff 전부다.

```kotlin
// ❌ 한 줄 식 본문 — 자라면 = 뒤에 체인이 붙는다
fun todoStats(): TodoStatsResponse = todoStatsService.summarize()

// ✅ 블록 본문 — 반환 타입·return 이 명시되고, 다음 줄을 붙일 자리가 이미 있다
fun todoStats(): TodoStatsResponse {
    return todoStatsService.summarize()
}
```

**식 본문을 허용하는 경우는 하나 - `=` 바로 뒤에서 줄을 바꾸고, 본문이 식 하나뿐일 때다.**  
`when` 소진 검사나 여러 줄 생성자 호출/빌더처럼 식 자체가 여러 줄로 펴지는 경우에 쓴다.  
반환 타입은 그때도 적는다.

```kotlin
// ✅ = 뒤에서 줄을 바꾼 식 본문 — when 소진 검사
fun label(): String =
    when (this) {
        is Pending -> "대기"
        is Paid -> "결제됨"
    }

// ✅ = 뒤에서 줄을 바꾼 식 본문 — 식 하나가 여러 줄로 펴짐 (core-common 의 ApiControllerAdvice 에 있는 toProblemDetail 과 같은 모양)
private fun ApiException.toProblemDetail(): ProblemDetail =
    ProblemDetail.forStatusAndDetail(kind.toHttpStatus(), detail).apply {
        setProperty("code", code)
    }
```

프로퍼티 getter(`val size: Int get() = items.size`)는 함수 본문이 아니므로 이 규칙의 대상이 아니다.

## 5. 예외: 잡는 쪽 규칙

**실패 표현은 `kotlin-error` 가 기준이다.**  
도메인 실패는 실패 종류/code 를 가진 `ApiException` 하위 예외로 던진다.  
상태코드로 옮기는 것은 컨트롤러 계층이다.  
예상 가능한 실패를 `Result`, `runCatching` 반환으로 바꾸지 않는다 - 실패 표현이 두 갈래가 되어 호출부마다 다루는 법이 달라진다.

**코루틴 안에서 광범위하게 잡았다면 취소를 되살린다.**  
이 백엔드의 기본은 Spring MVC 라 코루틴이 필수는 아니지만, 코루틴을 쓰는 코드에는 예외 없이 적용한다.  
`runCatching` 과 `catch (e: Exception)` 은 `CancellationException` 까지 삼켜, 취소가 안 먹는 코드가 된다.

```kotlin
// ❌ 취소까지 삼킴
val result = runCatching { fetch() }

// ✅ 취소는 통과, 처리할 수 있는 타입만 잡는다 (kotlin-common 의 catch 규칙)
try {
    fetch()
} catch (e: CancellationException) {
    throw e
} catch (e: IOException) {
    // 외부 일시 실패 — 재시도 대상으로 번역한다
    throw ExternalCallFailedException(cause = e)
}
```

## 적발 신호

| 신호                                                                       | 문제                                                              | 심각도     |
|----------------------------------------------------------------------------|-------------------------------------------------------------------|------------|
| sealed 타입 분기의 `else`                                                  | 새 하위 타입 누락이 조용히 통과                                   | Critical   |
| `forEach` 안의 `return` 으로 조기 종료 의도                                | 바깥 함수가 통째로 종료 - 동작 버그                               | Critical   |
| 코루틴에서 `CancellationException` 을 삼키는 포괄 catch, `runCatching`     | 취소 불능                                                         | Critical   |
| `Pair`, `Triple` 이 함수 경계를 넘음                                       | raw tuple - 이름 없는 값이 경계를 넘는다 (kotlin-common "자료형") | Critical   |
| enum + nullable 조합으로 불가능한 상태가 표현 가능                         | 쓰는 곳마다 방어 분기                                             | Important  |
| 변수 선언 오른쪽의 `if`, `when` 블록 (소진 검사 제외)                      | 선언 한 줄을 읽으려고 블록을 따라가야 함                          | Important  |
| `?.` 를 두 번 이상 이은 사슬 (`a?.b?.c.orEmpty()`)                         | null 검사 단계가 한 줄에 숨음                                     | Important  |
| `?.let { } ?: run { }` 등 람다로 만든 제어 흐름                            | 조건 은폐 + let 이 null 반환 시 run 도 실행                       | Important  |
| 도메인 실패를 `Result`, `runCatching` 으로 반환                            | `kotlin-error` 의 예외 규칙과 이원화                              | Important  |
| 빈 컬렉션에 `first()`, 인덱스 접근                                         | 런타임 예외                                                       | Important  |
| 콜백 파라미터로 제어 흐름 전달                                             | 흐름이 람다 안에 숨음                                             | Important  |
| 문(statement)으로 쓴 `when` + 빠진 가지                                    | 누락이 컴파일러에 안 잡힘                                         | Important  |
| 한 줄 식 본문 함수 (`fun x(): T = …` 를 한 줄에)                           | 로직이 자라면 체인화, 블록 전환 diff 가 로직과 섞임               | Code Smell |
| `?:` 뒤의 `throw`, `return`, `continue`, `break`, `error(...)`             | 예외/이탈이 줄 끝에 숨음 - nullable 로 받고 `if` 블록으로 푼다    | Important  |
| 한 줄로 접은 `if (…) a else b`, `if (…) return` (값 선택 `?: 기본값` 제외) | 분기가 한 줄에 숨음                                               | Important  |

## 체크리스트

- [ ] sealed 분기에 `else` 가 없는가

- [ ] 불가능한 상태가 타입으로 막혀 있는가 (enum + nullable 조합이 없는가)

- [ ] 변수 선언 오른쪽에 `if`, `when` 블록이 없는가 (기본값으로 선언하고 아래 `if` 문으로 풀었는가 - 소진 검사 `when` 제외)

- [ ] 조건 분기가 한 줄로 접히지 않고 여러 줄 블록인가

- [ ] 함수 본문이 블록이거나, 식 본문이면 `=` 뒤에서 줄을 바꿨는가

- [ ] `?.` 사슬이 두 단계 이상 이어진 곳이 없는가 (단계마다 `if` 로 풀렸는가)

- [ ] 제어 흐름이 람다(`?.let`, `takeIf`, 콜백) 없이 `if`/`when` 으로 보이는가

- [ ] `forEach` 조기 종료가 `for` 로 되어 있는가

- [ ] 코루틴의 포괄 catch 가 취소를 다시 던지는가

- [ ] 실패 표현이 `kotlin-error`(`ApiException` 하위 예외)를 따르는가
