import { requestSafetySpotFill, requestSafetySpotFills } from '../api/safetySpotFill';
import { SafetySpotFillMessages } from '../enums/safetySpotFill';
import type { SafetySpotStatusQuery } from '../api/safetySpotStatus';
import type { SafetySpotFillParams, SafetySpotFillResult, SafetySpotFillStatus } from '../types/safetySpotFill';

export const NATIONWIDE_SCOPE: string = 'nationwide';

export const MIN_MAX_CALLS: number = 1;

// 백엔드 SafetySpotFillService.MAX_CALLS_LIMIT 과 같은 값.
export const MAX_MAX_CALLS: number = 100;

const MUNICIPALITY_CODE: RegExp = /^\d{7}$/;

export interface SafetySpotFillInput {
  status: SafetySpotFillStatus;
  /** 화면에 적은 범위. 비우면 전국이다. */
  scopeInput: string;
  maxCalls: number;
  restart: boolean;
}

export async function getSafetySpotFills(query: SafetySpotStatusQuery = {}): Promise<SafetySpotFillStatus[]> {
  return requestSafetySpotFills(query);
}

/** 보낼 수 없는 입력이면 그 이유를, 보낼 수 있으면 빈 문자열을 준다. */
export function findFillInputProblem(input: SafetySpotFillInput): string {
  if (!input.status.enabled) {
    return SafetySpotFillMessages.SOURCE_DISABLED;
  }
  if (!Number.isInteger(input.maxCalls) || input.maxCalls < MIN_MAX_CALLS || input.maxCalls > MAX_MAX_CALLS) {
    return SafetySpotFillMessages.INVALID_MAX_CALLS;
  }
  const scope: string = input.scopeInput.trim();
  if (!input.status.nationwideOnly && scope !== '' && !MUNICIPALITY_CODE.test(scope)) {
    return SafetySpotFillMessages.INVALID_SCOPE;
  }
  return '';
}

/** 전국만 받는 종류는 적힌 범위를 버린다 — 백엔드가 400 으로 거절하기 때문이다. */
export function toFillParams(input: SafetySpotFillInput): SafetySpotFillParams {
  const scope: string = input.scopeInput.trim();
  const useNationwide: boolean = input.status.nationwideOnly || scope === '';
  return {
    type: input.status.type,
    scope: useNationwide ? NATIONWIDE_SCOPE : scope,
    maxCalls: input.maxCalls,
    restart: input.restart,
  };
}

export async function fillSafetySpots(
  input: SafetySpotFillInput,
  query: SafetySpotStatusQuery = {},
): Promise<SafetySpotFillResult> {
  return requestSafetySpotFill(toFillParams(input), query);
}
