import type { AxiosInstance } from 'axios';
import { adminHttpClient } from './adminClient';

export interface AlertsQuery {
  /** 주입 가능한 axios 클라이언트(테스트는 목 어댑터 인스턴스를 주입). 기본은 adminHttpClient. */
  httpClient?: AxiosInstance;
  signal?: AbortSignal; // 취소할 화면만 넘김
  limit?: number; // 안 넘기면 서비스 기본 개수
}

export const ALERTS_ENDPOINT: string = '/api/admin/alerts';

/** GET /api/admin/alerts — 비2xx 는 인터셉터가 ApiError 로 던진다. limit 경계값 정리는 services 담당. */
export async function requestAlerts(limit: number, query: AlertsQuery = {}): Promise<unknown> {
  const client: AxiosInstance = query.httpClient ?? adminHttpClient;
  const response = await client.request<unknown>({
    url: ALERTS_ENDPOINT,
    method: 'GET',
    params: { limit },
    headers: { Accept: 'application/json' },
    errorMessage: '장애 알림 이력을 불러오지 못했습니다.',
    signal: query.signal,
  });
  return response.data;
}
