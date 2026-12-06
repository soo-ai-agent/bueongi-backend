import { useCallback } from 'react';
import { useNavigate } from 'react-router';
import { AdminErrorAction } from '../enums/admin';
import { tokenStore } from '../lib/tokenStore';
import { resolveAdminError } from '../services/adminErrorHandler';
import type { NavigateFunction } from 'react-router';
import type { AdminErrorResolution } from '../services/adminErrorHandler';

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
