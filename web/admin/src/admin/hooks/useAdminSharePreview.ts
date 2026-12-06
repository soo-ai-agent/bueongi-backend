import { useCallback } from 'react';
import { useShareTracking, type ShareTracking } from '../../share/hooks/useShareTracking';
import { getAdminShareLocation, getAdminShareRoute } from '../services/shareStatus';
import { useAdminErrorHandler } from './useAdminErrorHandler';
import { AdminResultMessages } from '../enums/admin';

export function useAdminSharePreview(): ShareTracking {
  const handleAdminError: (error: unknown, fallbackMessage: string) => string = useAdminErrorHandler();
  const onFetchError: (error: unknown) => void = useCallback(
    (error: unknown) => {
      handleAdminError(error, AdminResultMessages.SHARE_PREVIEW_LOAD_FAILED);
    },
    [handleAdminError],
  );
  return useShareTracking(getAdminShareLocation, getAdminShareRoute, onFetchError);
}
