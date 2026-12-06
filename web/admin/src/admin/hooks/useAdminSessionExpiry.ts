import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { notify } from '../../common/utils/notify';
import { AdminResultMessages } from '../enums/admin';
import { tokenStore } from '../lib/tokenStore';
import type { NavigateFunction } from 'react-router';

/**
 * 세션 만료 자동 로그아웃 — 어떤 요청에서든 adminClient 가 재발급까지 실패해 토큰을 비우는 순간
 * 알림을 띄우고 로그인 화면으로 보낸다. 화면마다 401 을 다루지 않아도 되는 한 곳 배선이다.
 */
export function useAdminSessionExpiry(): void {
  const navigate: NavigateFunction = useNavigate();

  useEffect(() => {
    return tokenStore.onExpired(function autoLogout(): void {
      notify.error(AdminResultMessages.SESSION_EXPIRED);
      void navigate('/admin/login', { replace: true });
    });
  }, [navigate]);
}
