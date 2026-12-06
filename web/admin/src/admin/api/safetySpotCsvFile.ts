import type { AxiosInstance } from 'axios';
import { adminHttpClient } from './adminClient';
import { SafetySpotCsvMessages } from '../enums/safetySpotCsv';
import type { SafetySpotStatusQuery } from './safetySpotStatus';
import type { SafetySpotCsvFile, SafetySpotCsvPage, SafetySpotCsvRowsParams } from '../types/safetySpotCsvFile';
import type { AxiosResponse } from 'axios';

export const SAFETY_SPOT_CSV_FILE_ENDPOINT: string = '/api/admin/safety-spot-csv-files';

/** GET /api/admin/safety-spot-csv-files — 서버가 가진 원천 CSV 와 업로드 원본 목록. 응답은 DTO 와 1:1 이다. */
export async function requestSafetySpotCsvFiles(query: SafetySpotStatusQuery = {}): Promise<SafetySpotCsvFile[]> {
  const client: AxiosInstance = query.httpClient ?? adminHttpClient;
  const response: AxiosResponse<SafetySpotCsvFile[]> = await client.request<SafetySpotCsvFile[]>({
    url: SAFETY_SPOT_CSV_FILE_ENDPOINT,
    method: 'GET',
    headers: { Accept: 'application/json' },
    errorMessage: SafetySpotCsvMessages.FILES_LOAD_FAILED,
    signal: query.signal,
  });
  return response.data;
}

/** GET /api/admin/safety-spot-csv-files/rows — 한 파일의 한 쪽과 행마다의 적재 판정. 응답은 DTO 와 1:1 이다. */
export async function requestSafetySpotCsvRows(
  params: SafetySpotCsvRowsParams,
  query: SafetySpotStatusQuery = {},
): Promise<SafetySpotCsvPage> {
  const client: AxiosInstance = query.httpClient ?? adminHttpClient;
  const response: AxiosResponse<SafetySpotCsvPage> = await client.request<SafetySpotCsvPage>({
    url: `${SAFETY_SPOT_CSV_FILE_ENDPOINT}/rows`,
    method: 'GET',
    params,
    headers: { Accept: 'application/json' },
    errorMessage: SafetySpotCsvMessages.PAGE_LOAD_FAILED,
    signal: query.signal,
  });
  return response.data;
}
