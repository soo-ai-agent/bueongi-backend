export const GUARDIAN_STALE_THRESHOLD_MS: number = 30_000;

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
