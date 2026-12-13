---
paths:
  - "**/*.kt"
name: oop-responsibility-design
description: >-
  책임 주도 설계와 GRASP 패턴. "이 판단/계산을 어디에 둘 것인가"를 정할 때 사용한다. 새 도메인 설계, 도메인 모델링,
  책임 할당, 서비스가 비대해질 때, 종류별 when/if 분기가 늘어날 때, 값을 꺼내 바깥에서 계산하는 코드를 보거나 쓸 때
  반드시 사용할 것. "설계", "책임", "어디에 둬야", "도메인 모델", "GRASP", "응집도", "결합도", "다형성",
  "리팩터링 방향" 같은 요청에도 사용한다. 계층별 작성 규칙은 kotlin-<계층> 스킬이, 이 문서는 그 계층 안에서
  무엇을 누구에게 맡길지를 다룬다. 절차적 코드가 객체지향으로 바뀌는 8단계 상세 과정과 영화 예매 Kotlin 예제
  전문은 reference.md 참고.
---

# 객체 설계: 책임 주도 설계

계층 규칙(파일을 어디에 두나)은 `kotlin-*` 스킬에 있다.  
이 문서는 **그 계층 안에서 로직을 누구에게 줄 것인가**를 다룬다.  
절차적 코드가 객체지향으로 바뀌는 8단계 상세 과정과 영화 예매 예제 전문은 [reference.md](reference.md) 에 있다.

예제는 영화 예매와 쿠폰이다.  
원리를 보이려고 쓰는 가상 도메인이다.  
계층 구조에 적용한 모습은 "계층 구조에서는" 절에 있다.

## 한눈에

이 문서에서 "서비스"라고만 쓰면 유스케이스 흐름을 조립하는 애플리케이션 서비스(`application/service/`)다.

- **핵심 질문**: 이 판단/계산을 어느 객체가 해야 하는가
- **원칙**: 데이터를 가진 쪽이 그 데이터로 하는 일도 갖는다
- **순서**: 행동을 먼저 정하고, 그 행동을 할 객체를 고르고, 마지막에 데이터를 붙인다
- **판정 기준**: 응집도는 높게(관련된 것만 한곳에), 결합도는 낮게(서로 덜 알게)
- **언제 쓰나**: 새 도메인 설계, 서비스 비대화, 종류별 분기 증가, 값을 꺼내 바깥에서 계산하는 코드
- **우선순위**: 5대 원칙(`kotlin-principle-*`)이 항상 앞선다.  
  제 1원칙은 단순함이다.  
  구조는 미리 만들지 않고, 필요해졌을 때 올바른 자리에 만든다.
- **전제**: 처음 보는 사람이 위에서 아래로 읽어 바로 이해하는 코드가 먼저다.  
  판단과 반복은 람다로 압축하지 않고 `if`/`for` 로 풀어서 쓴다(`kotlin-common`).

## 나쁜 예: 데이터와 로직이 갈라진 코드

영화 예매다.  
서비스가 값을 전부 꺼내 와서 혼자 판단하고 계산한다.

```kotlin
// 하지 말 것
@Service
class ReservationService(
    private val screeningFinder: ScreeningFinder,
    private val reservationAppender: ReservationAppender,
) {
    @Transactional
    fun reserve(screeningId: Long, count: Int): ReservationResult {
        val screening: Screening = screeningFinder.getById(screeningId)
        val movie: Movie = screening.movie

        // 할인 여부를 서비스가 판단한다
        var discounted: Boolean = false
        if (movie.discountType == DiscountType.PERIOD) {
            if (screening.startedAt.toLocalTime() in movie.startTime..movie.endTime) {
                discounted = true
            }
        }
        if (movie.discountType == DiscountType.SEQUENCE) {
            if (screening.sequence == movie.targetSequence) {
                discounted = true
            }
        }

        // 요금도 서비스가 계산한다
        var fee: BigDecimal = movie.fee
        if (discounted) {
            if (movie.discountKind == DiscountKind.AMOUNT) {
                fee = fee - movie.discountAmount
            }
            if (movie.discountKind == DiscountKind.PERCENT) {
                fee = fee * (BigDecimal.ONE - movie.discountPercent)
            }
        }

        return reservationAppender.append(screeningId, count, fee * count.toBigDecimal())
    }
}
```

