import type { AxiosInstance } from 'axios';
import { adminHttpClient } from './adminClient';
import { AdminResultMessages } from '../enums/admin';
import type { ShareStatus, ShareSessionsResponse } from '../types/shareStatus';
import type { ShareLocationResponse, ShareRouteResponse } from '../../share/types/shareSession';
import type { AxiosResponse } from 'axios';

export interface ShareStatusQuery {
  /** 주입 가능한 axios 클라이언트(테스트는 목 어댑터 인스턴스를 주입). 기본은 adminHttpClient. */
  httpClient?: AxiosInstance;
  signal?: AbortSignal; // 취소할 화면만 넘김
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

/** 활성 위치공유 세션 수. 응답은 DTO 와 1:1 이다. */
export async function requestShareStatus(query: ShareStatusQuery = {}): Promise<ShareStatus> {
  return requestAdminJson('/api/admin/share-status', AdminResultMessages.SHARE_STATUS_LOAD_FAILED, query);
}

/** 활성 세션 목록. 응답은 DTO 와 1:1 이다. */
export async function requestShareSessions(query: ShareStatusQuery = {}): Promise<ShareSessionsResponse> {
  return requestAdminJson('/api/admin/share-sessions', AdminResultMessages.SHARE_SESSIONS_LOAD_FAILED, query);
}

/** 관리자 미리보기용 공유 위치 1건(markViewed 없음). 응답은 보호자 조회와 같은 DTO 다. */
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

/** 관리자 상세 미리보기용 등록 경로. 응답은 보호자 조회와 같은 DTO 다. */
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
