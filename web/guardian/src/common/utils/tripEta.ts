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

export function displayRemainingSeconds(opts: RemainingSecondsInput): number | null {
  const { stale, updatedAt, remainingSeconds, totalTimeS, now }: RemainingSecondsInput = opts;
  if (stale) {
    return remainingSeconds ?? totalTimeS ?? null;
  }
  return liveRemainingSeconds(updatedAt, remainingSeconds, now) ??
    remainingSeconds ?? totalTimeS ?? null;
}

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
