import type { AxiosInstance } from 'axios';
import { adminHttpClient } from './adminClient';
import { SafetySpotCsvMessages } from '../enums/safetySpotCsv';
import type { SafetySpotStatusQuery } from './safetySpotStatus';
import type { SafetySpotCsvFile, SafetySpotCsvPage, SafetySpotCsvRowsParams } from '../types/safetySpotCsvFile';
import type { AxiosResponse } from 'axios';

export async function requestSafetySpotCsvFiles(query: SafetySpotStatusQuery = {}): Promise<SafetySpotCsvFile[]> {
  const client: AxiosInstance = query.httpClient ?? adminHttpClient;
  const response: AxiosResponse<SafetySpotCsvFile[]> = await client.request<SafetySpotCsvFile[]>({
    url: '/api/admin/safety-spot-csv-files',
    method: 'GET',
    headers: { Accept: 'application/json' },
    errorMessage: SafetySpotCsvMessages.FILES_LOAD_FAILED,
    signal: query.signal,
  });
  return response.data;
}

export async function requestSafetySpotCsvRows(
  params: SafetySpotCsvRowsParams,
  query: SafetySpotStatusQuery = {},
): Promise<SafetySpotCsvPage> {
  const client: AxiosInstance = query.httpClient ?? adminHttpClient;
  const response: AxiosResponse<SafetySpotCsvPage> = await client.request<SafetySpotCsvPage>({
    url: `/api/admin/safety-spot-csv-files/rows`,
    method: 'GET',
    params,
    headers: { Accept: 'application/json' },
    errorMessage: SafetySpotCsvMessages.PAGE_LOAD_FAILED,
    signal: query.signal,
  });
  return response.data;
}
