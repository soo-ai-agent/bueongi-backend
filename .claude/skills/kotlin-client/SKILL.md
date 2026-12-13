---
paths:
  - "clients/**"
name: kotlin-client
description: 외부 시스템 연동 규칙. 처음 붙이는 API 를 실응답부터 확인하는 절차(필드명·타입·페이징·빈 결과·좌표계, 규격 위반 대응), 쿼터·갱신 주기에 맞춘 호출 설계, 0건·실패가 기존 데이터를 지우지 않게 하기, 조용한 폴백 금지, clients/client-* 모듈의 구조와 internal 캡슐화, 타임아웃, 외부 실패를 clients 자기 예외·null 로 알리고 core 가 ApiException 으로 번역하기, 트랜잭션 안에서 호출 금지, 외부 서비스 목록 문서 기록을 다룬다. 외부 API·결제·알림 연동을 붙일 때 사용한다. "외부 API 연동", "RestClient", "결제 붙이기", "이 데이터 어디서 오나" 요청에도 사용할 것.
---

# 외부 시스템 연동 (clients)

**자리:** `clients/client-<이름>/…/client/<이름>/` (예: `clients/client-acme/…/client/acme/AcmeClient.kt`)

**clients 는 `core-common` 을 의존하지 않는다.**  
의존할 수 있는 것은 `support:*`(로깅/범용 함수)와 다른 clients 의 계약 모듈뿐이다.  
그래서 `ApiException` 을 던질 수 없다 - 실패는 자기 예외나 `null` 로 알리고, core 가 번역한다(아래 "실패를 우리 말로 번역한다").

## 모듈 하나가 외부 시스템 하나

**외부와 통신하는 코드는 예외 없이 이 `clients` 모듈에 둔다.**  
HTTP 든 SDK 든 소켓이든, 도메인(core)/storage/support 모듈 안에서 외부를 직접 부르는 코드가 보이면 그 자리에서 `clients/client-<이름>` 으로 옮긴다.  
"작은 호출이라 그냥 뒀다"는 예외를 만들지 않는다.

결제, 알림, 지도처럼 붙일 외부 시스템마다 모듈을 만든다.  
`settings.gradle.kts` 에 `clients:client-<이름>` 을 등록하고, 그 외부 시스템을 부르는 도메인 모듈이 `implementation` 으로 가져다 쓴다.

한 모듈 안의 파일은 넷이다.  
**역할이 겹치지 않게 나뉘어 있고, 그중 밖으로 나가는 것은 둘뿐이다.**

| 파일                                    | 역할                                                                    | 공개 범위                               |
|-----------------------------------------|-------------------------------------------------------------------------|-----------------------------------------|
| `<이름>ApiSpec.kt`                      | 엔드포인트/옵션 상수. 외부 규격이 바뀌면 여기만 고친다                  | **`internal`**                          |
| `<이름>Request.kt`, `<이름>Response.kt` | 외부가 요구하는/주는 JSON 모양 (`response/` 폴더)                       | **`internal`**                          |
| `<이름>Client.kt`                       | `RestClient` 로 호출하고 우리 말로 번역한다 - 바깥이 부르는 유일한 창구 | 공개 클래스, **`internal constructor`** |
| `model/<이름>ClientResult.kt`           | 바깥으로 나가는 결과 모델                                               | `public`                                |
| `<이름>CallFailedException.kt`          | 이 외부 시스템의 호출 실패 (`RuntimeException` 상속)                    | `public`                                |

설정 클래스(`<이름>ApiProperties`)도 `internal` 로 둔다.  
공개 클래스의 **공개 생성자**가 `internal` 타입을 받으면 `exposes its internal parameter type` 으로 컴파일이 안 된다.  
그래서 `Client` 의 생성자를 `internal constructor` 로 둔다.  
JVM 에서는 공개 생성자라 Spring 이 그대로 주입한다.

## 처음 붙이는 API 는 문서보다 실응답이 먼저다

**문서가 말하는 모양과 실제로 오는 바이트는 자주 다르다.**  
코드를 쓰기 전에 실응답을 한 번 떠서 파일로 남기고, 그것을 보고 DTO 를 만든다.

```bash
curl -sS "<엔드포인트>" -H "<인증 헤더>" | tee /tmp/sample.json | head -c 2000
```

