import { useCallback, useState } from 'react';
import { ApiError } from '../../common/utils/apiError';
import { SafetySpotFillMessages } from '../enums/safetySpotFill';
import {
  fillSafetySpots, findFillInputProblem, getSafetySpotFills, MIN_MAX_CALLS, type SafetySpotFillInput
} from '../services/safetySpotFill';
import { useAdminErrorHandler } from './useAdminErrorHandler';
import { useAdminResource } from './useAdminResource';
import type { SafetySpotFillResult, SafetySpotFillStatus } from '../types/safetySpotFill';
import type { AdminResource } from './useAdminResource';
import type { AdminResourceStatus } from '../enums/resourceStatus';

const EMPTY_STATUSES: SafetySpotFillStatus[] = [];

export interface SafetySpotFills {
  statuses: SafetySpotFillStatus[];
  status: AdminResourceStatus;
  // 목록을 못 불러왔을 때만 채워진다.
  error?: string;
  reload: () => void;
  /** 고른 종류. 목록이 오기 전에는 null — 실행 폼을 그리지 않는다. */
  selected: SafetySpotFillStatus | null;
  selectType: (type: string) => void;
  scopeInput: string;
  setScopeInput: (scope: string) => void;
  maxCalls: number;
  setMaxCalls: (maxCalls: number) => void;
  restart: boolean;
  setRestart: (restart: boolean) => void;
  running: boolean;
  /** 마지막 실행의 결과. 실행 전이거나 실패했으면 null. */
  result: SafetySpotFillResult | null;
  // 실행이 실패했을 때만 채워진다.
  runError?: string;
  startFill: () => Promise<void>;
}

function loadFills(signal: AbortSignal): Promise<SafetySpotFillStatus[]> {
  return getSafetySpotFills({ signal });
}

function findSelected(statuses: SafetySpotFillStatus[], type: string): SafetySpotFillStatus | null {
  for (const status of statuses) {
    if (status.type === type) {
      return status;
    }
  }
  return statuses.length > 0 ? statuses[0] : null;
}

export function useSafetySpotFills(): SafetySpotFills {
  const resource: AdminResource<SafetySpotFillStatus[]> = useAdminResource(loadFills, EMPTY_STATUSES, SafetySpotFillMessages.LIST_LOAD_FAILED);
  const handleAdminError: (error: unknown, fallbackMessage: string) => string = useAdminErrorHandler();
  const [type, setType] = useState<string>('');
  const [scopeInput, setScopeInput] = useState<string>('');
  const [maxCalls, setMaxCalls] = useState<number>(MIN_MAX_CALLS);
  const [restart, setRestart] = useState<boolean>(false);
  const [running, setRunning] = useState<boolean>(false);
  const [result, setResult] = useState<SafetySpotFillResult | null>(null);
  const [runError, setRunError] = useState<string | undefined>(undefined);

  const selected: SafetySpotFillStatus | null = findSelected(resource.data, type);
  const reload: () => void = resource.reload;

  // 결과와 실패 문구는 고른 종류의 것이라, 종류를 바꾸면 함께 지운다.
  const selectType: (next: string) => void = useCallback(function chooseType(next: string): void {
    setType(next);
    setResult(null);
    setRunError(undefined);
  }, []);

  const startFill: () => Promise<void> = useCallback(
    async function runFill(): Promise<void> {
      if (selected === null || running) {
        return;
      }
      const input: SafetySpotFillInput = { status: selected, scopeInput, maxCalls, restart };
      const problem: string = findFillInputProblem(input);
      setResult(null);
      if (problem !== '') {
        setRunError(problem);
        return;
      }
      setRunError(undefined);
      setRunning(true);
      try {
        setResult(await fillSafetySpots(input));
      } catch (error) {
        const message: string = handleAdminError(error, SafetySpotFillMessages.FILL_FAILED);
        if (message !== '') {
          // 백엔드 detail 이 원인(인증키 없음, 자치단체 못 찾음 등)을 말해 주므로 그것을 먼저 보여 준다.
          setRunError(error instanceof ApiError && error.detail ? error.detail : message);
        }
      } finally {
        setRunning(false);
        // 실패해도 그 앞 쪽까지는 저장되므로 진행 위치를 다시 읽는다.
        reload();
      }
    },
    [selected, running, scopeInput, maxCalls, restart, handleAdminError, reload],
  );

  return {
    statuses: resource.data, status: resource.status, error: resource.error, reload,
    selected, selectType, scopeInput, setScopeInput, maxCalls, setMaxCalls,
    restart, setRestart, running, result, runError, startFill,
  };
}
