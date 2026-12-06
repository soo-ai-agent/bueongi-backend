import type { AxiosInstance } from 'axios';
import { adminHttpClient } from './adminClient';
import type { SafetySpotStatusQuery } from './safetySpotStatus';
import type { AxiosResponse } from 'axios';

export async function requestRegionSafetySpots(query: SafetySpotStatusQuery = {}): Promise<unknown> {
  const client: AxiosInstance = query.httpClient ?? adminHttpClient;
  const response: AxiosResponse<unknown> = await client.request<unknown>({
    url: '/api/admin/safety-spot-status/regions',
    method: 'GET',
    headers: { Accept: 'application/json' },
    errorMessage: '지역별 시설 현황을 불러오지 못했습니다.',
    signal: query.signal,
  });
  return response.data;
}

export async function requestRegionSpots(
  code: string,
  limit: number,
  query: SafetySpotStatusQuery = {},
): Promise<unknown> {
  const client: AxiosInstance = query.httpClient ?? adminHttpClient;
  const response: AxiosResponse<unknown> = await client.request<unknown>({
    url: `/api/admin/safety-spot-status/regions/${encodeURIComponent(code)}/spots`,
    method: 'GET',
    params: { limit },
    headers: { Accept: 'application/json' },
    errorMessage: '지역 시설 위치를 불러오지 못했습니다.',
    signal: query.signal,
  });
  return response.data;
}
