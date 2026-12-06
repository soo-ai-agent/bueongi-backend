import type { AxiosInstance } from 'axios';
import { adminHttpClient } from './adminClient';
import { SafetySpotCsvMessages, type SafetySpotCsvOrigin } from '../enums/safetySpotCsv';
import type { SafetySpotStatusQuery } from './safetySpotStatus';
import type { SafetySpotCsvFile, SafetySpotCsvPage } from '../types/safetySpotCsvFile';

export const SAFETY_SPOT_CSV_FILE_ENDPOINT: string = '/api/admin/safety-spot-csv-files';

/** GET /api/admin/safety-spot-csv-files — 서버가 가진 원천 CSV 와 업로드 원본 목록. 응답은 DTO 와 1:1 이다. */
export async function requestSafetySpotCsvFiles(query: SafetySpotStatusQuery = {}): Promise<SafetySpotCsvFile[]> {
  const client: AxiosInstance = query.httpClient ?? adminHttpClient;
  const response = await client.request<SafetySpotCsvFile[]>({
    url: SAFETY_SPOT_CSV_FILE_ENDPOINT,
    method: 'GET',
    headers: { Accept: 'application/json' },
    errorMessage: SafetySpotCsvMessages.FILES_LOAD_FAILED,
    signal: query.signal,
  });
  return response.data;
}

export interface SafetySpotCsvRowsParams {
  origin: SafetySpotCsvOrigin;
  name: string;
  page: number;
  size: number;
  skippedOnly: boolean;
  /** 행 내용(주소 등)에 담긴 행만 받는다. 빈 문자열이면 거르지 않는다. */
  keyword: string;
}

/** GET /api/admin/safety-spot-csv-files/rows — 한 파일의 한 쪽과 행마다의 적재 판정. 응답은 DTO 와 1:1 이다. */
export async function requestSafetySpotCsvRows(
  params: SafetySpotCsvRowsParams,
  query: SafetySpotStatusQuery = {},
): Promise<SafetySpotCsvPage> {
  const client: AxiosInstance = query.httpClient ?? adminHttpClient;
  const response = await client.request<SafetySpotCsvPage>({
    url: `${SAFETY_SPOT_CSV_FILE_ENDPOINT}/rows`,
    method: 'GET',
    params,
    headers: { Accept: 'application/json' },
    errorMessage: SafetySpotCsvMessages.PAGE_LOAD_FAILED,
    signal: query.signal,
  });
  return response.data;
}
