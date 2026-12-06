import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { notify } from '../../common/utils/notify';
import { AdminResultMessages } from '../enums/admin';
import { tokenStore } from '../lib/tokenStore';
import type { NavigateFunction } from 'react-router';

export function useAdminSessionExpiry(): void {
  const navigate: NavigateFunction = useNavigate();

  useEffect(() => {
    return tokenStore.onExpired(function autoLogout(): void {
      notify.error(AdminResultMessages.SESSION_EXPIRED);
      void navigate('/admin/login', { replace: true });
    });
  }, [navigate]);
}
