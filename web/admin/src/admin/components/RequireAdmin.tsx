import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { tokenStore } from '../lib/tokenStore';
import type { ReactElement } from 'react';

/**
 * 관리자 라우트 가드. 토큰이 없으면 로그인으로 리다이렉트한다.
 * 토큰은 tokenStore 가 sessionStorage 에 미러하므로 새로고침 후에도 같은 탭에서는 세션이 이어진다.
 */
export function RequireAdmin({ children }: { children: ReactNode }): ReactElement {
  if (!tokenStore.isAuthenticated()) {
    return <Navigate to="/admin/login" replace />;
  }
  return <>{children}</>;
}
