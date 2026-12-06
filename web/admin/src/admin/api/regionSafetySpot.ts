import type { AxiosInstance } from 'axios';
import { adminHttpClient } from './adminClient';
import type { SafetySpotStatusQuery } from './safetySpotStatus';
import type { AxiosResponse } from 'axios';

export const REGION_SAFETY_SPOT_ENDPOINT: string = '/api/admin/safety-spot-status/regions';

/** GET /api/admin/safety-spot-status/regions — 비2xx 는 인터셉터가 ApiError 로 던진다. */
export async function requestRegionSafetySpots(query: SafetySpotStatusQuery = {}): Promise<unknown> {
  const client: AxiosInstance = query.httpClient ?? adminHttpClient;
  const response: AxiosResponse<unknown> = await client.request<unknown>({
    url: REGION_SAFETY_SPOT_ENDPOINT,
    method: 'GET',
    headers: { Accept: 'application/json' },
    errorMessage: '지역별 시설 현황을 불러오지 못했습니다.',
    signal: query.signal,
  });
  return response.data;
}

/** 지역 코드는 경로 변수라 이스케이프한다 — 'unknown' 같은 비숫자 코드도 오기 때문. */
export function regionSpotsEndpoint(code: string): string {
  return `${REGION_SAFETY_SPOT_ENDPOINT}/${encodeURIComponent(code)}/spots`;
}

/** GET /api/admin/safety-spot-status/regions/{code}/spots — 상한을 넘는 지역은 서버가 잘라서 답한다. */
export async function requestRegionSpots(
  code: string,
  limit: number,
  query: SafetySpotStatusQuery = {},
): Promise<unknown> {
  const client: AxiosInstance = query.httpClient ?? adminHttpClient;
  const response: AxiosResponse<unknown> = await client.request<unknown>({
    url: regionSpotsEndpoint(code),
    method: 'GET',
    params: { limit },
    headers: { Accept: 'application/json' },
    errorMessage: '지역 시설 위치를 불러오지 못했습니다.',
    signal: query.signal,
  });
  return response.data;
}
