/**
 * 익명 사용자수 관측용 client-id.
 *
 * 서버가 "고유 익명 사용자 수"를 세기 위한 값이다 — 무작위 UUID일 뿐, 개인정보(PII)를 담지 않는다
 * (이름·연락처·기기정보와 무관). localStorage에 최초 1회 생성·영속하고 이후 같은 값을 재사용한다.
 * localStorage 불가(사생활 보호 모드 등)면 탭 세션 동안만 유지되는 메모리 값으로 폴백한다(그 탭 안에서는 안정적).
 */

const CLIENT_ID_KEY: string = 'bueongi_client_id';

let cached: string | null = null;

/** 무작위 식별자. crypto.randomUUID 우선, 미지원(구형 브라우저·비보안 컨텍스트)이면 관측용 폴백을 만든다. */
function randomId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** 익명 client-id를 반환한다(없으면 1회 생성·영속). 비PII — 익명 사용자수 관측 전용. */
export function getClientId(): string {
  if (cached !== null) {
    return cached;
  }
  try {
    const existing: string | null = localStorage.getItem(CLIENT_ID_KEY);
    if (existing) {
      cached = existing;
      return existing;
    }
    const id: string = randomId();
    localStorage.setItem(CLIENT_ID_KEY, id);
    cached = id;
    return id;
  } catch {
    // localStorage 불가(사생활 모드) → 세션 메모리 폴백. 재기동 시 새 id(관측 통계용이라 허용).
    cached = randomId();
    return cached;
  }
}
