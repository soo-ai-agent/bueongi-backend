import {
  requestSafetySpotCsvFiles, requestSafetySpotCsvRows, type SafetySpotCsvRowsParams
} from '../api/safetySpotCsvFile';
import type { SafetySpotStatusQuery } from '../api/safetySpotStatus';
import type { SafetySpotCsvFile, SafetySpotCsvPage } from '../types/safetySpotCsvFile';

/** 응답이 DTO 와 1:1 이라 번역할 상태코드·보정이 없다 — 요청을 그대로 넘긴다. */
export async function getSafetySpotCsvFiles(query: SafetySpotStatusQuery = {}): Promise<SafetySpotCsvFile[]> {
  return requestSafetySpotCsvFiles(query);
}

export async function getSafetySpotCsvPage(
  params: SafetySpotCsvRowsParams,
  query: SafetySpotStatusQuery = {},
): Promise<SafetySpotCsvPage> {
  return requestSafetySpotCsvRows(params, query);
}
