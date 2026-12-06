import { requestSafetySpotStatus, type SafetySpotStatusQuery } from '../api/safetySpotStatus';
import type { SafetySpotStatus } from '../types/safetySpotStatus';
import { isKnownSafetySpotType } from '../lib/safetySpotLabels';
import { isRecord } from '../../common/utils/isRecord';

export interface SafetySpotStatusResult {
  safetySpots: SafetySpotStatus[];
}

function num(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function nullableNum(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function parseSafetySpot(raw: unknown): SafetySpotStatus | null {
  if (!isRecord(raw)) {
    return null;
  }
  if (typeof raw.type !== 'string' || !isKnownSafetySpotType(raw.type)) {
    return null;
  }
  return {
    type: raw.type, loadedCount: num(raw.loadedCount),
    lastRefreshAtMs: nullableNum(raw.lastRefreshAtMs),
    lastRefreshCount: nullableNum(raw.lastRefreshCount),
    fileCount: num(raw.fileCount), apiCount: num(raw.apiCount)
  };
}

export async function getSafetySpotStatus(
  query: SafetySpotStatusQuery = {},
): Promise<SafetySpotStatusResult> {
  const data: unknown = await requestSafetySpotStatus(query);
  const body: Record<string, unknown> = isRecord(data) ? data : {};
  const rows: unknown[] = Array.isArray(body.safetySpots) ? body.safetySpots : [];
  return {
    safetySpots: rows.map(parseSafetySpot).filter((spot): spot is SafetySpotStatus => spot !== null),
  };
}
