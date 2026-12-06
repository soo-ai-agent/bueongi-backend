import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import {
  AxiosError, type AxiosAdapter, type AxiosResponse
} from 'axios';
import { ApiError } from '../../common/utils/apiError';
import { tokenStore } from '../lib/tokenStore';

interface AuthMocks {
  refreshAdminToken: Mock;
}

const mocks: AuthMocks = vi.hoisted((): AuthMocks => ({ refreshAdminToken: vi.fn() }));
vi.mock('./auth', () => ({ refreshAdminToken: mocks.refreshAdminToken }));

const STORAGE_KEY: string = 'bueongi_admin_tokens';

interface MemoryStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

function memoryStorage(): MemoryStorage {
  const map: Map<string, string> = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
  };
}

/** 재시도된 요청(_adminRetried)만 200, 그 외 401 — httpClient.admin.test 의 어댑터와 같은 방식. */
function retryAwareAdapter(): AxiosAdapter {
  return async (config) => {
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
}

let storage: ReturnType<typeof memoryStorage>;

beforeEach(() => {
  storage = memoryStorage();
  vi.stubGlobal('sessionStorage', storage);
  mocks.refreshAdminToken.mockReset();
  tokenStore.clear();
});

afterEach(() => vi.unstubAllGlobals());

describe('adminHttpClient — 401 재발급 흐름과 세션 저장소', () => {
  it('재발급에 성공하면 새 토큰쌍이 sessionStorage 에 저장된다', async () => {
    const { adminHttpClient }: typeof import('./adminClient') = await import('./adminClient');
    tokenStore.set({ accessToken: 'acc', refreshToken: 'ref' });
    mocks.refreshAdminToken.mockResolvedValue({ accessToken: 'acc2', refreshToken: 'ref2' });

    const response: AxiosResponse<unknown> = await adminHttpClient.request({
      url: '/api/admin/share-status', method: 'GET', adapter: retryAwareAdapter()
    });

    expect(response.status).toBe(200);
    expect(mocks.refreshAdminToken).toHaveBeenCalledWith('ref');
    expect(tokenStore.getAccessToken()).toBe('acc2');
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!)).toEqual({
      accessToken: 'acc2', refreshToken: 'ref2'
    });
  });

  it('재발급까지 실패하면 메모리와 sessionStorage 를 비우고 만료 구독자에게 알린다', async () => {
    const { adminHttpClient }: typeof import('./adminClient') = await import('./adminClient');
    tokenStore.set({ accessToken: 'acc', refreshToken: 'ref' });
    mocks.refreshAdminToken.mockRejectedValue(new Error('refresh expired'));
    const expiredListener: Mock = vi.fn();
    const unsubscribe: () => void = tokenStore.onExpired(expiredListener);

    const error: unknown = await adminHttpClient
      .request({ url: '/api/admin/share-status', method: 'GET', adapter: retryAwareAdapter() })
      .catch((err: unknown) => err);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(401);
    expect(tokenStore.isAuthenticated()).toBe(false);
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
    expect(expiredListener).toHaveBeenCalledTimes(1);
    unsubscribe();
  });
});
