import type { AxiosInstance } from 'axios';
import { adminHttpClient } from './adminClient';
import type { AxiosResponse } from 'axios';

export interface SafetySpotStatusQuery {
  /** 주입 가능한 axios 클라이언트(테스트는 목 어댑터 인스턴스를 주입). 기본은 adminHttpClient. */
  httpClient?: AxiosInstance;
  signal?: AbortSignal; // 취소할 화면만 넘김
}

export const SAFETY_SPOT_STATUS_ENDPOINT: string = '/api/admin/safety-spot-status';

/** GET /api/admin/safety-spot-status — 비2xx 는 인터셉터가 ApiError 로 던진다. 응답 해석은 services 담당. */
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
