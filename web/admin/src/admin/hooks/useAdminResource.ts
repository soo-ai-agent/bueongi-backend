import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { ApiError } from '../../common/utils/apiError';
import { isCanceledRequest } from '../../common/utils/httpClient';
import { tokenStore } from '../lib/tokenStore';
import type { NavigateFunction } from 'react-router';
import { AdminResourceStatus } from '../enums/resourceStatus';

export interface AdminResource<T> {
  data: T;
  status: AdminResourceStatus;
  error?: string;
  reload: () => void;
}

export function useAdminResource<T>(
  load: (signal: AbortSignal) => Promise<T>,
  initial: T,
  fallbackMessage: string,
): AdminResource<T> {
  const navigate: NavigateFunction = useNavigate();
  const [data, setData] = useState<T>(initial);
  const [status, setStatus] = useState<AdminResourceStatus>(AdminResourceStatus.LOADING);
  const [error, setError] = useState<string | undefined>(undefined);
  const [reloadKey, setReloadKey] = useState<number>(0);

  useEffect(() => {
    const controller: AbortController = new AbortController();
    setStatus(AdminResourceStatus.LOADING);
    void load(controller.signal)
      .then((result) => {
        setData(result);
        setStatus(AdminResourceStatus.READY);
      })
      .catch((err: unknown) => {
        if (isCanceledRequest(err)) {
          return;
        }
        if (err instanceof ApiError && err.status === 401) {
          tokenStore.clear();
          void navigate('/admin/login', { replace: true });
          return;
        }
        setError(err instanceof ApiError ? err.userMessage : fallbackMessage);
        setStatus(AdminResourceStatus.ERROR);
      });
    return () => controller.abort();
  }, [load, reloadKey, navigate, fallbackMessage]);

  const reload: () => void = useCallback(() => setReloadKey((key) => key + 1), []);

  return { data, status, error, reload };
}
