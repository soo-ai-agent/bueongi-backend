import { describe, expect, it } from 'vitest';
import { mockHttpClient } from '../../common/testing/mockHttpClient';
import { ApiError } from '../../common/utils/apiError';
import { SafetySpotFillMessages } from '../enums/safetySpotFill';
import {
  fillSafetySpots, findFillInputProblem, getSafetySpotFills, toFillParams, type SafetySpotFillInput
} from './safetySpotFill';
import type { SafetySpotFillStatus } from '../types/safetySpotFill';
import type { MockHttpClient } from '../../common/testing/mockHttpClient';
import { SafetySpotType } from '../enums/safetySpot';

const SECURITY_LAMP: SafetySpotFillStatus = {
  type: SafetySpotType.SECURITY_LAMP, label: '보안등', enabled: true, nationwideOnly: false, fills: [],
};
const POLICE: SafetySpotFillStatus = {
  type: SafetySpotType.POLICE, label: '치안시설', enabled: true, nationwideOnly: true, fills: [],
};

function input(overrides: Partial<SafetySpotFillInput> = {}): SafetySpotFillInput {
  return { status: SECURITY_LAMP, scopeInput: '', maxCalls: 1, restart: false, ...overrides };
}

describe('getSafetySpotFills', () => {
  it('GET /api/admin/safety-spot-fills 응답을 그대로 준다', async () => {
    const { client, calls }: MockHttpClient = mockHttpClient(() => ({ status: 200, data: [POLICE] }));

    const statuses: SafetySpotFillStatus[] = await getSafetySpotFills({ httpClient: client });

    expect(calls[0].url).toBe('/api/admin/safety-spot-fills');
    expect(calls[0].method).toBe('get');
    expect(statuses).toEqual([POLICE]);
  });
});

describe('toFillParams', () => {
  it('범위를 비우면 전국으로 보낸다', () => {
    expect(toFillParams(input({ scopeInput: '  ' })).scope).toBe('nationwide');
  });

  it('자치단체 코드는 앞뒤 공백을 떼고 그대로 보낸다', () => {
    expect(toFillParams(input({ scopeInput: ' 3860000 ' })).scope).toBe('3860000');
  });

  it('전국만 받는 종류는 적힌 범위를 버린다', () => {
    expect(toFillParams(input({ status: POLICE, scopeInput: '3860000' })).scope).toBe('nationwide');
  });
});

describe('findFillInputProblem', () => {
  it('보낼 수 있는 입력이면 빈 문자열이다', () => {
    expect(findFillInputProblem(input({ scopeInput: '3860000', maxCalls: 100 }))).toBe('');
    expect(findFillInputProblem(input({ status: POLICE, scopeInput: '아무거나' }))).toBe('');
  });

  it('인증키가 없는 종류는 막는다', () => {
    const disabled: SafetySpotFillStatus = { ...SECURITY_LAMP, enabled: false };
    expect(findFillInputProblem(input({ status: disabled }))).toBe(SafetySpotFillMessages.SOURCE_DISABLED);
  });

  it('7자리 숫자가 아닌 자치단체 코드는 막는다', () => {
    expect(findFillInputProblem(input({ scopeInput: '386' }))).toBe(SafetySpotFillMessages.INVALID_SCOPE);
  });

  it.each([0, 101, 1.5, Number.NaN])('횟수 %s 는 막는다', (maxCalls) => {
    expect(findFillInputProblem(input({ maxCalls }))).toBe(SafetySpotFillMessages.INVALID_MAX_CALLS);
  });
});

describe('fillSafetySpots', () => {
  it('POST /api/admin/safety-spots/{type}/fill 에 범위, 횟수, 다시 받기를 쿼리로 보낸다', async () => {
    const { client, calls }: MockHttpClient = mockHttpClient(() => ({ status: 200, data: { saved: 1553 } }));

    await fillSafetySpots(input({ scopeInput: '3860000', maxCalls: 2, restart: true }), { httpClient: client });

    expect(calls[0].url).toBe('/api/admin/safety-spots/security_lamp/fill');
    expect(calls[0].method).toBe('post');
    expect(calls[0].params).toEqual({ scope: '3860000', maxCalls: 2, restart: true });
  });

  it('비2xx 는 백엔드 detail 을 담은 ApiError 로 던진다', async () => {
    const { client }: MockHttpClient = mockHttpClient(() => ({
      status: 503, data: { code: 'FILL_SOURCE_DISABLED', detail: '외부 API 인증키가 서버에 설정되지 않아 받을 수 없습니다.' },
    }));

    const error: unknown = await fillSafetySpots(input(), { httpClient: client }).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).detail).toContain('인증키');
  });
});
