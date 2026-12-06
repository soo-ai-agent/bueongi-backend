import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { tokenStore } from '../lib/tokenStore';
import type { ReactElement } from 'react';

export function RequireAdmin({ children }: { children: ReactNode }): ReactElement {
  if (!tokenStore.isAuthenticated()) {
    return <Navigate to="/admin/login" replace />;
  }
  return <>{children}</>;
}
