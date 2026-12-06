import {
  requestAdminShareLocation, requestAdminShareRoute, requestShareSessions, requestShareStatus,
  type ShareStatusQuery
} from '../api/shareStatus';
import type { ShareLocationResponse, ShareRouteResult } from '../../share/types/shareSession';
import { toShareRouteContext } from '../../share/services/shareSession';
import type { ActiveShareSession, ShareStatus } from '../types/shareStatus';
import type { ShareSessionsResponse } from '../types/shareStatus';
import type { ShareRouteResponse } from '../../share/types/shareSession';

/** 활성 위치공유 세션 수. */
export async function getShareStatus(query: ShareStatusQuery = {}): Promise<ShareStatus> {
  return requestShareStatus(query);
}

/** 현재 이동 중(활성)인 위치공유 세션 목록. 세션이 없으면 빈 배열. */
export async function getShareSessions(query: ShareStatusQuery = {}): Promise<ActiveShareSession[]> {
  const response: ShareSessionsResponse = await requestShareSessions(query);
  return response.sessions;
}

/**
 * 관리자 상세 미리보기용 공유 위치 1건. 보호자 조회와 응답 형태는 같지만 markViewed 를 하지 않아
 * 관리자 열람이 '보호자 시청(viewerActive)'으로 집계되지 않는다 — 관리자 화면은 반드시 이쪽을 쓴다.
 */
export async function getAdminShareLocation(
  token: string,
  query: ShareStatusQuery = {},
): Promise<ShareLocationResponse> {
  return requestAdminShareLocation(token, query);
}

/**
 * 관리자 상세 미리보기용 등록 경로. 보호자 조회는 공유 서버 base URL(VITE_SHARE_API_BASE_URL)이
 * 없으면 예외라, 관리자 화면은 같은 관리자 오리진으로 부른다. 화면 모델 변환은 보호자와 같은 함수를 쓴다.
 */
export async function getAdminShareRoute(
  token: string,
  query: ShareStatusQuery = {},
): Promise<ShareRouteResult> {
  const response: ShareRouteResponse = await requestAdminShareRoute(token, query);
  return { expired: response.expired, route: toShareRouteContext(response.route) };
}
