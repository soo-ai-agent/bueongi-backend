import { requestSafetySpotUpload, type SafetySpotUploadQuery } from '../api/safetySpotUpload';
import type { SafetySpotUploadResult } from '../types/safetySpotUpload';
import type { SafetySpotType } from '../enums/safetySpot';
import { isRecord } from '../../common/utils/isRecord';

function num(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export async function uploadSafetySpotCsv(
  type: SafetySpotType,
  file: File,
  query: SafetySpotUploadQuery = {},
): Promise<SafetySpotUploadResult> {
  const data: unknown = await requestSafetySpotUpload(type, file, query);
  const body: Record<string, unknown> = isRecord(data) ? data : {};
  return {
    type, coordSystem: str(body.coordSystem), received: num(body.received), saved: num(body.saved),
    skipped: num(body.skipped)
  };
}