응답을 받으면 다섯 가지를 확인한다.  
이것들이 나중에 "왜 안 되는지 모르겠다"로 돌아온다.

| 확인할 것                                                  | 왜                                                              |
|------------------------------------------------------------|-----------------------------------------------------------------|
| 필드 이름 - 영문/현지어가 섞여 오는가                      | 한쪽만 매핑하면 어떤 건은 통째로 비어 온다                      |
| 숫자/불리언이 문자열로 오는가                              | `"0"`, `"Y"` 를 숫자/불리언으로 선언하면 파싱이 깨진다          |
| 목록의 페이징 - 총건수/커서/페이지 크기 상한               | 첫 페이지만 받고 "데이터가 적다"고 오해한다                     |
| 빈 결과의 모양 - 빈 배열인가, 필드 자체가 없는가, 에러인가 | 빈 결과를 실패로 처리하면 조용한 장애가 된다                    |
| 좌표/단위/시간대                                           | 문서에 안 적힌 경우가 많다. **알려진 값으로 왕복시켜 검산**한다 |

**규격 위반을 가정한다.**  
제어문자가 섞여 오는 응답이 실제로 있다 - JSON 규격상 이스케이프돼야 하는 문자가 날것으로 오면 파서가 본문 전체를 거부한다.  
이럴 때는 **문자열로 먼저 받아 다듬은 뒤 파싱**하고, 그 우회는 `internal` 안에서 끝낸다(도메인은 이런 사정을 몰라야 한다).

## 쿼터와 갱신 주기가 호출 설계를 정한다

호출 한도가 있거나 원본이 자주 안 바뀌면, **화면 요청마다 부르지 않는다.**

- 원본이 월 단위로 갱신되는데 요청마다 부르면 한도만 태우고 결과는 같다 - 주기적으로 받아 저장하고, 화면은 저장된 것을 읽는다.

- 갱신에 실패하거나 **0건이 오면 기존 데이터를 유지한다.**  
  0건을 성공으로 받아 통째로 교체하면 멀쩡하던 데이터가 사라진다.

- **원천이 여럿이면 원천별로 독립 게이트를 둔다.**  
  하나가 죽어도 나머지는 살아야 하고, 키가 없는 원천은 그 원천만 건너뛴다.

## 대량 호출은 시작 전에 승인받는다

**외부 API 를 30건 이상 호출하는 작업은 시작 전에 사람에게 보고하고 승인을 받는다.**

보고에 셋을 담는다.

1. **대상** - 어떤 외부 시스템의 어떤 엔드포인트인가.

2. **예상 호출 수** - 몇 건인가.  
   모르면 상한을 계산해서 적는다("최대 N페이지 × M건").

3. **쿼터 영향** - 일/월 한도의 몇 %를 쓰는가.  
   유료면 예상 비용도.

**실검증도 예외가 아니다.**  
"실제로 되는지 확인해 보려고"가 가장 흔한 예외 주장인데, 태운 쿼터는 되돌릴 수 없다.  
하루 한도를 검증 한 번으로 소진하면 그날 개발도 운영도 멈춘다.

승인 전에는 **1건**으로 확인한다 - 응답 모양/인증/페이징은 한 건이면 다 드러난다.  
그 한 건으로 안 되는 것만 승인을 받아 돌린다.

건수가 30 미만이어도 **유료 호출이거나 비멱등(결제/발송)이면** 같은 절차를 밟는다.

이 규칙을 기계가 대신 막아 주지 않는다 - 스크립트/배치/반복문 안의 호출은 사람이 세어 보고한다.

## 폴백은 조용하면 안 된다

대체 경로로 빠졌다는 사실을 사람이 알아야 한다.  
아무것도 남기지 않고 넘어가면 **"잘 되고 있음"으로 보이는 고장**이 된다.

폴백, 전면 실패, 갱신 0건은 그 자리에서 `WARN` 한 줄로 남긴다(`kotlin-logging`): 무엇이 실패했고 어떻게 넘어갔는지.  
앱은 알림을 보내지 않는다.  
서버의 로그 감시가 `ERROR` 로그와 5xx 요청 로그를 보고 알린다.  
사용자에게 5xx 로 나간 전면 실패는 요청 로그의 5xx 줄로도 남는다.

