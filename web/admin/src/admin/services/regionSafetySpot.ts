import { requestRegionSafetySpots, requestRegionSpots } from '../api/regionSafetySpot';
import type { SafetySpotStatusQuery } from '../api/safetySpotStatus';
import type {
  RegionSafetySpot, RegionSafetySpotRow, RegionSafetySpots
} from '../types/regionSafetySpot';
import type { LatLng } from '../../common/types/geo';

/** 한 번에 받을 지점 수. 서버 상한(5,000)보다 낮게 잡아 지도 렌더가 버틸 만큼만 받는다. */
export const REGION_SPOT_LIMIT: number = 2000;

function num(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function counts(value: unknown): Record<string, number> {
  if (!value || typeof value !== 'object') {
    return {};
  }
  const out: Record<string, number> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    out[key] = num(raw);
  }
  return out;
}

/** 좌표가 한 점도 없는 지역은 서버가 null 을 보낸다 — 그 지역은 지도에 그리지 않는다. */
function latLng(value: unknown): LatLng | null {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const raw: Record<string, unknown> = value as Record<string, unknown>;
  if (typeof raw.lat !== 'number' || typeof raw.lng !== 'number') {
    return null;
  }
  if (!Number.isFinite(raw.lat) || !Number.isFinite(raw.lng)) {
    return null;
  }
  return { lat: raw.lat, lng: raw.lng };
}

/** 응답을 화면 모델로 벗겨 낸다 — 빠진 값은 빈 값·0으로 정규화해 화면이 분기하지 않게 한다. */
export async function getRegionSafetySpots(
  query: SafetySpotStatusQuery = {},
): Promise<RegionSafetySpotRow[]> {
  const data: unknown = await requestRegionSafetySpots(query);
  if (!Array.isArray(data)) {
    return [];
  }
  return data.map((raw) => {
    const row: Record<string, unknown> = (raw ?? {}) as Record<string, unknown>;
    return {
      code: text(row.code),
      sido: text(row.sido),
      name: text(row.name),
      counts: counts(row.counts),
      total: num(row.total),
      fileCount: num(row.fileCount),
      apiCount: num(row.apiCount),
      center: latLng(row.center),
    };
  });
}

function spots(value: unknown): RegionSafetySpot[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const out: RegionSafetySpot[] = [];
  for (const raw of value) {
    const spot: Record<string, unknown> = (raw ?? {}) as Record<string, unknown>;
    const point: LatLng | null = latLng(spot);
    if (point === null) {
      continue;
    }
    out.push({ type: text(spot.type), lat: point.lat, lng: point.lng, name: text(spot.name) });
  }
  return out;
}

/**
 * 한 자치단체의 시설 지점. returned 는 서버가 실제로 보낸 개수라 total 과 다르면 잘린 것이고,
 * 화면이 그 사실을 표시한다(조용한 자르기 금지).
 */
export async function getRegionSpots(
  code: string,
  query: SafetySpotStatusQuery = {},
): Promise<RegionSafetySpots> {
  const data: unknown = await requestRegionSpots(code, REGION_SPOT_LIMIT, query);
  const body: Record<string, unknown> = (data ?? {}) as Record<string, unknown>;
  const found: RegionSafetySpot[] = spots(body.spots);
  return {
    code: text(body.code),
    name: text(body.name),
    sido: text(body.sido),
    total: num(body.total),
    // 서버가 안 세어 준 경우에도 실제로 받은 개수로 답한다 — 자르기 표시가 거짓말하지 않게.
    returned: num(body.returned) || found.length,
    spots: found,
  };
}
