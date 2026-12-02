---
paths:
  - "**/*.kt"
name: kotlin-object-design
description: >-
  책임 주도 설계와 GRASP 패턴. "이 판단, 계산을 어디에 둘 것인가"를 정할 때 사용한다. 새 도메인 설계, 도메인 모델링, 책임 할당,
  Service 가 비대해질 때, 종류별 when/if 분기가 늘어날 때, 값을 꺼내 바깥에서 계산하는 코드를 보거나 쓸 때 반드시 사용할 것.
  "설계", "책임", "어디에 둬야", "도메인 모델", "GRASP", "응집도", "결합도", "다형성", "리팩터링 방향" 같은 요청에도 사용한다.
  사람들이 실제로 쓰는 말도 같은 신호다: "서비스가 너무 길다", "이거 어떻게 쪼개지", "클래스가 비대하다", "분기가 자꾸 는다",
  "이건 그 클래스에서 처리하는 게 맞지 않나".
  설정값, 옵션, 라이브러리 사용법을 더하는 작업처럼 판단을 누구에게 맡길지와 무관한 일에는 사용하지 않는다.
  계층별 작성 규칙은 해당 계층 스킬이, 이 문서는 그 계층 안에서 무엇을 누구에게 맡길지를 다룬다.
---

# 객체 설계: 책임 주도 설계

> **출처** - 영화 예매 예제와 책임 주도 설계 흐름은 `조영호`, 『오브젝트: 코드로 이해하는 객체지향 설계』(위키북스, 2019) 를
> 바탕으로 Kotlin 으로 다시 썼다.<br>
> GRASP 는 Craig Larman, *Applying UML and Patterns* (3rd ed., Prentice Hall, 2004),
> 책임 주도 설계와 CRC 는 Rebecca Wirfs-Brock & Alan McKean,
> *Object Design: Roles, Responsibilities, and Collaborations* (Addison-Wesley, 2002) 에서 온 개념이다.

> 계층 규칙(어디에 파일을 두나)은 해당 계층 스킬에 있다(**kotlin-module-layout**).
> 이 문서는 **그 계층 안에서 로직을 누구에게 줄 것인가**를 다룬다.

## 한눈에

- **핵심 질문** - 이 판단/계산을 어느 객체가 해야 하는가
- **원칙** - 데이터를 가진 쪽이 그 데이터로 하는 일도 갖는다
- **순서** - 행동을 먼저 정하고, 그 행동을 할 객체를 고르고, 마지막에 데이터를 붙인다
- **판정 기준** - 응집도는 높게(관련된 것만 한곳에), 결합도는 낮게(서로 덜 알게)
- **언제 쓰나** - 새 도메인 설계, Service 비대화, 종류별 분기 증가, 값을 꺼내 바깥에서 하는 계산
- **우선순위** - 저장소 README 「코드 작성 규칙」과 **kotlin-common** 의 판단 순서가 항상 앞선다.
  구조는 미리 만들지 않고(`ponytail`), 필요해졌을 때 올바른 자리에 만든다.
- **전제** - 처음 보는 사람이 위에서 아래로 읽어 바로 이해하는 코드가 먼저다. 화려한 문법보다 평범하게 쓴 코드가 정답이다.

---

## 1. 나쁜 예: 데이터와 로직이 갈라진 코드

영화 예매. Service 가 값을 전부 꺼내 와서 혼자 판단하고 계산한다.

