import { requestSafetySpotStatus, type SafetySpotStatusQuery } from '../api/safetySpotStatus';
import type { SafetySpotStatus, SafetySpotType } from '../types/safetySpotStatus';
import { FACILITY_TYPES } from '../lib/safetySpotLabels';

/**
 * 관리자 — 안심시설 데이터 현황. same-origin(/api/admin/safety-spot-status) 호출.
 * GET /api/admin/safety-spot-status -> 시설 종류별 적재 건수(파일·API 출처별)/마지막 갱신 시각·상태.
 * Bearer 인증이 필요하므로 기본 클라이언트는 adminHttpClient(401 시 refresh 재시도)다.
 */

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
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const r: Record<string, unknown> = raw as Record<string, unknown>;
  if (typeof r.type !== 'string' || !FACILITY_TYPES.includes(r.type as SafetySpotType)) {
    return null;
  }
  return {
    type: r.type as SafetySpotType, loadedCount: num(r.loadedCount),
    lastRefreshAtMs: nullableNum(r.lastRefreshAtMs),
    lastRefreshCount: nullableNum(r.lastRefreshCount),
    fileCount: num(r.fileCount), apiCount: num(r.apiCount)
  };
}

/** GET /api/admin/safety-spot-status — 안심시설 데이터 현황. */
export async function getSafetySpotStatus(
  query: SafetySpotStatusQuery = {},
): Promise<SafetySpotStatusResult> {
  const data: unknown = await requestSafetySpotStatus(query);
  const body: Record<string, unknown> =
    data && typeof data === 'object'
      ? (data as Record<string, unknown>)
      : {};
  const rows: unknown[] = Array.isArray(body.safetySpots) ? body.safetySpots : [];
  return {
    safetySpots: rows.map(parseSafetySpot).filter((r): r is SafetySpotStatus => r !== null),
  };
}
