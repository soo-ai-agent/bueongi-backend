import { useCallback } from 'react';
import { useNavigate } from 'react-router';
import { AdminErrorAction } from '../enums/admin';
import { tokenStore } from '../lib/tokenStore';
import { resolveAdminError } from '../services/adminErrorHandler';
import type { NavigateFunction } from 'react-router';
import type { AdminErrorResolution } from '../services/adminErrorHandler';

/**
 * 관리자 화면의 실패 처리 단일 창구. 세션 만료(로그인 이동)·요청 취소(무시)는 여기서 끝내고,
 * 화면에 띄울 문구만 돌려준다. 빈 문자열이면 이미 처리됐다는 뜻이라 화면은 아무것도 하지 않는다.
 */
export function useAdminErrorHandler(): (error: unknown, fallbackMessage: string) => string {
  const navigate: NavigateFunction = useNavigate();

  return useCallback(
    (error: unknown, fallbackMessage: string): string => {
      const resolution: AdminErrorResolution = resolveAdminError(error, fallbackMessage);
      if (resolution.action === AdminErrorAction.SESSION_EXPIRED) {
        tokenStore.clear();
        void navigate('/admin/login', { replace: true });
        return '';
      }
      if (resolution.action === AdminErrorAction.IGNORE) {
        return '';
      }
      return resolution.message;
    },
    [navigate],
  );
}
