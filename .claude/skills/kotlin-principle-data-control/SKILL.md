---
paths:
  - "**/*.kt"
name: kotlin-principle-data-control
description: >-
  5대 원칙의 제 5원칙(데이터 통제) 본문. 한 번 만든 값을 중간에 바꾸지 않고, 바꾸는 통로는 이름으로 드러낸다 -
  DTO/VO 는 val 만, 인자 제자리 수정 금지, 게터의 복사본 반환, 세터 대신 도메인 메서드.
  Kotlin 코드나 규칙 문서를 쓰거나 고치거나 리뷰할 때 나머지 네 원칙 스킬과 함께 사용한다.
  "세터", "상태 변경", "불변", "val", "var", "copy", "게터로 꺼내 쓰기" 요청에도 사용한다.
---

# 제 5원칙: 데이터 통제

> 상위 문서: [스킬 GUIDE](../GUIDE.md) "5대 원칙" - 원칙 목록<br>
> 함께 보는 스킬:
>
> - **kotlin-common** "불변성" - 세터를 만들지 않는다
> - **kotlin-entity** - `protected set` 과 행위 메서드
> - **kotlin-dto** - 요청/응답 타입

**한 번 만들어진 값은 중간에 바뀌지 않는다.**  
바꿔야 한다면 원본을 고치지 말고 새 값을 만든다.

값이 도중에 바뀌면 넘긴 쪽과 받은 쪽이 서로 다른 것을 보게 된다.  
넘긴 쪽은 자기가 준 값이 그대로일 것이라 믿고 쓰므로, 어긋난 자리가 오류로 드러나지 않고 잘못된 결과로만 나타난다.

이렇게 하면 값을 넘긴 쪽이 "내가 넘긴 것은 그대로다"라고 믿을 수 있다.

## 한눈에

| 규칙                               | 지키는 모양                                                      |
|------------------------------------|------------------------------------------------------------------|
| DTO 와 VO 는 만든 뒤 바꾸지 않는다 | `data class` 에 `val` 만 두고 바꿀 때는 `copy(...)`              |
| 인자를 제자리에서 고치지 않는다    | `sort()` 대신 `sorted()`, 매개변수는 `List` 로 받는다            |
| 게터는 원본을 내주지 않는다        | 내부 컬렉션은 복사본(`toList()`)이나 읽기 전용 타입으로 돌려준다 |
| 상태는 도메인 메서드로만 바꾼다    | `todo.status = ...` 대신 `todo.cancel()`                         |

## 언제 쓰나

- DTO, VO, 응답 타입, 저장 모델을 새로 선언할 때
- 인자로 받은 객체나 목록을 바꾸고 싶어질 때
- 클래스에 `var` 프로퍼티를 더하거나, 상태 프로퍼티를 바깥에서 대입하고 싶어질 때

## DTO 와 VO 는 만든 뒤 바꾸지 않는다

DTO 와 VO 는 만든 뒤 바꾸지 않는다 - `data class` 의 프로퍼티를 전부 `val` 로 두고, 다른 값이 필요하면 새 객체를 만든다(`copy(...)`).  
검증을 통과한 뒤 값이 바뀌면 검증이 무의미해진다.

컬렉션 프로퍼티는 `MutableList` 가 아니라 `List` 로 선언한다.

```kotlin
data class NodeResponse(
    val name: String,
)

// 피할 형태 - 프로퍼티가 var 라 검증을 마친 객체를 고칠 수 있다
response.name = newName

// 이렇게 쓴다 - 새 객체를 만든다
val renamed: NodeResponse = response.copy(name = newName)
```

판단 기준: 새 DTO/VO 선언에 `var` 나 가변 컬렉션 프로퍼티가 없는가.

## 인자를 제자리에서 고치지 않는다

인자로 받은 객체/목록을 제자리에서 고치지 않는다.  
`sort()` 대신 `sorted()` 처럼 새 값을 만드는 쪽을 고른다.  
매개변수를 `List` 로 받으면 제자리 수정이 컴파일되지 않는다.

```kotlin
// 피할 형태 - 부른 쪽의 목록 순서까지 바뀐다
fun newestFirst(nodes: MutableList<Node>): List<Node> {
    nodes.sortByDescending { it.createdAt }
    return nodes
}

// 이렇게 쓴다
fun newestFirst(nodes: List<Node>): List<Node> {
    return nodes.sortedByDescending { it.createdAt }
}
```

함수 안에서 새로 만든 목록을 채우고 정렬하는 것은 인자가 아니므로 이 규칙의 대상이 아니다.  
채울 목록을 인자로 받는 함수(`addPoints(rows, into)`)는 대상이다 - 새 목록을 만들어 돌려준다.