```kotlin
// core/core-reservation/.../domain/service/ReservationService.kt  <- 하지 말 것
@Service
class ReservationService(
    private val screeningFinder: ScreeningFinder,
    private val movieFinder: MovieFinder,
    private val reservationAppender: ReservationAppender,
) {
    @Transactional
    fun reserve(screeningId: Long, count: Int): ReservationResponse {
        val screening: Screening = screeningFinder.get(screeningId)
        val movie: Movie = movieFinder.get(screening.movieId)

        // 할인 여부를 서비스가 판단한다
        var isDiscounted: Boolean = false
        when (movie.conditionType) {
            DiscountConditionType.PERIOD -> {
                val startedAt: LocalTime = screening.startedAt.toLocalTime()
                if (startedAt >= movie.discountStartTime && startedAt <= movie.discountEndTime) {
                    isDiscounted = true
                }
            }
            DiscountConditionType.SEQUENCE -> {
                if (screening.sequence == movie.discountSequence) {
                    isDiscounted = true
                }
            }
        }

        // 요금도 서비스가 계산한다
        var fee: BigDecimal = movie.fee
        if (isDiscounted) {
            when (movie.discountType) {
                DiscountType.AMOUNT -> fee = fee - movie.discountAmount
                DiscountType.PERCENT -> fee = fee * (BigDecimal.ONE - movie.discountPercent)
            }
        }

        val totalFee: BigDecimal = fee * count.toBigDecimal()
        val reservation = Reservation(screeningId = screening.id, count = count, totalFee = totalFee)
        reservationAppender.append(reservation)
        return ReservationResponse.from(reservation)
    }
}
```

**무엇이 문제인가.** `Movie` 는 값을 담고만 있고 아무 판단도 하지 않는다 - 이름만 객체이고 실체는 데이터다. 그래서 이런 일이 일어난다.

| 바뀌는 것                                 | 고쳐야 하는 곳                                                  |
|-------------------------------------------|-----------------------------------------------------------------|
| 할인 조건 하나 추가                       | Service 의 `when` + Movie 필드 + 이 값을 쓰는 다른 Service 전부 |
| `discountPercent` 를 다른 자료형으로 변경 | 이 필드를 꺼내 쓰는 모든 호출부                                 |
| 요금 계산식 수정                          | 계산을 복사해 간 모든 곳 (어디에 있는지 찾아야 한다)            |

Movie 의 내부 구조가 밖으로 새어 나갔고, 그 구조를 아는 코드가 사방에 생겼다.
**데이터가 바뀌면 그 데이터를 아는 모든 코드가 함께 바뀐다.**

---

## 2. 고치는 법: 책임을 데이터가 있는 곳으로 옮긴다

값을 꺼내 오는 대신, **"해 달라고 요청"** 한다.

```kotlin
// core/core-reservation/.../domain/model/Movie.kt
class Movie(
    val id: Long,
    val title: String,
    private val fee: BigDecimal,
    private val discountPolicy: DiscountPolicy,
) {
    // 할인 여부와 계산 방식은 정책이 안다.
    fun calculateFee(screening: Screening): BigDecimal {
        return discountPolicy.apply(fee, screening)
    }
}
```

```kotlin
// core/core-reservation/.../domain/service/ReservationService.kt
@Service
class ReservationService(
    private val screeningFinder: ScreeningFinder,
    private val reservationAppender: ReservationAppender,
) {
    @Transactional
    fun reserve(screeningId: Long, count: Int): ReservationResponse {
        val screening: Screening = screeningFinder.get(screeningId)
        val reservation: Reservation = screening.reserve(count)
        reservationAppender.append(reservation)
        return ReservationResponse.from(reservation)
    }
}
```

Service 는 흐름만 조립하고, 판단과 계산은 그 정보를 가진 객체가 한다. 이제 할인 규칙이 바뀌어도 **정책 객체 하나만** 고치면 된다.

---

## 3. 바보 데이터 객체 vs 똑똑한 객체

클래스로 만들었다고 객체가 되는 것은 아니다. 둘을 가르는 것은 **자율성** - 스스로 판단하느냐, 남이 판단해 주느냐다.