## 붙였으면 카탈로그에 적는다

새 외부 시스템을 붙이면 외부 서비스 목록 문서에 한 줄 추가한다 (서비스/모듈/호스트/키 환경변수, 언제 불리는지).  
키 환경변수는 환경변수 목록 문서에도 더한다.

다음 사람이 "이 데이터가 어디서 오는지", "키가 어디 있는지", "막히면 무엇이 대신 나가는지"를 코드를 뒤지지 않고 알 수 있어야 한다.

## 핵심: `internal` 로 외부 규격을 가둔다

**외부 API 의 JSON 모양이 우리 도메인으로 새어 들어오면 안 된다.**  
외부가 필드 이름을 바꾸면 우리 서비스까지 고쳐야 하기 때문이다.

HTTP 호출은 **`RestClient`** 로 한다(Feign/RestTemplate 아님).  
자동구성된 `RestClient.Builder` 를 주입받아 `clone().build()` 로 쓰면 타임아웃 같은 전역 설정이 한곳에서 걸린다.

그래서 통신 DTO 를 `internal` 로 막고, `Client` 가 우리 말로 번역한 결과만 내보낸다.

### 클라이언트에는 한 번 부르는 코드만 둔다

**클라이언트 모듈이 아는 것은 "이 요청 하나를 어떻게 보내고 무엇을 받는가"뿐이다.**  
몇 번 부를지, 무엇을 버릴지, 결과를 어떻게 합칠지는 부르는 쪽(도메인)의 판단이다.

판정은 한 문장이다 - **외부 문서에 적혀 있지 않은 규칙이면 클라이언트의 일이 아니다.**  
호출 한 건에 필요한 것(엔드포인트, 인증 헤더, 파라미터 이름, 응답 파싱, 재시도/타임아웃, 응답 캐시)만 남기고 나머지는 옮긴다.

| 클라이언트에 둔다                 | 도메인으로 옮긴다                       |
|-----------------------------------|-----------------------------------------|
| 요청 본문/헤더 조립, 응답 파싱    | 어떤 옵션으로 **몇 번** 부를지          |
| 인증키 주입, 타임아웃, 재시도     | 결과 목록에서 **중복 제거**, 정렬, 선별 |
| 같은 요청의 응답 캐시             | 빈 값/기본값 **대체**(`ifEmpty`)        |
| 호출 실패를 `null`, 예외로 알리기 | 여러 호출 결과를 **합치기**             |

```kotlin
// X — 옵션 세 개를 도는 것도, 중복을 거르는 것도 외부 규격이 아니다
fun fetchRoutes(origin: Coord, destination: Coord): List<Route> {
    val routes = ArrayList<Route>()
    for (searchOption in DEFAULT_SEARCH_OPTIONS) {
        val route = call(origin, destination, searchOption)
        if (route == null) {
            continue
        }
        if (!addedKeys.add(route.identityKey)) {
            continue
        }
        routes.add(route)
    }
    return routes
}
```

```kotlin
// O — 클라이언트는 한 번 부른다. 몇 번 부를지는 도메인이 정한다
fun fetchRoute(origin: Coord, destination: Coord, searchOption: String): Route?
```

**신호는 반환 타입의 복수형이다.**  
`List<X>` 를 돌려주는 클라이언트 메서드는 안에서 여러 번 부르거나 걸러내고 있을 가능성이 높다 - 외부가 한 번에 목록을 주는 경우가 아니라면 열어 본다.

이렇게 두면 호출 정책을 바꿀 때 클라이언트를 건드리지 않는다.  
옵션을 하나 더 넣는 일이 도메인 상수 한 줄이 되고, 외부 규격이 바뀌는 일은 클라이언트 한 곳에서 끝난다.

**그 안쪽에서는 외부가 쓰는 낱말을 그대로 이어 쓴다** - 파라미터/필드 이름을 우리 말로 바꾸면 외부 문서를 펴 놓고 대조할 수 없다.  
낱말이 바뀌는 자리는 `Client` 의 공개 시그니처 한 곳이다.  
상세는 **kotlin-abstraction** "같은 것을 두 이름으로 부르지 않는다"가 정한다.

