import type { AxiosInstance } from 'axios';
import { adminHttpClient } from './adminClient';
import { AdminResultMessages } from '../enums/admin';
import type { ShareStatus, ShareSessionsResponse } from '../types/shareStatus';
import type { ShareLocationResponse, ShareRouteResponse } from '../../share/types/shareSession';
import type { AxiosResponse } from 'axios';

export interface ShareStatusQuery {
  httpClient?: AxiosInstance;
  signal?: AbortSignal;
}

async function requestAdminJson<T>(url: string, errorMessage: string, query: ShareStatusQuery): Promise<T> {
  const client: AxiosInstance = query.httpClient ?? adminHttpClient;
  const response: AxiosResponse<T> = await client.request<T>({
    url,
    method: 'GET',
    headers: { Accept: 'application/json' },
    errorMessage,
    signal: query.signal,
  });
  return response.data;
}

export async function requestShareStatus(query: ShareStatusQuery = {}): Promise<ShareStatus> {
  return requestAdminJson('/api/admin/share-status', AdminResultMessages.SHARE_STATUS_LOAD_FAILED, query);
}

export async function requestShareSessions(query: ShareStatusQuery = {}): Promise<ShareSessionsResponse> {
  return requestAdminJson('/api/admin/share-sessions', AdminResultMessages.SHARE_SESSIONS_LOAD_FAILED, query);
}

export async function requestAdminShareLocation(
  token: string,
  query: ShareStatusQuery = {},
): Promise<ShareLocationResponse> {
  return requestAdminJson(
    `/api/admin/share-sessions/${encodeURIComponent(token)}/location`,
    AdminResultMessages.SHARE_LOCATION_LOAD_FAILED,
    query,
  );
}

export async function requestAdminShareRoute(
  token: string,
  query: ShareStatusQuery = {},
): Promise<ShareRouteResponse> {
  return requestAdminJson(
    `/api/admin/share-sessions/${encodeURIComponent(token)}/route`,
    AdminResultMessages.SHARE_ROUTE_LOAD_FAILED,
    query,
  );
}
