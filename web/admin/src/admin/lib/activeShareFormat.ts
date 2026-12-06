export const TTL_IMMINENT_SECONDS: number = 5 * 60;

export function formatTtl(ttlSeconds: number): string {
  const safe: number = Math.max(0, Math.trunc(ttlSeconds));
  if (safe < 60) {
    return `${safe}초 남음`;
  }
  return `${Math.floor(safe / 60)}분 남음`;
}

export function formatLatLng(lat: number | null, lng: number | null): string {
  if (lat === null || lng === null) {
    return '위치 수신 전';
  }
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}
