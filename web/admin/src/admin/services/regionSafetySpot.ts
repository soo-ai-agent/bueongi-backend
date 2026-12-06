import { requestRegionSafetySpots, requestRegionSpots } from '../api/regionSafetySpot';
import type { SafetySpotStatusQuery } from '../api/safetySpotStatus';
import type {
  RegionSafetySpot, RegionSafetySpotRow, RegionSafetySpots
} from '../types/regionSafetySpot';
import type { LatLng } from '../../common/types/geo';
import { isRecord } from '../../common/utils/isRecord';

export const REGION_SPOT_LIMIT: number = 2000;

function num(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function counts(value: unknown): Record<string, number> {
  if (!isRecord(value)) {
    return {};
  }
  const out: Record<string, number> = {};
  for (const [key, raw] of Object.entries(value)) {
    out[key] = num(raw);
  }
  return out;
}

function latLng(value: unknown): LatLng | null {
  if (!isRecord(value)) {
    return null;
  }
  const raw: Record<string, unknown> = value;
  if (typeof raw.lat !== 'number' || typeof raw.lng !== 'number') {
    return null;
  }
  if (!Number.isFinite(raw.lat) || !Number.isFinite(raw.lng)) {
    return null;
  }
  return { lat: raw.lat, lng: raw.lng };
}

export async function getRegionSafetySpots(
  query: SafetySpotStatusQuery = {},
): Promise<RegionSafetySpotRow[]> {
  const data: unknown = await requestRegionSafetySpots(query);
  if (!Array.isArray(data)) {
    return [];
  }
  return data.map((raw) => {
    const row: Record<string, unknown> = isRecord(raw) ? raw : {};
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
    const spot: Record<string, unknown> = isRecord(raw) ? raw : {};
    const point: LatLng | null = latLng(spot);
    if (point === null) {
      continue;
    }
    out.push({ type: text(spot.type), lat: point.lat, lng: point.lng, name: text(spot.name) });
  }
  return out;
}

export async function getRegionSpots(
  code: string,
  query: SafetySpotStatusQuery = {},
): Promise<RegionSafetySpots> {
  const data: unknown = await requestRegionSpots(code, REGION_SPOT_LIMIT, query);
  const body: Record<string, unknown> = isRecord(data) ? data : {};
  const found: RegionSafetySpot[] = spots(body.spots);
  return {
    code: text(body.code),
    name: text(body.name),
    sido: text(body.sido),
    total: num(body.total),
    returned: num(body.returned) || found.length,
    spots: found,
  };
}
