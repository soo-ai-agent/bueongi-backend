import { requestSafetySpotCsvFiles, requestSafetySpotCsvRows } from '../api/safetySpotCsvFile';
import type { SafetySpotStatusQuery } from '../api/safetySpotStatus';
import type { SafetySpotCsvFile, SafetySpotCsvPage, SafetySpotCsvRowsParams } from '../types/safetySpotCsvFile';

export async function getSafetySpotCsvFiles(query: SafetySpotStatusQuery = {}): Promise<SafetySpotCsvFile[]> {
  return requestSafetySpotCsvFiles(query);
}

export async function getSafetySpotCsvPage(
  params: SafetySpotCsvRowsParams,
  query: SafetySpotStatusQuery = {},
): Promise<SafetySpotCsvPage> {
  return requestSafetySpotCsvRows(params, query);
}
