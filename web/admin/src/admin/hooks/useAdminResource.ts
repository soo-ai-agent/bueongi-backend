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
  // 실패했을 때만 채워진다.
  error?: string;
  reload: () => void;
}

/**
 * 관리자 페이지 공용 데이터 로더 — 각 페이지에 반복되던 fetch 배선(로딩→성공/에러, 취소 무시,
 * 401 세션 종료·로그인 복귀, reload)을 훅으로 승격한다(AdminApiLogs의 기존 패턴 그대로).
 *
 * `load`는 호출부가 useCallback으로 안정화한다 — 매 렌더 새 함수면 useEffect가 무한 반복된다.
 * 401(리프레시까지 실패)은 어디서 나든 세션을 지우고 로그인으로 되돌린다.
 */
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