`Movie` 는 값을 담고만 있고 아무 판단도 하지 않는다.  
이름만 객체이고 실체는 데이터다.  
그래서 이런 일이 일어난다.

| 바뀌는 것                      | 고쳐야 하는 곳                                                    |
|--------------------------------|-------------------------------------------------------------------|
| 할인 조건 하나 추가            | 서비스의 `if` 더미 + `Movie` 필드 + 이 값을 쓰는 다른 서비스 전부 |
| `discountPercent` 의 타입 변경 | 이 필드를 꺼내 쓰는 모든 호출부                                   |
| 요금 계산식 수정               | 계산을 복사해 간 모든 곳 (어디에 있는지 찾아야 한다)              |

`Movie` 의 내부 구조가 밖으로 새어 나갔고, 그 구조를 아는 코드가 사방에 생겼다.  
**데이터가 바뀌면 그 데이터를 아는 모든 코드가 함께 바뀐다.**

## 고치는 법: 책임을 데이터가 있는 곳으로 옮긴다

값을 꺼내 오는 대신 **해 달라고 요청**한다.

```kotlin
// 도메인 모델이 요금 계산을 안다
data class Movie(
    val id: Long,
    val title: String,
    val fee: BigDecimal,
    val discountPolicy: DiscountPolicy,
) {
    fun calculateFee(screening: Screening): BigDecimal {
        return fee - discountPolicy.calculateDiscount(screening)
    }
}
```

```kotlin
// 서비스는 흐름만 조립한다
@Service
class ReservationService(
    private val screeningFinder: ScreeningFinder,
    private val reservationAppender: ReservationAppender,
) {
    @Transactional
    fun reserve(screeningId: Long, count: Int): ReservationResult {
        val screening: Screening = screeningFinder.getById(screeningId)
        val reservation: Reservation = screening.reserve(count)
        return reservationAppender.append(reservation)
    }
}
```

서비스는 흐름만 조립하고, 판단과 계산은 그 정보를 가진 객체가 한다.  
이제 할인 규칙이 바뀌어도 **정책 객체 하나만** 고치면 된다.

## 바보 데이터 객체와 똑똑한 객체

클래스로 만들었다고 객체가 되는 것은 아니다.  
둘을 가르는 것은 **자율성**이다.  
스스로 판단하느냐, 남이 판단해 주느냐다.

| 관점               | 바보 데이터 객체                  | 똑똑한 객체                           |
|--------------------|-----------------------------------|---------------------------------------|
| 성격               | 수동적: 값을 꺼내 주기만 한다     | 능동적: 스스로 판단하고 상태를 지킨다 |
| 외부에 노출하는 것 | 내부 구조 (필드, getter)          | 할 수 있는 일 (메서드)                |
| 판단하는 곳        | 바깥 (서비스, 컨트롤러)           | 자기 안                               |
| 필드가 바뀌면      | 꺼내 쓰던 모든 코드가 함께 바뀐다 | 이 클래스만 바뀐다                    |

```kotlin
// ❌ 바보 데이터 객체: 쿠폰은 하는 일이 없고, 판단은 전부 바깥에서 한다
var amount: BigDecimal = order.total
if (order.total >= coupon.minOrderAmount) {          // 쿠폰의 규칙이 호출부에 산다
    amount = order.total - coupon.discountAmount
    if (amount < BigDecimal.ZERO) {                  // 음수 금지 규칙도 호출부에 산다
        amount = BigDecimal.ZERO
    }
}
```

```kotlin
// ✅ 똑똑한 객체: 자기 값으로 하는 판단과 계산은 자기가 안다
data class Coupon(
    val discountAmount: BigDecimal,
    val minOrderAmount: BigDecimal,
) {
    // 적용할 수 없으면 원금 그대로다. 결과는 0 미만이 되지 않는다.
    fun applyTo(orderAmount: BigDecimal): BigDecimal {
        if (orderAmount < minOrderAmount) {
            return orderAmount
        }
        return (orderAmount - discountAmount).max(BigDecimal.ZERO)
    }
}
```

```kotlin
// 호출부는 '무엇을 할지'만 말한다
val amount: BigDecimal = coupon.applyTo(order.total)
```