**외부 응답을 문자열로 먼저 받아야 할 때가 있다.**  
규격을 어긴 본문(제어문자 등)이 오면 바로 파싱하다 실패하고, 그 실패가 겉면 메시지에 가려 원인이 안 보인다.  
실제로 겪은 사례가 있어 **외부 호출 실패 로그에는 원인 사슬(cause)까지 남긴다** - `e.message` 만 남기면 진짜 원인이 사라진다.

```kotlin
// 밖에서 보이면 안 되는 것들 — 모듈 안에서만 산다 (파일은 각각 따로)
internal data class ExampleRequest(
    val parameter: String,
)

internal data class ExampleResponse(
    val exampleResponseValue: String,
) {
    fun toResult(): ExampleClientResult {
        return ExampleClientResult(exampleResponseValue)
    }
}

@ConfigurationProperties(prefix = "example.api")
internal data class ExampleApiProperties(
    val url: String,
)

// 밖에서 보이는 것 — 클래스는 공개, 생성자는 internal (internal 타입을 받으므로)
@Component
@EnableConfigurationProperties(ExampleApiProperties::class)
class ExampleClient internal constructor(
    restClientBuilder: RestClient.Builder,
    properties: ExampleApiProperties,
) {
    private val restClient: RestClient = restClientBuilder.clone().baseUrl(properties.url).build()

    fun example(parameter: String): ExampleClientResult {
        val response: ExampleResponse? = restClient.post()
            .uri("/example")
            .body(ExampleRequest(parameter))
            .retrieve()
            .body(ExampleResponse::class.java)
        if (response == null) {
            throw ExampleCallFailedException("빈 응답")
        }
        return response.toResult()
    }
}

// 공개 — core 가 잡아서 ApiException 하위 예외로 바꾼다
class ExampleCallFailedException(
    message: String,
    cause: Throwable? = null,
) : RuntimeException(message, cause)
```

`ExampleApiProperties` 는 주소/타임아웃을 담는 `@ConfigurationProperties` 클래스다 (`kotlin-config`).

`internal` DTO 는 `Client` 안에서만 살고, 반환 직전 `toResult()` 로 우리 모델이 되어 나간다.

변환 메서드(`toResult()`)는 `Response` 가 갖는다 - DTO 가 자기 변환을 아는 것은 `kotlin-dto` 와 같은 규칙이다.

## 도메인에서 부르는 자리

`Client` 는 **도메인 서비스**가 부른다.  
애플리케이션 서비스가 직접 부르지 않는다 - 리포지토리를 직접 부르지 않는 것과 같은 이유다.

```text
애플리케이션 서비스 → XxxSender(도메인 서비스) → ExampleClient → 외부
```

도메인 서비스가 `ClientResult` 를 도메인 모델로 한 번 더 바꾼다.  
그래야 외부 모듈 타입이 애플리케이션 서비스 시그니처에 안 나온다.

## 타임아웃은 반드시 건다

기본값에 맡기면 외부가 응답하지 않을 때 **우리 스레드가 통째로 묶인다.**  
전역 값은 부팅 모듈 `application.yml` 에 두고 환경변수로 덮는다 - 자동구성된 `RestClient.Builder` 전체에 걸린다.

```yaml
# core/core-app/src/main/resources/application.yml
spring:
  http:
    client:
      connect-timeout: ${APP_HTTP_CONNECT_TIMEOUT:3s}
      read-timeout: ${APP_HTTP_READ_TIMEOUT:10s}
```

한 클라이언트만 다른 타임아웃이 필요하면 그 모듈의 설정 클래스에서 `ClientHttpRequestFactorySettings` 로 빌더를 따로 만든다.

- 주소는 그 clients 모듈의 yml(`client-<이름>.yml`)에 `${example.api.url}` 처럼 자리를 두고 환경변수로 덮을 수 있게 한다.  
  **코드에 URL 을 박지 않는다.**

- `readTimeout` 은 상대의 응답 시간을 재서 정한다.  
  모르면 짧게 잡고 늘린다 - 길게 잡으면 장애가 전파된다.

## 실패를 우리 말로 번역한다

외부 예외(`RestClientException`)가 도메인까지 올라가면, 도메인이 외부 라이브러리를 알게 된다.  
번역은 두 단계다.

