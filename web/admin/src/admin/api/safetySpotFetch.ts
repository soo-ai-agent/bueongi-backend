import type { AxiosInstance } from 'axios';
import { adminHttpClient } from './adminClient';
import type { SafetySpotStatusQuery } from './safetySpotStatus';

export const SAFETY_SPOT_FETCH_ENDPOINT: string = '/api/admin/safety-spot-fetches';

/** GET /api/admin/safety-spot-fetches — 안심시설 공공데이터 호출의 종류별 집계. */
export async function requestSafetySpotFetches(query: SafetySpotStatusQuery = {}): Promise<unknown> {
  const client: AxiosInstance = query.httpClient ?? adminHttpClient;
  const response = await client.request<unknown>({
    url: SAFETY_SPOT_FETCH_ENDPOINT,
    method: 'GET',
    headers: { Accept: 'application/json' },
    errorMessage: '외부 수집 집계를 불러오지 못했습니다.',
    signal: query.signal,
  });
  return response.data;
}