차이는 코드 길이가 아니라 **규칙이 사는 곳**이다.  
위쪽은 최소주문과 음수 금지 규칙이 호출부마다 복사되고, 쿠폰을 쓰는 두 번째 서비스가 생기는 순간 한쪽만 고쳐져 결제 금액이 갈라진다.  
아래쪽은 규칙이 한 곳에 있다.

판별법: 그 클래스에서 필드와 getter 를 지웠을 때 아무것도 남지 않으면 데이터다.

저장 모델의 컬럼과 DTO 의 필드 자체는 구조상 공개가 정상이다.  
숨기라는 뜻이 아니라 **판단과 대입을 바깥에서 하지 말라**는 뜻이다.

## 설계 순서: 행동 -> 객체 -> 데이터

데이터부터 정하면 "어디에 쓰일지 모르니 일단 다 열어 두자"가 되고, 그것이 getter 남발의 출발점이다.  
순서를 뒤집는다.

1. **행동 정하기**: 이 기능에 필요한 동작은 무엇인가 (`예매를 만든다`, `요금을 계산한다`)
2. **객체 고르기**: 그 동작을 할 정보를 가장 잘 아는 객체는 누구인가
3. **데이터 붙이기**: 그 동작을 구현하는 데 실제로 필요한 필드만 추가

설계할 때는 표 하나로 정리하면 충분하다 (CRC: 객체, 책임, 협력자).

| 객체           | 책임                            | 협력자            |
|----------------|---------------------------------|-------------------|
| Screening      | 예매를 만든다, 상영 시각을 안다 | Movie             |
| Movie          | 이 상영의 요금을 계산한다       | DiscountPolicy    |
| DiscountPolicy | 할인을 적용한다                 | DiscountCondition |

**이름은 도메인에서 가져온다.**  
코드에 `Screening`, `DiscountPolicy` 가 있으면 "할인 규칙을 고쳐 달라"는 요청을 받았을 때 어느 파일을 열지 바로 안다.  
도메인과 코드의 모양이 닮을수록 고칠 곳을 찾기 쉽다.

## 책임을 누구에게 줄지 고르는 기준 (GRASP)

### 정보 전문가: 가장 잘 아는 객체에게

그 일을 하는 데 필요한 정보를 가장 많이 가진 객체가 맡는다.  
여기서 "안다"는 필드를 저장한다는 뜻이 아니라 **답할 수 있다**는 뜻이다.  
직접 계산하든 협력자에게 물어보든 상관없다.

```kotlin
// 요금 계산은 정가와 할인 정책을 아는 Movie 가 맡는다
movie.calculateFee(screening)                             // ✅
val fee: BigDecimal = movie.fee - movie.discountAmount    // ❌ 밖에서 값을 꺼내 계산
```

찾는 요령: 책임을 문장으로 쓰고 **목적어**를 본다.  
"**상영**을 예매한다" -> `screening.reserve()`.

### 창조자: 만들 자격이 있는 객체에게

새 객체를 누가 만들지 정한다.  
아래 중 하나라도 해당하면 그 객체가 만든다.

- 만들어지는 객체를 필드로 갖거나 목록으로 관리한다
- 그 객체를 자주 쓴다
- 생성에 필요한 정보를 가장 많이 갖고 있다

```kotlin
// Screening 은 예매 대상이고 시각과 회차 정보를 갖는다 -> 예매를 만든다
data class Screening(
    val id: Long,
    val movie: Movie,
    val sequence: Int,
    val startedAt: LocalDateTime,
) {
    fun reserve(count: Int): Reservation {
        val fee: BigDecimal = movie.calculateFee(this)
        return Reservation(screeningId = id, count = count, totalFee = fee * count.toBigDecimal())
    }
}
```

### 낮은 결합도: 새 의존을 만들지 않는 쪽으로

이미 아는 사이에 일을 맡기면 새 연결이 생기지 않는다.  
`Movie` 가 예매를 만들게 하면 `Movie` -> `Reservation` 의존이 새로 생기지만, `Screening` 은 이미 예매와 관계가 있어 추가 비용이 없다.

### 높은 응집도: 한 객체에 서로 다른 일을 섞지 않는다

