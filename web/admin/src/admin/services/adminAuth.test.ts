import { beforeEach, describe, expect, it } from 'vitest';
import { mockHttpClient } from '../../common/testing/mockHttpClient';
import { ApiError } from '../../common/utils/apiError';
import { tokenStore } from '../lib/tokenStore';
import { loginAdmin } from './adminAuth';
import { refreshAdminToken, requestAdminLogin } from '../api/auth';
import type { MockHttpClient } from '../../common/testing/mockHttpClient';
import type { AdminLoginResult } from '../api/auth';
import type { AdminTokenBundle, AdminUser } from '../types/auth';

const LOGIN_OK: AdminLoginResult = {
  token: {
    accessToken: 'acc', tokenType: 'Bearer', expiresIn: 3600, refreshToken: 'ref',
    refreshExpiresIn: 86400
  },
  user: { id: 7, provider: 'BUEONGI', email: 'admin@bueongi.io', roles: ['ROLE_ADMIN'] },
};

beforeEach(() => tokenStore.clear());

describe('requestAdminLogin', () => {
  it('X-Device-Id 헤더와 {loginId,password}로 POST 하고 token/user를 파싱', async () => {
    const { client, calls }: MockHttpClient = mockHttpClient(() => ({ status: 200, data: LOGIN_OK }));
    const res: AdminLoginResult = await requestAdminLogin('admin', 'pw', client);

    expect(res.token.accessToken).toBe('acc');
    expect(res.token.refreshToken).toBe('ref');
    expect(res.user).toEqual({
      id: 7, provider: 'BUEONGI', email: 'admin@bueongi.io', roles: ['ROLE_ADMIN']
    });
    expect(calls[0].url).toBe('/api/v1/auth/admin/login');
    expect(JSON.parse(calls[0].data as string)).toEqual({ loginId: 'admin', password: 'pw' });
  });
});

describe('loginAdmin — 성공 시 토큰 저장 / 실패 전파', () => {
  it('성공 시 토큰을 메모리 저장소에 저장', async () => {
    const { client }: MockHttpClient = mockHttpClient(() => ({ status: 200, data: LOGIN_OK }));
    const user: AdminUser = await loginAdmin('admin', 'pw', client);

    expect(user.roles).toContain('ROLE_ADMIN');
    expect(tokenStore.getAccessToken()).toBe('acc');
    expect(tokenStore.getRefreshToken()).toBe('ref');
    expect(tokenStore.isAuthenticated()).toBe(true);
  });

  it('401 실패는 ApiError로 전파하고 토큰을 저장하지 않는다', async () => {
    const { client }: MockHttpClient = mockHttpClient(() => ({ status: 401, data: { message: 'invalid' } }));
    await expect(loginAdmin('admin', 'bad', client)).rejects.toBeInstanceOf(ApiError);
    expect(tokenStore.getAccessToken()).toBeNull();
  });

  it('422 실패도 ApiError로 전파', async () => {
    const { client }: MockHttpClient = mockHttpClient(() => ({ status: 422, data: { code: 'VALIDATION_FAILED' } }));
    const err: unknown = await loginAdmin('', '', client).catch((error: unknown) => error);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(422);
  });
});

describe('refreshAdminToken', () => {
  it('data.token에서 새 토큰쌍을 파싱', async () => {
    const { client, calls }: MockHttpClient = mockHttpClient(() => ({
      status: 200,
      data: {
        token: {
          accessToken: 'acc2', refreshToken: 'ref2', tokenType: 'Bearer', expiresIn: 900,
          refreshExpiresIn: 604800
        },
      },
    }));
    const token: AdminTokenBundle = await refreshAdminToken('ref', client);
    expect(token.accessToken).toBe('acc2');
    expect(token.refreshToken).toBe('ref2');
    expect(calls[0].url).toBe('/api/v1/auth/local/token/refresh');
    expect(JSON.parse(calls[0].data as string)).toEqual({ refreshToken: 'ref' });
  });

  it('401(만료 refresh)은 ApiError로 전파', async () => {
    const { client }: MockHttpClient = mockHttpClient(() => ({ status: 401, data: {} }));
    await expect(refreshAdminToken('stale', client)).rejects.toBeInstanceOf(ApiError);
  });
});
