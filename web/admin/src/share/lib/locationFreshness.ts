/** 공유 위치의 신선도 판정·갱신 시각 표기 — 보호자 화면과 관리자 화면이 같은 규칙을 쓰는 순수 함수 모음(테스트 대상). */

/**
 * 위치 갱신이 이 시간보다 오래되면 '실시간'으로 더는 표기하지 않는다(stale).
 * 5초 폴링/전송 주기의 6배 — 일시적 한두 틱 누락엔 관대하되,
 * 공유자의 GPS/네트워크가 끊겨 위치가 멈춘 상태를 보호자에게 '실시간'으로
 * 거짓 표기(가짜 안내)하는 것은 차단한다.
 */
export const GUARDIAN_STALE_THRESHOLD_MS: number = 30_000;

/**
 * 마지막 위치 갱신이 임계값보다 오래됐는지(=실시간 표기를 내려야 하는지) 판정한다.
 * - 갱신 시각 없음(null): 신선도를 검증할 근거가 없으므로 보수적으로 stale(true).
 *   deriveState는 좌표만 있으면 updatedAt 없이도 live로 보므로(waiting이 아님),
 *   타임스탬프 없는 live 응답을 '실시간'으로 거짓 표기하지 않게 막는다. 좌표 자체가
 *   없는 경우는 호출부에서 state!=='live'(waiting)로 걸러져 이 분기에 닿지 않는다.
 * - 미래 시각(기기 시계 차이): 음수 경과 → stale 아님.
 * - 파싱 불가: 신선도를 확인할 수 없으므로 보수적으로 stale(true) — 거짓 '실시간' 금지.
 */
export function isLocationStale(
  updatedAt: string | null,
  now: number,
  thresholdMs: number = GUARDIAN_STALE_THRESHOLD_MS,
): boolean {
  if (!updatedAt) {
    return true;
  }
  const updatedAtMs: number = Date.parse(updatedAt);
  if (!Number.isFinite(updatedAtMs)) {
    return true;
  }
  return now - updatedAtMs > thresholdMs;
}

export function formatUpdatedAt(updatedAt: string | null, now: number): string {
  if (!updatedAt) {
    return '아직 위치 없음';
  }
  const updatedAtMs: number = Date.parse(updatedAt);
  if (!Number.isFinite(updatedAtMs)) {
    return '갱신 시각 미상';
  }
  const diffSec: number = Math.max(0, Math.round((now - updatedAtMs) / 1000));
  if (diffSec < 10) {
    return '방금 전';
  }
  if (diffSec < 60) {
    return `${diffSec}초 전`;
  }
  if (diffSec < 3600) {
    return `${Math.floor(diffSec / 60)}분 전`;
  }
  return `${Math.floor(diffSec / 3600)}시간 전`;
}