`Screening` 이 예매 생성과 할인 계산을 모두 하면, 둘은 서로 관련 없는 일이라 응집도가 떨어진다.  
계산은 `Movie` 로, 할인 규칙은 `DiscountPolicy` 로 나눈다.

**정보 전문가로 후보를 고르고, 응집도와 결합도로 최종 결정한다.**

### 다형성: 종류별 분기를 타입으로 바꾼다

`if (kind == AMOUNT) ... if (kind == PERCENT) ...` 가 보이면 신호다.  
분기마다 클래스를 만들고 같은 이름의 메서드를 주면 분기가 사라진다.

```kotlin
// ❌ 새 할인 방식이 생길 때마다 이 함수를 고쳐야 한다. 그리고 이런 분기가 여러 곳에 생긴다
fun applyDiscount(kind: DiscountKind, fee: BigDecimal, movie: Movie): BigDecimal {
    if (kind == DiscountKind.AMOUNT) {
        return fee - movie.discountAmount
    }
    if (kind == DiscountKind.PERCENT) {
        return fee * (BigDecimal.ONE - movie.discountPercent)
    }
    return fee
}
```

```kotlin
// ✅ 새 방식은 클래스 하나를 더하는 것으로 끝난다
abstract class DiscountPolicy(
    private val conditions: List<DiscountCondition>,
) {
    fun calculateDiscount(screening: Screening): BigDecimal {
        for (condition in conditions) {
            if (condition.isSatisfiedBy(screening)) {
                return getDiscountAmount(screening)
            }
        }
        return BigDecimal.ZERO
    }

    protected abstract fun getDiscountAmount(screening: Screening): BigDecimal
}
```

```kotlin
class AmountDiscountPolicy(
    private val discountAmount: BigDecimal,
    conditions: List<DiscountCondition>,
) : DiscountPolicy(conditions) {
    override fun getDiscountAmount(screening: Screening): BigDecimal {
        return discountAmount
    }
}
```

```kotlin
// 할인 없음도 타입으로 둔다. null 검사가 사라진다
class NoneDiscountPolicy : DiscountPolicy(emptyList()) {
    override fun getDiscountAmount(screening: Screening): BigDecimal {
        return BigDecimal.ZERO
    }
}
```

호출부는 어떤 정책인지 몰라도 된다.  
`discountPolicy.calculateDiscount(screening)` 하나면 끝이다.

**전환 시점**: 같은 종류 값으로 갈리는 분기가 서로 다른 메서드/파일 **2곳 이상**에 반복될 때다.  
**1곳뿐이면 그대로 둔다.**  
미리 나누는 것이 더 큰 비용이다.

### 공통 창구 고르기: 그냥 클래스, 추상 클래스, 인터페이스

| 상황                                   | 선택                                                                          |
|----------------------------------------|-------------------------------------------------------------------------------|
| 그 역할을 맡을 클래스가 하나뿐         | 그냥 클래스 (미리 나누지 않는다)                                              |
| 여러 클래스가 공통 흐름/필드를 같이 씀 | 추상 클래스: 공통 흐름은 부모의 일반 메서드, 다른 부분만 `protected abstract` |
| 같이 쓰는 코드 없이 메서드 약속만 필요 | 인터페이스                                                                    |

그 역할을 맡을 클래스가 현재 2개 미만이면 창구를 만들지 않는다.  
클래스를 나눌지 판단하는 신호는 셋이고, 하나라도 걸리면 나눌 후보다.

1. 바뀌는 이유가 서로 다른 코드가 한 클래스에 있다.
2. 함께 쓰이지 않는 메서드와 필드가 섞여 있다.
3. 일부 필드를 `null` 로 비워 둬야 객체가 만들어진다.  
   가장 확실한 신호다.

닫힌 상태 집합의 표현은 `sealed` 타입이다.  
`else` 없는 `when` 이 빠뜨린 분기를 컴파일 에러로 잡는다(`kotlin-style`).

### 상속은 역할 대체용, 아니면 합성

상속은 자식이 부모 자리를 대신 서기 위한 것이지 코드를 물려받기 위한 것이 아니다.

