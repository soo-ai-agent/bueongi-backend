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
  error?: string;
  reload: () => void;
  selected: SafetySpotFillStatus | null;
  selectType: (type: string) => void;
  scopeInput: string;
  setScopeInput: (scope: string) => void;
  maxCalls: number;
  setMaxCalls: (maxCalls: number) => void;
  restart: boolean;
  setRestart: (restart: boolean) => void;
  running: boolean;
  result: SafetySpotFillResult | null;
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
          setRunError(error instanceof ApiError && error.detail ? error.detail : message);
        }
      } finally {
        setRunning(false);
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
