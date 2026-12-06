import type { AxiosInstance } from 'axios';
import { adminHttpClient } from './adminClient';
import { SafetySpotFillMessages } from '../enums/safetySpotFill';
import type { SafetySpotStatusQuery } from './safetySpotStatus';
import type { SafetySpotFillParams, SafetySpotFillResult, SafetySpotFillStatus } from '../types/safetySpotFill';
import type { AxiosResponse } from 'axios';

export const SAFETY_SPOT_FILL_ENDPOINT: string = '/api/admin/safety-spot-fills';

/** GET /api/admin/safety-spot-fills — 응답은 DTO 와 1:1 이다. */
export async function requestSafetySpotFills(query: SafetySpotStatusQuery = {}): Promise<SafetySpotFillStatus[]> {
  const client: AxiosInstance = query.httpClient ?? adminHttpClient;
  const response: AxiosResponse<SafetySpotFillStatus[]> = await client.request<SafetySpotFillStatus[]>({
    url: SAFETY_SPOT_FILL_ENDPOINT,
    method: 'GET',
    headers: { Accept: 'application/json' },
    errorMessage: SafetySpotFillMessages.LIST_LOAD_FAILED,
    signal: query.signal,
  });
  return response.data;
}

/** POST /api/admin/safety-spots/{type}/fill — 외부 API 를 maxCalls 번까지 부르고 끝날 때 응답한다. */
export async function requestSafetySpotFill(
  params: SafetySpotFillParams,
  query: SafetySpotStatusQuery = {},
): Promise<SafetySpotFillResult> {
  const client: AxiosInstance = query.httpClient ?? adminHttpClient;
  const response: AxiosResponse<SafetySpotFillResult> = await client.request<SafetySpotFillResult>({
    url: `/api/admin/safety-spots/${encodeURIComponent(params.type)}/fill`,
    method: 'POST',
    params: { scope: params.scope, maxCalls: params.maxCalls, restart: params.restart },
    headers: { Accept: 'application/json' },
    errorMessage: SafetySpotFillMessages.FILL_FAILED,
    signal: query.signal,
  });
  return response.data;
}