자식 메서드가 부모의 `protected` 필드나 내부 구현을 직접 읽거나 대입하면, 그 부분을 별도 클래스로 분리해 프로퍼티로 참조(합성)할 신호다.  
실행 중에 종류를 바꿔야 할 때도 같다.  
둘 다 아니면 그대로 둔다.  
문제 없는 상속을 합성으로 미리 바꾸는 것도 과설계다.

### 변경 보호: 바뀔 곳을 인터페이스 뒤에 둔다

자주 바뀔 것(할인 규칙, 외부 API 응답 형식, 정산 방식)은 추상 타입 뒤에 감춘다.  
바깥은 인터페이스만 알게 되어, 구현이 바뀌어도 호출부가 그대로다.

판정 기준은 하나다.  
**내부 구현을 바꿨을 때 공개된 시그니처가 따라 바뀌면, 그것은 인터페이스가 아니라 구현이다.**  
모든 필드에 getter 를 연 클래스는 클래스 전체가 구현이다.

## 계층 구조에서는

계층 규칙과 충돌하지 않는다.  
각 계층 안에서 책임을 어떻게 나눌지의 문제다.

| 계층                                            | 이 문서의 관점에서                                                                      |
|-------------------------------------------------|-----------------------------------------------------------------------------------------|
| 저장 모델, 엔티티 (`storage/*`)                 | 상태 전이와 불변식이 사는 곳 (`kotlin-entity`)                                          |
| 도메인 모델 (`domain/**/model/`)                | 조회 결과로 하는 판단과 계산 (순수 메서드)                                              |
| 애플리케이션 서비스 (`application/**/service/`) | 흐름 조립과 트랜잭션, 도메인 판단은 여기서 하지 않는다 (`kotlin-application-service`)   |
| 도메인 서비스 (`domain/**/service/`)            | 재사용 단위, 저장 모델/도메인 변환, 한 모델에 둘 수 없는 판단 (`kotlin-domain-service`) |
| 저장소 (`storage/*` 의 Store)                   | 저장과 조회만, 규칙 없음 (`kotlin-repository`)                                          |
| 응답 DTO (`api/response/`)                      | 도메인 값을 응답 모양으로 옮기는 `from` 만, 판단 없음 (`kotlin-dto`)                    |

**서비스가 길어지면 대개 도메인 모델이 해야 할 일을 대신하고 있다.**  
그럴 때 옮긴다.

- 서비스에 남는 guard 는 입력 검증뿐이다.  
  조회 부재는 nullable 로 받아 `if` 블록에서 `ApiException` 하위 예외를 던진다.  
  `?: throw` 는 쓰지 않는다(`kotlin-style`, `kotlin-error`).
- **enum 은 값의 이름만 갖는다.**  
  종류별 동작을 enum 함수로 붙이지 않는다.  
  종류별 동작이 필요하면 클래스나 `sealed` 타입으로 만들고, enum 에서 그 타입으로 바꾸는 `when` 은 **한 곳**에만 둔다.
- 다형성 전환의 성공 기준은 종류 분기 0개가 아니다.  
  도메인 코드 곳곳에 흩어져 있던 분기가 그 한 곳으로 모이는 것이다.  
  새 종류를 더할 때 고칠 곳은 새 클래스와 복원 한 줄이다.
- 종류가 하나뿐일 때 미리 인터페이스를 만드는 것은 제 1원칙(`kotlin-principle-simplicity`) 위반이다.  
  과설계 판단은 `ponytail` 도 함께 본다.
- 주석은 코드가 말하지 못하는 것만 쓴다.  
  책임을 옮기면 "서비스가 판단한다" 같은 설명 주석이 메서드 이름으로 바뀌어 사라진다.

### 예: 지역 모름 코드

지역별 현황이 지역을 모르는 지점을 따로 묶는다고 하자.  
화면에는 `unknown`, DB 에는 빈 문자열이고, 이 지역에는 중심 좌표를 주지 않는다.  
이 세 가지가 서비스의 private 함수 둘과 다른 모델의 상수로 흩어져 있다.

```kotlin
// ❌ 서비스가 코드 값을 꺼내 비교하고 바꾼다
private fun storedCodeOf(shownCode: String): String {
    if (shownCode == StatusRegionCount.UNKNOWN_CODE) {
        return STORED_CODE_OF_UNKNOWN
    }
    return shownCode
}
```