판단 기준: 함수가 끝난 뒤 부른 쪽이 넘긴 값을 다시 읽었을 때 그대로인가.

## 게터는 원본을 내주지 않는다

게터도 변경 통로가 된다.  
내부 컬렉션이나 가변 객체를 그대로 반환하면 호출자가 원본을 고칠 수 있고, 객체는 자기 상태가 바뀐 것을 알지 못한다 - 복사본이나 읽기 전용 타입으로 반환한다.

```kotlin
class Node(
    tags: List<String>,
) {
    private val tags: MutableList<String> = tags.toMutableList()

    // 피할 형태 - 호출자가 add() 로 내부 목록을 바꿀 수 있다
    fun tags(): MutableList<String> {
        return tags
    }

    // 이렇게 쓴다
    fun tags(): List<String> {
        return tags.toList()
    }
}
```

판단 기준: 게터가 돌려준 값을 호출자가 고쳤을 때 객체 안의 값이 바뀌는가.

## 상태는 도메인 메서드로만 바꾼다

정말 바뀌어야 하는 상태는 도메인 동작 이름을 가진 메서드로만 연다.  
`todo.status = TodoStatus.CANCELED` 가 아니라 `todo.cancel()` 이어야 취소 가능한지 검사할 자리가 생긴다.

세터로 프로퍼티를 하나씩 열어 두면 객체가 스스로 규칙을 지킬 수 없고, 검증 책임이 호출부마다 흩어진다.  
판단이 필요하면 값을 꺼내 밖에서 계산하지 말고 객체에 물어본다.

```kotlin
// 피할 형태 - 취소할 수 있는지 검사가 호출부마다 필요하다
todo.status = TodoStatus.CANCELED

// 이렇게 쓴다 - 규칙은 TodoEntity 안에 한 번만 있다 (엔티티 문법은 kotlin-entity)
class TodoEntity(
    status: TodoStatus,
) {
    var status: TodoStatus = status
        protected set

    fun cancel() {
        check(status != TodoStatus.DONE) { "끝난 할 일은 취소할 수 없습니다" }
        status = TodoStatus.CANCELED
    }
}

todo.cancel()
```

storage 의 엔티티와 저장 모델은 `ApiException` 을 던질 수 없어 불변식 위반을 `check`/`require` 로 알린다.  
응답으로 나갈 예외로 바꾸는 것은 core 의 일이다(**kotlin-module-layout**).

판단 기준: 상태 프로퍼티에 대입하는 줄이 그 객체의 메서드 밖에 있는가.  
있으면 메서드로 옮긴다.

## 작업 순서

1. 새로 선언한 DTO/VO/응답 타입의 프로퍼티가 전부 `val` 이고 컬렉션이 `List`/`Map` 인지 본다.
2. 인자로 받은 객체/목록을 바꾸는 줄(`add`, `sort`, 프로퍼티 대입)을 찾아 새 값을 만드는 형태로 바꾼다.
3. 내부 가변 컬렉션을 그대로 돌려주는 게터가 없는지 본다.
4. 객체 밖에서 상태 프로퍼티에 대입하는 줄을 찾는다.  
   완료 기준: 남은 대입마다 도메인 메서드 안에 있다.

## 적발 신호

| 신호                                                    | 왜 문제인가                                 |
|---------------------------------------------------------|---------------------------------------------|
| DTO/VO/응답 타입의 `var` 프로퍼티                       | 검증을 통과한 뒤 값이 바뀔 수 있다          |
| DTO/VO 의 `MutableList`/`MutableMap` 프로퍼티           | 받은 쪽이 내용을 바꿀 수 있다               |
| 인자로 받은 목록에 `add`/`sort`/`remove`                | 부른 쪽의 값이 말없이 바뀐다                |
| 채울 목록을 인자로 받는 함수 (`into: MutableList<...>`) | 결과가 반환값이 아니라 인자의 변화로 나온다 |
| 내부 가변 컬렉션을 그대로 돌려주는 게터                 | 객체가 모르는 사이 상태가 바뀐다            |
| 객체 밖에서 상태 프로퍼티에 대입                        | 규칙을 우회한 변경 - 검증할 자리가 없다     |
| 검증 없이 대입만 하는 메서드 (`updateStatus(status)`)   | 이름만 메서드지 공개 세터와 같다            |

## 체크리스트

- [ ] 새 DTO/VO/응답 타입이 `val` 과 읽기 전용 컬렉션만 갖는가
- [ ] 인자로 받은 객체/목록을 바꾸지 않았는가
- [ ] 게터가 내부 가변 컬렉션을 그대로 돌려주지 않는가
- [ ] 상태 변경이 도메인 동작 이름의 메서드 안에 있는가
