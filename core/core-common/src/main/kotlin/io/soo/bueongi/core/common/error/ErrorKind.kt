package io.soo.bueongi.core.common.error

// HTTP 를 모르는 실패 종류. 상태코드로 옮기는 일은 ApiProblemDetail.kt 가 한다.
enum class ErrorKind {
    // 요청 값이 형식·검증에 어긋남
    BAD_INPUT,

    // 로그인하지 않음·토큰 만료
    NO_LOGIN,

    // 그 기능을 쓸 권한이 없음
    NOT_ALLOWED,

    // 대상이 없음·남의 소유물
    NOT_FOUND,

    // 이미 있음·상태가 맞지 않음
    CONFLICT,

    // 형식은 맞지만 업무 규칙상 처리할 수 없음
    NOT_POSSIBLE,

    // 외부 시스템이 잘못된 응답을 줌
    OUTSIDE_ERROR,

    // 의존 저장소·외부 시스템을 쓸 수 없음
    DOWN,

    // 우리 코드가 잘못됨
    SERVER_ERROR,
}
