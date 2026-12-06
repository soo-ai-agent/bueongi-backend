/** 남은 TTL이 이 값 미만이면 곧 만료로 강조한다(분 단위 표기와 별개의 색 강조 기준). */
export const TTL_IMMINENT_SECONDS: number = 5 * 60;

/** 남은 초를 사람이 읽는 문구로. 60초 미만은 초로, 그 이상은 분으로 내림 표기한다. */
export function formatTtl(ttlSeconds: number): string {
  const safe: number = Math.max(0, Math.trunc(ttlSeconds));
  if (safe < 60) {
    return `${safe}초 남음`;
  }
  return `${Math.floor(safe / 60)}분 남음`;
}

/** 좌표를 소수 5자리로 표기하되, 아직 위치를 못 받았으면(둘 중 하나라도 null) 안내 문구로. */
export function formatLatLng(lat: number | null, lng: number | null): string {
  if (lat === null || lng === null) {
    return '위치 수신 전';
  }
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}