|                    | 바보 데이터 객체                  | 똑똑한 객체                           |
|--------------------|-----------------------------------|---------------------------------------|
| 성격               | 수동적. 값을 꺼내 주기만 한다     | 능동적. 스스로 판단하고 상태를 지킨다 |
| 외부에 노출하는 것 | 내부 구조 (프로퍼티)              | 할 수 있는 일 (메서드)                |
| 판단하는 곳        | 바깥 (Service, 컨트롤러)          | 자기 안                               |
| 프로퍼티가 바뀌면  | 꺼내 쓰던 모든 코드가 함께 바뀐다 | 이 클래스만 바뀐다                    |

```kotlin
// 하지 말 것 - 이름은 Todo 지만 하는 일이 없다
class TodoEntity(
    val ownerId: Long,
    var title: String,
    var done: Boolean,
)

// 판단은 전부 바깥에서
if (todo.ownerId == memberId && !todo.done) {
    todo.done = true
}
```

```kotlin
// 이렇게 - 자기 규칙을 자기가 안다 (엔티티 문법은 kotlin-entity)
class TodoEntity(
    private val ownerId: Long,
    title: String,
    done: Boolean = false,
) {
    var title: String = title
        protected set

    var done: Boolean = done
        protected set

    fun isOwnedBy(memberId: Long): Boolean {
        return ownerId == memberId
    }

    fun toggle() {
        done = !done
    }
}
```

```kotlin
// 호출부(구현 레이어)는 '무엇을 할지'만 말한다
if (!todo.isOwnedBy(memberId)) {
    throw TodoForbiddenException(todoId)
}
todo.toggle()
```

차이는 코드 길이가 아니라 **규칙이 사는 곳**이다. 위쪽은 소유자 검사 규칙이 호출부마다 복사되고 한 곳을 빼먹으면 권한 구멍이 된다.
아래쪽은 규칙이 한 곳에 있다.

값 타입도 같다. `data class` 는 그릇이 아니라 자기 값으로 하는 판단을 갖는다(**kotlin-common** 「data class 도 메서드를 갖는다」).

```kotlin
// 하지 말 것 - 파일의 값 둘을 꺼내 바깥에서 비교한다
if (file.origin == origin && file.name == name) {
    return file
}

// 이렇게 - 같은 파일인지는 파일이 답한다
if (file.isSame(origin, name)) {
    return file
}
```

> 판별법: 그 클래스에서 프로퍼티를 지웠을 때 아무것도 남지 않으면 데이터다.
>
> 엔티티의 컬럼, DTO 의 필드, `data class` 의 `val` 자체는 구조상 공개가 정상이다.
> 숨기라는 뜻이 아니라, **판단/대입을 바깥에서 하지 말라**는 뜻이다.

---

## 4. 설계 순서: 행동 -> 객체 -> 데이터

데이터부터 정하면 "어디에 쓰일지 모르니 일단 다 열어 두자"가 되고, 그게 공개 프로퍼티 남발의 출발점이다. 순서를 뒤집는다.

1. **행동 정하기** - 이 기능에 필요한 동작은 무엇인가 (`예매를 만든다`, `요금을 계산한다`)
2. **객체 고르기** - 그 동작을 할 정보를 가장 잘 아는 객체는 누구인가
3. **데이터 붙이기** - 그 동작을 구현하는 데 실제로 필요한 프로퍼티만 추가

설계할 때는 표 하나로 정리하면 충분하다 (CRC: 객체, 책임, 협력자).

| 객체           | 책임                            | 협력자            |
|----------------|---------------------------------|-------------------|
| Screening      | 예매를 만든다, 상영 시각을 안다 | Movie             |
| Movie          | 이 상영의 요금을 계산한다       | DiscountPolicy    |
| DiscountPolicy | 할인을 적용한다                 | DiscountCondition |

**이름은 도메인에서 가져온다.** 코드에 `Screening`/`DiscountPolicy` 가 있으면, "할인 규칙을 고쳐 달라"는 요청을 받았을 때
어느 파일을 열지 바로 안다.