1. **`Client` 가 외부 예외를 자기 예외로 바꾼다** - `ExampleCallFailedException`(clients 소유, `RuntimeException`).  
   결과가 "없음"일 수 있는 호출이면 예외 대신 `null` 을 돌려줘도 된다(`fun fetchRoute(...): Route?`).
2. **core 의 도메인 서비스가 그것을 `ApiException` 하위 예외로 바꾼다**(`kotlin-error`) - 폴백할지, 어떤 실패 종류(`DOWN` 등)로 알릴지는 core 의 판단이다.

```kotlin
// clients — 외부 예외를 자기 예외로
try {
    val response: ExampleResponse? = restClient.post()
        .uri("/example")
        .body(request)
        .retrieve()
        .body(ExampleResponse::class.java)
    if (response == null) {
        throw ExampleCallFailedException("빈 응답")
    }
    return response.toResult()
} catch (e: RestClientException) {
    // 원인을 안고 간다 — 외부 호출 실패 로그에는 cause 사슬이 남아야 한다
    throw ExampleCallFailedException("example 호출 실패", e)
}

// core 도메인 서비스 — 자기 예외를 ApiException 으로
try {
    return exampleClient.example(parameter)
} catch (e: ExampleCallFailedException) {
    throw ExternalCallFailedException(cause = e)
}
```

- 외부가 준 원문 메시지를 사용자 응답에 그대로 싣지 않는다.  
  내부 주소/키가 섞여 나올 수 있다.

- 재시도는 **멱등한 호출에만** 건다.  
  결제 승인처럼 두 번 부르면 안 되는 것에 재시도를 걸지 않는다.

## 트랜잭션 안에서 부르지 않는다

DB 트랜잭션을 열어 둔 채 외부를 호출하면, 외부가 느린 만큼 **커넥션과 락을 잡고 있는다.**  
외부 장애가 DB 고갈로 번진다.

트랜잭션은 짧게 끊고, 외부 호출은 그 밖에서 한다 (`kotlin-application-service`).

## 갈아 끼울 공급자는 계약 모듈 뒤에 둔다

공급자를 바꿔 끼우기로 정한 기능은, **core 가 공급자 이름을 모르게** 계약(인터페이스 + 결과 타입)을 `clients:client-<기능>` 계약 전용 모듈에 둔다.  
clients 는 core 를 의존할 수 없어서, 계약은 양쪽이 함께 보는 이 자리에만 둘 수 있다.

```text
clients/client-payment       interface PaymentClient · data class Payment               ← 외부 호출 없음
clients/client-acme-payment  class AcmePaymentClient : PaymentClient                    ← api(project(":clients:client-payment"))
core/core-order              OrderPayService(paymentClient: PaymentClient)              ← client-payment 만 의존
core/core-app                implementation(project(":clients:client-acme-payment"))    ← 공급자를 고르는 한 줄
```

- 공급자를 바꾸면 계약을 구현한 새 clients 모듈 + `core-app` 의존 한 줄만 바뀐다.  
  core 와 core 의 테스트는 그대로다.
- core 모듈이 공급자 모듈을 의존하지 않으므로 빌드가 경계를 지킨다.  
  소스를 훑는 import 테스트를 따로 두지 않는다.
- **구현은 그 계약 전용 공급자 모듈에 둔다.**  
  다른 도메인이 계속 쓰는 공급자 모듈(정산용 `client-acme`) 안에 두면 그 모듈이 클래스패스에 남아, 새 공급자를 붙였을 때 같은 계약의 빈이 둘이 되어 부팅이 멈춘다.  
  '모듈 한 줄 교체'가 거짓이 된다.
- 계약 쪽 이름(에러 code/로그 문구)에도 공급자 이름을 넣지 않는다(`PAYMENT_UNAVAILABLE`).  
  넣으면 공급자를 바꿀 때 core 를 고친다.
- 공급자 모듈은 계약을 `api(...)` 로 노출한다 - 공개 클래스가 계약을 구현하므로 그 타입이 바깥에 보여야 한다.
- 계약 전용 모듈은 위 "모듈 하나가 외부 시스템 하나"의 예외이고, 구현이 하나여도 둔다(kotlin-common "구현이 하나뿐인 인터페이스" 금지의 예외).  
  갈아 끼우기로 정하지 않은 공급자는 이전처럼 core 의 경계 파일 한 곳이 공급자 타입을 바꿔 올린다.

