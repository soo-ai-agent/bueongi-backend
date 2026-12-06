import type { AxiosInstance } from 'axios';
import { httpClient } from '@/common/utils/httpClient.ts';
import type { AdminTokenBundle, AdminUser } from '../types/auth';
import type { AxiosResponse } from 'axios';

export interface AdminLoginResult {
  token: AdminTokenBundle;
  user: AdminUser;
}

interface AdminRefreshResult {
  token: AdminTokenBundle;
}

/** POST /api/v1/auth/admin/login — 비2xx 는 인터셉터가 ApiError 로 던진다. */
export async function requestAdminLogin(
  loginId: string,
  password: string,
  client: AxiosInstance = httpClient,
): Promise<AdminLoginResult> {
  const response: AxiosResponse<AdminLoginResult> = await client.post<AdminLoginResult>(
    '/api/v1/auth/admin/login',
    { loginId, password },
    { errorMessage: '관리자 로그인에 실패했습니다.' },
  );
  return response.data;
}

/** POST /api/v1/auth/local/token/refresh — 만료 access 토큰 갱신. */
export async function refreshAdminToken(
  refreshToken: string,
  client: AxiosInstance = httpClient,
): Promise<AdminTokenBundle> {
  const response: AxiosResponse<AdminRefreshResult> = await client.post<AdminRefreshResult>(
    '/api/v1/auth/local/token/refresh',
    { refreshToken },
    { errorMessage: '세션 갱신에 실패했습니다.' },
  );
  return response.data.token;
}
