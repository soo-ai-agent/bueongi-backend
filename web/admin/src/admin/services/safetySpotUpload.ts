import { requestSafetySpotUpload, type SafetySpotUploadQuery } from '../api/safetySpotUpload';
import type { SafetySpotType } from '../types/safetySpotStatus';
import type { SafetySpotUploadResult } from '../types/safetySpotUpload';

/**
 * 관리자 — 안심시설 공공데이터 표준 CSV 업로드. multipart/form-data 로 백엔드에 올려 해당 종류의 파일 데이터를 교체한다(API 지역 데이터는 유지).
 * POST /api/admin/safety-spots/{type}/upload (파트명 file) -> 저장 결과({received, saved, skipped, coordSystem}).
 * 백엔드가 CP949/UTF-8 자동 판별 + 종류별 헤더 매핑 + 좌표변환(wgs84/epsg5179/epsg5174) 후 디스크 영속·인메모리 교체한다.
 * Bearer 인증이 필요하므로 기본 클라이언트는 adminHttpClient(401 시 refresh 재시도)다.
 */

function num(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/** POST /api/admin/safety-spots/{type}/upload — 표준 CSV 파일을 올려 해당 종류의 파일 데이터를 교체한다(API 지역 데이터는 유지). */
export async function uploadSafetySpotCsv(
  type: SafetySpotType,
  file: File,
  query: SafetySpotUploadQuery = {},
): Promise<SafetySpotUploadResult> {
  const data: unknown = await requestSafetySpotUpload(type, file, query);
  const body: Record<string, unknown> =
    data && typeof data === 'object'
      ? (data as Record<string, unknown>)
      : {};
  return {
    type, coordSystem: str(body.coordSystem), received: num(body.received), saved: num(body.saved),
    skipped: num(body.skipped)
  };
}