도메인과 코드의 모양이 닮을수록 고칠 곳을 찾기 쉽다.

---

## 5. 책임을 누구에게 줄지 고르는 기준 (GRASP)

### 정보 전문가: 가장 잘 아는 객체에게

그 일을 하는 데 필요한 정보를 가장 많이 가진 객체가 맡는다. 여기서 "안다"는 프로퍼티를 저장한다는 뜻이 아니라
**답할 수 있다**는 뜻이다.

직접 계산하든 협력자에게 물어보든 상관없다.

```kotlin
// 요금 계산은 정가와 할인 정책을 아는 Movie 가 맡는다
val fee: BigDecimal = movie.calculateFee(screening)      // 이렇게
val fee: BigDecimal = movie.fee - movie.discountAmount   // 하지 말 것 - 밖에서 값을 꺼내 계산
```

찾는 요령: 책임을 문장으로 쓰고 **목적어**를 본다. "**상영**을 예매한다" -> `Screening.reserve()`.

### 창조자: 만들 자격이 있는 객체에게

새 객체를 누가 만들지 정한다. 아래 중 하나라도 해당하면 그 객체가 만든다.

- 만들어지는 객체를 프로퍼티로 갖거나 목록으로 관리한다
- 그 객체를 자주 쓴다
- 생성에 필요한 정보를 가장 많이 갖고 있다

```kotlin
// Screening 은 예매 대상이고 시각, 좌석 정보를 갖는다 -> 예매를 만든다
class Screening(
    val id: Long,
    private val movie: Movie,
) {
    fun reserve(count: Int): Reservation {
        val fee: BigDecimal = movie.calculateFee(this)
        val totalFee: BigDecimal = fee * count.toBigDecimal()
        return Reservation(screeningId = id, count = count, totalFee = totalFee)
    }
}
```

만들 재료가 여러 객체에 흩어져 있고 그중 누구도 주인이 아니면, 만들어지는 타입의 `companion` 에 `from(...)` 을 둔다.
재료를 받아 조립하는 규칙이 그 타입 파일 하나에 모인다(예: `RegionSafetySpotCount.from`, 응답 DTO 의 `from`).

### 낮은 결합도: 새 의존을 만들지 않는 쪽으로

이미 아는 사이에 일을 맡기면 새 연결이 생기지 않는다.

`Movie` 가 예매를 만들게 하면 Movie->Reservation 의존이 새로 생기지만, `Screening` 은 이미 예매와 관계가 있어 추가 비용이 없다.

### 높은 응집도: 한 객체에 서로 다른 일을 섞지 않는다

`Screening` 이 예매 생성과 할인 계산을 모두 하면, 둘은 서로 관련 없는 일이라 응집도가 떨어진다.
계산은 `Movie` 로, 할인 규칙은 `DiscountPolicy` 로 나눈다.

**정보 전문가로 후보를 고르고, 응집도/결합도로 최종 결정한다.**

### 다형성: 종류별 분기를 타입으로 바꾼다

`when (종류) { AMOUNT -> ... PERCENT -> ... }` 가 여러 곳에 보이면 신호다.
분기마다 클래스를 만들고 같은 이름의 메서드를 주면 분기가 사라진다.

```kotlin
// 하지 말 것 - 새 할인 방식이 생길 때마다 이 함수를 고쳐야 한다
fun apply(type: DiscountType, fee: BigDecimal, movie: Movie): BigDecimal {
    return when (type) {
        DiscountType.AMOUNT -> fee - movie.discountAmount
        DiscountType.PERCENT -> fee * (BigDecimal.ONE - movie.discountPercent)
        DiscountType.NONE -> fee
    }
}
```

