import type { AxiosInstance, AxiosResponse } from 'axios';
import { httpClient } from '../../common/utils/httpClient';
import type { ShareLocationResponse, ShareRouteResponse } from '../types/shareSession';

export interface ShareRequestOptions {
  httpClient?: AxiosInstance;
  signal?: AbortSignal;
}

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

export function requestShareLocation(
  base: string,
  token: string,
  options: ShareRequestOptions = {},
): Promise<AxiosResponse<ShareLocationResponse>> {
  return requestShare(`${base}/share/${encodeURIComponent(token)}/location`, options);
}

export function requestShareRoute(
  base: string,
  token: string,
  options: ShareRequestOptions = {},
): Promise<AxiosResponse<ShareRouteResponse>> {
  return requestShare(`${base}/share/${encodeURIComponent(token)}/route`, options);
}