## 적발 신호

| 신호                                                               | 문제                                    | 심각도    |
|--------------------------------------------------------------------|-----------------------------------------|-----------|
| 도메인(core)/storage/support 모듈 안의 외부 호출 코드              | 외부 연동은 clients 전용 - 즉시 이동    | Critical  |
| clients 가 `core-common` 을 의존하거나 `ApiException` 을 던짐      | 하위가 상위를 안다                      | Critical  |
| `@Transactional` 안에서 외부 호출                                  | 외부 장애가 DB 커넥션 고갈로 전파       | Critical  |
| RestClient 호출부/DTO 가 `public`                                  | 외부 JSON 규격이 도메인으로 샘          | Critical  |
| 타임아웃 미설정                                                    | 응답 없는 외부에 스레드가 묶임          | Critical  |
| `RestClientException` 이 도메인까지 올라감                         | 도메인이 외부 라이브러리를 알게 됨      | Critical  |
| 공개 생성자가 `internal` 타입을 받음                               | 컴파일 오류 - `internal constructor` 로 | Important |
| 외부 응답 원문을 사용자 응답에 그대로 노출                         | 내부 주소/키 유출                       | Critical  |
| 비멱등 호출(결제/발송)에 재시도                                    | 중복 처리                               | Critical  |
| 갱신 0건/실패를 성공으로 받아 기존 데이터 교체                     | 멀쩡하던 데이터가 사라진다              | Critical  |
| 로그 없는 조용한 폴백                                              | 고장이 정상으로 보인다                  | Critical  |
| 클라이언트가 한 요청에 여러 번 호출한다 (옵션 순회 등)             | 호출 정책이 외부 규격과 섞인다          | Important |
| 클라이언트가 결과를 걸러내거나 합친다 (중복 제거/정렬/기본값 대체) | 도메인 판단이 클라이언트에 숨는다       | Important |
| 코드에 외부 URL 하드코딩                                           | 환경별 전환 불가                        | Important |
| 승인 없이 외부 API 를 30건 이상 호출 (실검증 포함)                 | 되돌릴 수 없는 쿼터/비용 소진           | Critical  |
| 한도 있는 API 를 화면 요청마다 호출                                | 쿼터 소진 - 주기 갱신 + 저장으로        | Important |
| 실응답을 안 보고 문서만 보고 만든 DTO                              | 필드명/타입이 어긋나 조용히 빈 값       | Important |
| 붙인 외부 시스템이 외부 서비스 목록 문서에 없음                    | 다음 사람이 코드를 뒤져야 한다          | Important |
| 애플리케이션 서비스가 `Client` 를 직접 호출                        | 도메인 서비스 건너뛰기                  | Important |
| `ClientResult` 없이 통신 `Response` 를 그대로 반환                 | 모듈 경계 붕괴                          | Important |

## 체크리스트

- [ ] 통신 DTO/Properties 가 `internal` 이고, `Client` 생성자가 `internal constructor` 인가
- [ ] 클라이언트 메서드 하나가 외부 호출 한 번으로 끝나는가 (몇 번 부를지/무엇을 버릴지는 도메인에 있는가)

- [ ] 바깥에 나가는 것이 `Client` 와 `model/*ClientResult` 뿐인가

- [ ] `connectTimeout`, `readTimeout` 을 설정했는가

- [ ] 외부 예외를 clients 자기 예외(또는 `null`)로, core 에서 `ApiException` 하위 예외로 바꾸면서 원인을 안고 가는가

- [ ] 트랜잭션 밖에서 호출하는가

- [ ] 재시도를 걸었다면 그 호출이 멱등한가

- [ ] 실응답을 실제로 떠 보고 DTO 를 만들었는가(필드명/타입/페이징/빈 결과)

- [ ] 0건/실패 응답이 기존 데이터를 지우지 않는가

- [ ] 폴백으로 빠질 때 사람에게 알리는가

- [ ] 30건 이상 호출할 일이 있었다면 대상/예상 호출 수/쿼터 영향을 보고하고 승인받았는가

- [ ] 외부 서비스 목록 문서에 한 줄 추가했는가