```kotlin
// 이렇게 - 새 방식은 클래스 하나를 더하는 것으로 끝난다 (파일은 선언마다 하나)

// DiscountPolicy.kt
abstract class DiscountPolicy(
    private val conditions: List<DiscountCondition>,
) {
    fun apply(fee: BigDecimal, screening: Screening): BigDecimal {
        if (!isSatisfiedBy(screening)) {
            return fee
        }
        return discount(fee)
    }

    protected abstract fun discount(fee: BigDecimal): BigDecimal

    private fun isSatisfiedBy(screening: Screening): Boolean {
        for (condition in conditions) {
            if (condition.isSatisfiedBy(screening)) {
                return true
            }
        }
        return false
    }
}

// AmountDiscountPolicy.kt
class AmountDiscountPolicy(
    private val amount: BigDecimal,
    conditions: List<DiscountCondition>,
) : DiscountPolicy(conditions) {
    override fun discount(fee: BigDecimal): BigDecimal {
        return fee - amount
    }
}

// PercentDiscountPolicy.kt
class PercentDiscountPolicy(
    private val percent: BigDecimal,
    conditions: List<DiscountCondition>,
) : DiscountPolicy(conditions) {
    override fun discount(fee: BigDecimal): BigDecimal {
        return fee * (BigDecimal.ONE - percent)
    }
}

// NoDiscountPolicy.kt - 할인 없음도 타입으로. null 검사가 사라진다
class NoDiscountPolicy : DiscountPolicy(emptyList()) {
    override fun discount(fee: BigDecimal): BigDecimal {
        return fee
    }
}
```

호출부는 어떤 정책인지 몰라도 된다 - `policy.apply(fee, screening)` 하나면 끝이다.

**전환 시점**: 같은 종류 값으로 갈리는 분기가 서로 다른 메서드/파일 **2곳 이상**에 반복될 때다.
**1곳뿐이면 그대로 둔다** - 미리 나누는 것이 더 큰 비용이다.

Kotlin 에서 분기를 남길 때는 종류를 `sealed` 타입이나 enum 으로 두고 `else` 없는 `when` 을 쓴다(**kotlin-style**).
새 종류를 더하면 컴파일러가 빠진 분기를 알려 준다. 그래도 같은 `when` 이 2곳 이상이면 메서드로 옮긴다.

### 공통 창구 고르기: 그냥 클래스 vs 추상 클래스 vs 인터페이스

| 상황                                            | 선택                                                                          |
|-------------------------------------------------|-------------------------------------------------------------------------------|
| 그 역할을 맡을 클래스가 하나뿐                  | 그냥 클래스 (미리 나누지 않는다)                                              |
| 여러 클래스가 공통 흐름/프로퍼티를 같이 쓴다    | `abstract class` - 공통 흐름은 부모의 일반 메서드, 다른 부분만 `abstract fun` |
| 같이 쓰는 코드 없이 메서드 약속만 필요          | `interface`                                                                   |
| 종류가 닫혀 있고 바깥에서 `when` 으로 갈라 쓴다 | `sealed interface` (**kotlin-style** 「상태를 먼저 올바르게 표현한다」)       |

그 역할을 맡을 클래스가 현재 2개 미만이면 창구(`interface`, `abstract class`)를 만들지 않는다.
storage 의 Store 인터페이스처럼 **모듈 경계를 넘는 창구**는 예외다(**kotlin-repository**).

클래스를 나눌지 판단하는 세 신호는 다음과 같다 (하나라도 걸리면 나눌 후보).

1. 바뀌는 이유가 서로 다른 코드가 한 클래스에 있다
2. 함께 쓰이지 않는 메서드/프로퍼티가 섞여 있다
3. 일부 프로퍼티를 `null` 로 비워둬야 객체가 만들어진다 (가장 확실한 신호)

### 상속은 역할 대체용 - 아니면 합성

상속은 자식이 부모 자리를 대신 서기 위한 것이지 코드를 물려받기 위한 것이 아니다.

