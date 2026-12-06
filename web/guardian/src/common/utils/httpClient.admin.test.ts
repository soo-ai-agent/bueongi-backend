import { describe, expect, it } from 'vitest';
import { AxiosError, type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { ApiError } from './apiError';
import { createAdminHttpClient, type AdminAuthHooks } from './httpClient';
import type { AxiosInstance } from 'axios';

/** 각 요청의 상태 코드를 리스트 순서대로 돌려주는 목 어댑터(마지막 값을 이후 계속 사용). */
interface SequenceAdapter {
  adapter: AxiosAdapter;
  configs: InternalAxiosRequestConfig[];
}

interface CountingAdapter {
  adapter: AxiosAdapter;
  count: () => number;
}

function sequenceAdapter(statuses: number[]): SequenceAdapter {
  const configs: InternalAxiosRequestConfig[] = [];
  let i: number = 0;
  const adapter: AxiosAdapter = async (config) => {
    configs.push(config);
    const status: number = statuses[Math.min(i, statuses.length - 1)];
    i += 1;
    const response: AxiosResponse = {
      data: { status }, status, statusText: String(status), headers: {}, config
    };
    const validate: ((status: number) => boolean) | null | undefined = config.validateStatus;
    if (!validate || validate(status)) {
      return response;
    }
    throw new AxiosError(
      `fail ${status}`,
      AxiosError.ERR_BAD_RESPONSE,
      config,
      undefined,
      response,
    );
  };
  return { adapter, configs };
}

/** 재시도된 요청(_adminRetried)만 200, 그 외 401. single-flight 검증용(요청별 독립 재시도). */
function retryAwareAdapter(): CountingAdapter {
  let calls: number = 0;
  const adapter: AxiosAdapter = async (config) => {
    calls += 1;
    const retried: boolean = '_adminRetried' in config && config._adminRetried === true;
    const status: number = retried ? 200 : 401;
    const response: AxiosResponse = {
      data: { status }, status, statusText: String(status), headers: {}, config
    };
    const validate: ((status: number) => boolean) | null | undefined = config.validateStatus;
    if (!validate || validate(status)) {
      return response;
    }
    throw new AxiosError(
      `fail ${status}`,
      AxiosError.ERR_BAD_RESPONSE,
      config,
      undefined,
      response,
    );
  };
  return { adapter, count: () => calls };
}

function hooks(overrides: Partial<AdminAuthHooks>): AdminAuthHooks {
  return {
    getAccessToken: () => 'old', getRefreshToken: () => 'refresh-1',
    refresh: async () => ({ accessToken: 'new', refreshToken: 'refresh-2' }),
    onAuthCleared: () => {}, ...overrides
  };
}

describe('createAdminHttpClient — Bearer 첨부', () => {
  it('accessToken을 Authorization: Bearer로 자동 첨부', async () => {
    const { adapter, configs }: SequenceAdapter = sequenceAdapter([200]);
    const client: AxiosInstance = createAdminHttpClient(hooks({ getAccessToken: () => 'tok-1' }), { adapter });
    await client.request({ url: '/api/admin/x', method: 'GET' });
    expect(configs[0].headers.get('Authorization')).toBe('Bearer tok-1');
  });

  it('토큰이 없으면 Authorization을 붙이지 않는다', async () => {
    const { adapter, configs }: SequenceAdapter = sequenceAdapter([200]);
    const client: AxiosInstance = createAdminHttpClient(hooks({ getAccessToken: () => null }), { adapter });
    await client.request({ url: '/api/admin/x', method: 'GET' });
    expect(configs[0].headers.get('Authorization')).toBeFalsy();
  });
});

describe('createAdminHttpClient — 401 refresh 재시도', () => {
  it('401이면 refresh 후 원요청을 1회 재시도해 성공한다', async () => {
    const { adapter, configs }: SequenceAdapter = sequenceAdapter([401, 200]);
    let refreshCalls: number = 0;
    let access: string = 'old';
    const client: AxiosInstance = createAdminHttpClient(
      hooks({
        getAccessToken: () => access,
        refresh: async () => {
          refreshCalls += 1;
          access = 'new';
          return { accessToken: 'new', refreshToken: 'refresh-2' };
        },
      }),
      { adapter },
    );

    const res: AxiosResponse<unknown> = await client.request({ url: '/api/admin/x', method: 'GET' });
    expect(res.status).toBe(200);
    expect(refreshCalls).toBe(1);
    expect(configs).toHaveLength(2);
    expect(configs[1].headers.get('Authorization')).toBe('Bearer new');
  });

  it('동시 401 다발에도 refresh는 1번만 호출된다(single-flight)', async () => {
    const { adapter, count }: CountingAdapter = retryAwareAdapter();
    let refreshCalls: number = 0;
    const client: AxiosInstance = createAdminHttpClient(
      hooks({
        refresh: async () => {
          refreshCalls += 1;
          await Promise.resolve();
          return { accessToken: 'new', refreshToken: 'refresh-2' };
        },
      }),
      { adapter },
    );

    const [a, b] = await Promise.all([
      client.request({ url: '/api/admin/a', method: 'GET' }),
      client.request({ url: '/api/admin/b', method: 'GET' }),
    ]);
    expect(a.status).toBe(200);
    expect(b.status).toBe(200);
    expect(refreshCalls).toBe(1);
    expect(count()).toBe(4); // 두 요청 각각 401 + 재시도 200
  });

  it('refresh 실패 시 onAuthCleared 후 401 ApiError를 전파', async () => {
    const { adapter }: SequenceAdapter = sequenceAdapter([401]);
    let cleared: boolean = false;
    const client: AxiosInstance = createAdminHttpClient(
      hooks({
        refresh: async () => {
          throw new Error('refresh boom');
        },
        onAuthCleared: () => {
          cleared = true;
        },
      }),
      { adapter },
    );

    const err: unknown = await client
      .request({ url: '/api/admin/x', method: 'GET' })
      .catch((e: unknown) => e);
    expect(cleared).toBe(true);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(401);
  });

  it('refreshToken이 없으면 refresh 없이 onAuthCleared 후 전파', async () => {
    const { adapter }: SequenceAdapter = sequenceAdapter([401]);
    let cleared: boolean = false;
    let refreshCalls: number = 0;
    const client: AxiosInstance = createAdminHttpClient(
      hooks({
        getRefreshToken: () => null,
        refresh: async () => {
          refreshCalls += 1;
          return { accessToken: 'n', refreshToken: 'n' };
        },
        onAuthCleared: () => {
          cleared = true;
        },
      }),
      { adapter },
    );

    const err: unknown = await client
      .request({ url: '/api/admin/x', method: 'GET' })
      .catch((e: unknown) => e);
    expect(refreshCalls).toBe(0);
    expect(cleared).toBe(true);
    expect(err).toBeInstanceOf(ApiError);
  });

  it('401이 아닌 비2xx는 refresh 없이 ApiError로 매핑', async () => {
    const { adapter }: SequenceAdapter = sequenceAdapter([500]);
    let refreshCalls: number = 0;
    const client: AxiosInstance = createAdminHttpClient(
      hooks({
        refresh: async () => {
          refreshCalls += 1;
          return { accessToken: 'n', refreshToken: 'n' };
        },
      }),
      { adapter },
    );

    const err: unknown = await client
      .request({ url: '/api/admin/x', method: 'GET', errorMessage: 'X 실패' })
      .catch((e: unknown) => e);
    expect(refreshCalls).toBe(0);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(500);
  });
});
