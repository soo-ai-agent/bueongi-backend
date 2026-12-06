import {
  requestAdminShareLocation, requestAdminShareRoute, requestShareSessions, requestShareStatus,
  type ShareStatusQuery
} from '../api/shareStatus';
import type { ShareLocationResponse, ShareRouteResult } from '../../share/types/shareSession';
import { toShareRouteContext } from '../../share/services/shareSession';
import type { ActiveShareSession, ShareStatus } from '../types/shareStatus';
import type { ShareSessionsResponse } from '../types/shareStatus';
import type { ShareRouteResponse } from '../../share/types/shareSession';

export async function getShareStatus(query: ShareStatusQuery = {}): Promise<ShareStatus> {
  return requestShareStatus(query);
}

export async function getShareSessions(query: ShareStatusQuery = {}): Promise<ActiveShareSession[]> {
  const response: ShareSessionsResponse = await requestShareSessions(query);
  return response.sessions;
}

export async function getAdminShareLocation(
  token: string,
  query: ShareStatusQuery = {},
): Promise<ShareLocationResponse> {
  return requestAdminShareLocation(token, query);
}

export async function getAdminShareRoute(
  token: string,
  query: ShareStatusQuery = {},
): Promise<ShareRouteResult> {
  const response: ShareRouteResponse = await requestAdminShareRoute(token, query);
  return { expired: response.expired, route: toShareRouteContext(response.route) };
}