자식이 부모의 `protected` 프로퍼티를 직접 읽거나 바꾸면, 그 부분을 별도 클래스로 분리해 프로퍼티로 참조(합성)할 신호다.
위 `DiscountPolicy` 는 자식에게 `discount(fee)` 한 가지만 묻고 조건 목록은 `private` 으로 둔다.

### 변경 보호: 바뀔 곳을 인터페이스 뒤에 둔다

자주 바뀔 것(할인 규칙, 외부 API 응답 형식, 정산 방식)은 추상 타입 뒤에 감춘다.
바깥은 그 타입만 알게 되어, 구현이 바뀌어도 호출부가 그대로다.

---

## 6. 이 저장소에서는

계층 규칙과 충돌하지 않는다. 각 계층 안에서 책임을 어떻게 나눌지의 문제다.

| 계층          | 자리                                      | 이 문서의 관점에서                                                             |
|---------------|-------------------------------------------|--------------------------------------------------------------------------------|
| 엔티티        | `storage/db-core` 의 `@Entity`            | 상태 전이와 불변식이 사는 곳. `protected set` + 행위 메서드(**kotlin-entity**) |
| 저장 모델     | storage 의 `.../model/` 불변 `data class` | 자기 값으로 하는 판단 (`ShareSession.isExpired()`, `SafetySpotCsvFile.isSame`) |
| 도메인 모델   | `core-<도메인>` 의 `domain/.../model/`    | 판단과 계산이 사는 곳 (`RegionSafetySpots.from` 이 보여 줄 자리를 나눈다)      |
| 구현 레이어   | `domain/.../service/` 또는 `implement/`   | 찾기, 저장, 변환. 업무 판단은 모델에게 묻는다                                  |
| 도메인 서비스 | `domain/.../service/` 의 `@Service`       | 흐름 조립, 트랜잭션, 응답 DTO 변환. 도메인 판단을 여기서 하지 않는다           |
| Store         | storage 의 `.../store/`                   | 저장과 조회, 그리고 **자기가 가진 목록에서 찾기**. 업무 규칙 없음              |
| 정책 객체     | `core-<도메인>` 의 `domain/`              | 자주 바뀌는 규칙은 별도 타입 (`SafetySpotCsvFormat` 과 종류별 하위 클래스)     |

**Service 가 길어지면 대개 모델이 해야 할 일을 대신하고 있다.** 그럴 때 옮긴다.

- **목록을 가진 쪽이 찾는다.** 서비스가 `store.list()` 를 받아 돌면서 조건을 비교하면 찾기가 서비스로 새어 나온 것이다.
  Store 에 `find(...)` 를 두고, 한 건이 조건에 맞는지는 그 건(저장 모델)이 답한다.

- **예외는 던질 수 있는 쪽이 던진다.** storage 의 엔티티와 저장 모델은 `core-common` 을 볼 수 없어 `ApiException` 을 던지지 못한다.
  불변식 위반은 `require`/`check` 로, "없다"는 `null` 로 알리고 core 가 자기 예외로 바꾼다(**kotlin-module-layout**).
  core 의 도메인 모델은 자기 불변식 위반에 `ApiException` 하위 예외를 직접 던진다(**kotlin-error**).

  Service 에 남는 guard 는 조회 부재의 `?: throw` 와 입력 검증뿐이다.

- **다형성 전환 뒤에도 DB 의 종류 컬럼과 enum 은 남는다.** enum -> 클래스 복원은 **팩토리 한 곳**에만 둔다
  (`SafetySpotCsvFormat.forType(type)` 이 그 한 곳이다).

  성공 기준은 종류 분기 0개가 아니라, 도메인 코드 곳곳에 흩어져 있던 분기가 그 팩토리 한 곳으로 모이는 것이다.
  새 종류 추가 시 고칠 곳: 새 클래스 + 팩토리 한 줄.

- 종류가 하나뿐일 때 미리 `interface`/`abstract class` 를 만들지 않는다(`ponytail`).

