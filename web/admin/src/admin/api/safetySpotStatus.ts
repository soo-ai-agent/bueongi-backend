import type { AxiosInstance } from 'axios';
import { adminHttpClient } from './adminClient';
import type { AxiosResponse } from 'axios';

export interface SafetySpotStatusQuery {
  httpClient?: AxiosInstance;
  signal?: AbortSignal;
}

export async function requestSafetySpotStatus(query: SafetySpotStatusQuery = {}): Promise<unknown> {
  const client: AxiosInstance = query.httpClient ?? adminHttpClient;
  const response: AxiosResponse<unknown> = await client.request<unknown>({
    url: '/api/admin/safety-spot-status',
    method: 'GET',
    headers: { Accept: 'application/json' },
    errorMessage: '시설 데이터 현황을 불러오지 못했습니다.',
    signal: query.signal,
  });
  return response.data;
}