```kotlin
// ✅ 지역 코드가 자기 규칙을 안다. 서비스는 묻기만 한다
val code: StatusRegionCode = StatusRegionCode.ofStored(typeCount.regionCode)
val points: List<StationPoint> = stationSource.findByRegion(type, code.stored)
if (!code.isUnknown && locatedCount > 0) { /* 중심 좌표 */ }
```

"지역 모름을 어떻게 적는가"가 바뀌면 `StatusRegionCode` 하나만 고친다.

**그대로 두는 것**도 기준이 있다.

- 종류 분기가 한 곳뿐인 `when`(예: 좌표계 분기): 타입으로 나누지 않는다.
- `sealed` 타입의 `when`: 소진 검사다.  
  권하는 모양이다.
- 계산이 이미 그 값을 가진 모델 안에 있는 것: 옮기지 않는다.

## 적발 신호

리뷰에서 이 패턴이 보이면 위험 신호다.  
심각도의 뜻은 [GUIDE](../GUIDE.md) "심각도" 절에 있다.

| 신호                                                               | 왜 문제인가                                | 심각도    |
|--------------------------------------------------------------------|--------------------------------------------|-----------|
| 서비스가 모델 값을 꺼내 바깥에서 판단/계산                         | 데이터 변경이 모든 호출부로 전파           | Critical  |
| 속성 직접 대입으로 상태 전이                                       | 규칙을 우회한 변경, 검증 누락              | Critical  |
| 종류가 하나뿐인데 미리 만든 인터페이스/확장 지점                   | 쓰지 않는 구조, 과설계                     | Critical  |
| 종류 값으로 갈리는 분기가 여러 곳에 반복 (1곳뿐이면 참고 코멘트만) | 새 종류마다 기존 코드 수정                 | Important |
| 같은 계산식이나 같은 상수 비교가 두 곳 이상에 복사됨               | 한쪽만 고쳐져 결과가 갈라진다              | Important |
| 쓰이지 않는 프로퍼티를 미리 열어 둠                                | 내부 구조 노출, 캡슐화 붕괴                | Important |
| 메서드 없이 필드만 있는 도메인 클래스 (저장 모델, DTO 필드는 예외) | 바보 데이터 객체: 판단이 호출부로 흩어진다 | Important |
| 업무 개념의 "없음"을 `null` 이나 약속된 문자열 + 분기로 처리       | 분기 증식, 의미가 모호해짐                 | Important |
| 한 클래스가 서로 무관한 책임을 함께 가짐                           | 수정 시 무관한 로직에 영향                 | Important |
| 자식이 부모의 `protected` 필드/내부 구현에 기댐                    | 상속 남용: 합성으로 바꿀 신호              | Important |
| 도메인에 없는 이름의 클래스(`XxxManager`, `XxxHelper`, `XxxUtil`)  | 책임이 불명확해 아무거나 들어온다          | Important |

조회 부재를 nullable 로 받아 `if` 로 예외를 던지는 것은 표준이다.  
"없음을 `null` 로 처리"로 지적하지 않는다.

## 체크리스트

- [ ] 이 판단/계산은 필요한 정보를 가진 객체 안에 있는가
- [ ] 도메인 클래스가 필드만 있는 껍데기가 아닌가 (자기 규칙을 갖고 있는가)
- [ ] 서비스가 흐름 조립만 하고 있는가
- [ ] 상태 전이가 속성 대입이 아니라 행위 메서드 호출인가
- [ ] 종류별 분기 대신 타입 분리로 풀 수 있는가 (단, 분기가 1곳뿐이면 그대로 둔다)
- [ ] 공통 창구 수단이 맞는가: 같이 쓰는 코드가 있으면 추상 클래스, 약속만이면 인터페이스, 하나뿐이면 그냥 클래스
- [ ] 업무 개념의 "없음"을 이름 있는 값이나 타입으로 표현했는가 (조회 부재의 `if` + 예외는 해당 없음)
- [ ] 새 종류 추가가 클래스 추가(+복원 한 줄)만으로 끝나는가
- [ ] 클래스 이름이 도메인 용어인가
- [ ] 지금 쓰지 않는 접근자를 미리 열어 두지 않았는가
