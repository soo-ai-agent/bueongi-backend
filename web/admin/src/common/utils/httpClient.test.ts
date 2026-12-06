import { describe, it, expect } from 'vitest';
import { CanceledError, type AxiosAdapter, type AxiosResponse } from 'axios';
import { ApiError } from './apiError';
import { httpClient, isCanceledRequest } from './httpClient';
import { mockHttpClient } from '../testing/mockHttpClient';
import type { MockHttpClient } from '../testing/mockHttpClient';

describe('isCanceledRequest — 취소 판별(로깅 무시용)', () => {
  it('axios 취소(CanceledError)는 취소로 본다', () => {
    expect(isCanceledRequest(new CanceledError('canceled'))).toBe(true);
  });

  it('네이티브 취소(DOMException AbortError)도 취소로 본다', () => {
    expect(isCanceledRequest(new DOMException('aborted', 'AbortError'))).toBe(true);
  });

  it('실에러(일반 Error·ApiError)는 취소가 아니다 → 계속 로깅', () => {
    expect(isCanceledRequest(new Error('boom'))).toBe(false);
    expect(isCanceledRequest(new ApiError('x', { status: 500, userMessage: 'y' }))).toBe(false);
    expect(isCanceledRequest(null)).toBe(false);
    expect(isCanceledRequest(new DOMException('other', 'NotFoundError'))).toBe(false);
  });
});

async function requestWithStatus(
  status: number,
  data: unknown,
  errorMessage: string = 'X 실패',
): Promise<unknown> {
  const { client }: MockHttpClient = mockHttpClient(() => ({ status, data }));
  return client.request({ url: '/api/x', method: 'GET', errorMessage }).catch((e: unknown) => e);
}

describe('httpClient 인터셉터 — 비2xx → ApiError 매핑', () => {
  it('2xx 응답은 그대로 통과한다', async () => {
    const { client }: MockHttpClient = mockHttpClient(() => ({ status: 200, data: { ok: true } }));
    const res: AxiosResponse<unknown> = await client.request({ url: '/api/x', method: 'GET' });
    expect(res.status).toBe(200);
    expect(res.data).toEqual({ ok: true });
  });

  it.each([422, 401, 403, 404, 409, 500])(
    '%s 응답은 status를 보존한 ApiError로 매핑한다',
    async (status) => {
      const err: unknown = await requestWithStatus(status, { title: 't', detail: 'd' });
      expect(err).toBeInstanceOf(ApiError);
      expect((err as ApiError).status).toBe(status);
    },
  );

  it('RFC7807 code를 뽑아 표준 사용자 메시지로 매핑한다', async () => {
    const err: unknown = await requestWithStatus(422, { code: 'ORIGIN_REQUIRED', detail: 'x' });
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).code).toBe('ORIGIN_REQUIRED');
    expect((err as ApiError).userMessage).toBe('현재 위치를 확인한 뒤 다시 시도해 주세요.');
    expect((err as ApiError).message).toContain('X 실패: 422');
  });

  it('알 수 없는/빈 본문은 폴백 메시지를 사용자 메시지로 쓴다', async () => {
    const err: unknown = await requestWithStatus(500, 'boom', 'Y 실패');
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).userMessage).toBe('Y 실패');
    expect((err as ApiError).message).toBe('Y 실패: 500');
  });

  it('validateStatus:()=>true면 비2xx도 값으로 resolve된다(서비스가 상태를 직접 분기)', async () => {
    const { client }: MockHttpClient = mockHttpClient(() => ({ status: 404, data: { expired: true } }));
    const res: AxiosResponse<unknown> = await client.request({
      url: '/share/x', method: 'GET', validateStatus: () => true
    });
    expect(res.status).toBe(404);
    expect(res.data).toEqual({ expired: true });
  });

  it('네트워크 오류(응답 없음)는 ApiError로 감싸지 않고 원본을 보존한다', async () => {
    const { client }: MockHttpClient = mockHttpClient(() => {
      throw new Error('network down');
    });
    const err: unknown = await client
      .request({ url: '/api/x', method: 'GET' })
      .catch((e: unknown) => e);
    expect(err).not.toBeInstanceOf(ApiError);
    expect((err as Error).message).toContain('network down');
  });
});

describe('httpClient — 익명 client-id 부착', () => {
  it('앱 공용 httpClient 요청에 X-Client-Id 헤더를 부착한다', async () => {
    let captured: unknown;
    const adapter: AxiosAdapter = async (config) => {
      captured = config.headers.get('X-Client-Id');
      const response: AxiosResponse = {
        data: {}, status: 200, statusText: 'OK', headers: {}, config
      };
      return response;
    };
    await httpClient.request({ url: '/api/x', method: 'GET', adapter });
    expect(captured).toBeTruthy();
  });
});