- 업무 개념의 "없음"은 `null` 이 아니라 이름을 준다(**kotlin-common** 「"없음"에 이름을 준다」).

---

## 적발 신호

리뷰에서 이 패턴이 보이면 위험 신호다.

| 신호                                                                                                  | 왜 문제인가                                 | 심각도    |
|-------------------------------------------------------------------------------------------------------|---------------------------------------------|-----------|
| Service 가 모델/엔티티 값을 꺼내 바깥에서 판단/계산                                                   | 데이터 변경이 모든 호출부로 전파            | Critical  |
| 엔티티 프로퍼티 직접 대입으로 상태 전이                                                               | 규칙을 우회한 변경, 검증 누락               | Critical  |
| 종류를 나타내는 값으로 `when`/`if` 분기 - 여러 곳에 반복될 때 (1곳뿐이면 참고 코멘트만)               | 새 종류마다 기존 코드 수정                  | Important |
| 같은 계산식이 두 곳 이상에 복사됨                                                                     | 한쪽만 고쳐져 결과가 갈라진다               | Important |
| 서비스가 Store 의 목록을 받아 돌며 한 건을 찾음                                                       | 찾기 규칙이 호출자마다 복사된다             | Important |
| 쓰이지 않는 프로퍼티를 미리 `public` 으로 열어 둠                                                     | 내부 구조 노출, 캡슐화 붕괴                 | Important |
| 메서드 없이 프로퍼티만 있는 도메인 클래스 (엔티티 컬럼/DTO 필드 자체는 예외)                          | 바보 데이터 객체 - 판단이 호출부로 흩어진다 | Important |
| 업무 개념의 "없음"을 `null` + 분기로 처리 (Store 조회 부재의 `null` + `?: throw` 는 표준 - 지적 금지) | 분기 증식, 의미가 모호해짐                  | Important |
| 한 클래스가 서로 무관한 책임을 함께 가짐                                                              | 수정 시 무관한 로직에 영향                  | Important |
| 자식이 부모의 `protected` 상태/구현에 기댐                                                            | 상속 남용 - 합성으로 바꿀 신호              | Important |
| 종류가 하나뿐인데 미리 만든 `interface`/확장 지점 (모듈 경계의 Store 인터페이스는 예외)               | 쓰지 않는 구조, 과설계                      | Important |
| 도메인에 없는 이름의 클래스(`XxxManager`, `XxxHelper`, `XxxUtil`)                                     | 책임이 불명확해 아무거나 들어온다           | Important |

## 심각도

- **Critical** - 변경이 번지는 구조, 계층 붕괴 -> 머지 전 수정
- **Important** - 유지보수성, 과설계 -> 수정 권장

## 체크리스트

- [ ] 이 판단/계산은 필요한 정보를 가진 객체 안에 있는가
- [ ] 도메인 클래스가 프로퍼티만 있는 껍데기가 아닌가 (자기 규칙을 갖고 있는가)
- [ ] Service 가 흐름 조립만 하고 있는가
- [ ] 상태 전이가 프로퍼티 대입이 아니라 메서드 호출인가
- [ ] 한 건을 찾는 일이 목록을 가진 Store 에 있는가
- [ ] 종류별 분기 대신 타입 분리로 풀 수 있는가 (단, 분기가 1곳뿐이면 그대로 둔다)
- [ ] 공통 창구 수단이 맞는가 - 같이 쓰는 코드가 있으면 `abstract class`, 약속만이면 `interface`, 하나뿐이면 그냥 클래스
- [ ] 업무 개념의 "없음"도 이름 있는 타입/값으로 표현했는가 (Store 조회 부재의 `?: throw` 는 예외)
- [ ] 새 종류 추가가 클래스 추가(+팩토리 한 줄)만으로 끝나는가
- [ ] 클래스 이름이 도메인 용어인가
- [ ] 지금 쓰지 않는 프로퍼티를 미리 열어 두지 않았는가
