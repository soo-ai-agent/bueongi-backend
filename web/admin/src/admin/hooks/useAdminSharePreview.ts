import { useCallback } from 'react';
import { useShareTracking, type ShareTrackingScreen } from '../../share/hooks/useShareTracking';
import { getAdminShareLocation, getAdminShareRoute } from '../services/shareStatus';
import { useAdminErrorHandler } from './useAdminErrorHandler';
import { AdminResultMessages } from '../enums/admin';

/**
 * 관리자 공유 세션 상세 화면의 데이터 — 위치·경로를 **관리자 전용 엔드포인트**로 받는다.
 * 위치 조회가 markViewed 를 하지 않으므로 관리자 열람이 '보호자 시청'으로 집계되지 않고,
 * 경로도 공유 서버 base URL 없이 같은 관리자 오리진에서 받는다.
 *
 * 조회 실패는 관리자 화면 공용 창구(useAdminErrorHandler)로 넘긴다 — 세션 만료(401)는
 * 재시도로 풀리지 않으므로 "일시적으로 끊겼어요" 배너로 덮지 않고 로그인으로 되돌린다.
 */
export function useAdminSharePreview(): ShareTrackingScreen {
  const handleAdminError: (error: unknown, fallbackMessage: string) => string = useAdminErrorHandler();
  // 반환 문구는 쓰지 않는다 — 일시적 실패 안내는 화면(ShareTrackingView)의 재시도 배너가 이미 맡는다.
  const onFetchError: (error: unknown) => void = useCallback(
    (error: unknown) => {
      handleAdminError(error, AdminResultMessages.SHARE_PREVIEW_LOAD_FAILED);
    },
    [handleAdminError],
  );
  return useShareTracking(getAdminShareLocation, getAdminShareRoute, onFetchError);
}
