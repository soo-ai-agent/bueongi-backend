/**
 * 동행(실시간 공유) 잔여 시간·거리 파생 — 사용자(Navigation)와 보호자(GuardianShare)가 **같은 규칙/형식**을
 * 쓰도록 단일화한 순수 함수 모듈. 시계 없이 단위 검증 가능(컴포넌트는 Date.now()/1초 틱으로 구동).
 *
 * 배경(데이터 경계): 공유 위치 페이로드는 {updated_at, remaining_meters, remaining_seconds}만 준다.
 * remaining_seconds 는 updated_at 시점의 잔여이므로, 보호자가 늦게 열거나 시간이 흐르면 그대로 보여주면 오차가 커진다.
 * → 절대 도착 목표시각(updated_at + remaining_seconds)으로 바꿔 사용자 화면의 실시간 카운트다운과 감각을 맞춘다.
 */

/**
 * 절대 도착 목표 시각(epoch ms) = updated_at + remaining_seconds.
 * remaining_seconds(갱신 시점 잔여)를 절대 시각으로 고정하면 이후 경과와 무관하게 안정적이다.
 * updated_at 파싱 불가 / 값 없음이면 null(계산 근거 없음).
 */
/** 거리 표기 통일 — 1km 미만은 m 반올림, 이상은 km 소수 1자리(길안내·공유 화면 공통). */
export function formatDistanceKo(distanceM: number): string {
  if (distanceM < 1000) {
    return `${Math.round(distanceM)}m`;
  }
  return `${(distanceM / 1000).toFixed(1)}km`;
}

export function arrivalTargetMs(
  updatedAt: string | null,
  remainingSeconds: number | null,
): number | null {
  if (updatedAt === null || remainingSeconds === null) {
    return null;
  }
  const base: number = Date.parse(updatedAt);
  if (!Number.isFinite(base)) {
    return null;
  }
  return base + remainingSeconds * 1000;
}

/**
 * 지금(now) 기준 라이브 잔여 시간(초). 절대 목표시각에서 경과분을 빼 사용자 화면의 실시간 카운트다운과 맞춘다.
 * 목표시각을 지났으면 0(음수 방지). 목표를 구할 수 없으면 null.
 */
export function liveRemainingSeconds(
  updatedAt: string | null,
  remainingSeconds: number | null,
  now: number,
): number | null {
  const target: number | null = arrivalTargetMs(updatedAt, remainingSeconds);
  if (target === null) {
    return null;
  }
  return Math.max(0, Math.round((target - now) / 1000));
}

export interface RemainingSecondsInput {
  stale: boolean;
  updatedAt: string | null;
  remainingSeconds: number | null;
  totalTimeS: number | null;
  now: number;
}

/**
 * 보호자 화면에 표시할 잔여 시간(초)을 상태에 맞게 고른다.
 * - 갱신 중(stale=false): 절대 목표시각 기준 라이브 카운트다운(사용자 화면과 동일 감각). 근거 없으면 마지막 보고값 → 총시간 폴백.
 * - 끊김(stale=true): 카운트다운을 멈추고 마지막 보고 잔여를 그대로 둔다(끊긴 데이터로 0분/곧 도착을 거짓 표기하지 않음).
 *   호출부가 '마지막 갱신 기준'을 병기해 오정보를 방지한다.
 * 값이 하나도 없으면 null(미표시).
 */
export function displayRemainingSeconds(opts: RemainingSecondsInput): number | null {
  const { stale, updatedAt, remainingSeconds, totalTimeS, now }: RemainingSecondsInput = opts;
  if (stale) {
    return remainingSeconds ?? totalTimeS ?? null;
  }
  return liveRemainingSeconds(updatedAt, remainingSeconds, now) ??
    remainingSeconds ?? totalTimeS ?? null;
}

/**
 * 목적지까지 남은 시간·거리를 앱과 동일 감각("N분 · X km 남음")으로 표기한다.
 * 사용자·보호자 양쪽이 같은 형식을 쓰도록 이 단일 함수로 포맷한다.
 * 비유한/음수는 호출부(shareSession)에서 이미 null로 걸러져 온다. 60초 미만은 최소 1분으로 올림(0분 오표기 방지).
 */
export function formatRemaining(
  remainingSeconds: number | null,
  remainingMeters: number | null,
): string | null {
  const parts: string[] = [];
  if (remainingSeconds != null) {
    parts.push(`${Math.max(1, Math.round(remainingSeconds / 60))}분`);
  }
  if (remainingMeters != null) {
    parts.push(formatDistanceKo(remainingMeters));
  }
  return parts.length > 0 ? `${parts.join(' · ')} 남음` : null;
}
