import type { AxiosInstance, AxiosResponse } from 'axios';
import { httpClient } from '../../common/utils/httpClient';
import type { ShareLocationResponse, ShareRouteResponse } from '../types/shareSession';

export interface ShareRequestOptions {
  /** 주입 가능한 axios 클라이언트(테스트는 목 어댑터 인스턴스를 주입). 기본은 중앙 httpClient. */
  httpClient?: AxiosInstance;
  signal?: AbortSignal; // 취소할 화면만 넘김
}

/**
 * 공유 API 는 200 계약이 아니라 404 를 값으로 돌려주므로(만료) 인터셉터의 ApiError 매핑을 쓰지 않고
 * 응답을 그대로 돌려준다 — 상태 분기는 services 담당. base 해석(env)도 services 소유다.
 */
async function requestShare<T>(url: string, options: ShareRequestOptions): Promise<AxiosResponse<T>> {
  const client: AxiosInstance = options.httpClient ?? httpClient;
  return client.request<T>({
    url,
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal: options.signal,
    validateStatus: () => true,
  });
}

/** GET {base}/share/{token}/location — 보호자 위치 조회. 응답은 DTO 와 1:1 이다. */
export function requestShareLocation(
  base: string,
  token: string,
  options: ShareRequestOptions = {},
): Promise<AxiosResponse<ShareLocationResponse>> {
  return requestShare(`${base}/share/${encodeURIComponent(token)}/location`, options);
}

/** GET {base}/share/{token}/route — 보호자 경로 조회. 응답은 DTO 와 1:1 이다. */
export function requestShareRoute(
  base: string,
  token: string,
  options: ShareRequestOptions = {},
): Promise<AxiosResponse<ShareRouteResponse>> {
  return requestShare(`${base}/share/${encodeURIComponent(token)}/route`, options);
}
