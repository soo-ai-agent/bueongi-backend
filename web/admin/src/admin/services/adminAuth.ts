import type { AxiosInstance } from 'axios';
import { httpClient } from '../../common/utils/httpClient';
import { ApiError } from '../../common/utils/apiError';
import { tokenStore } from '../lib/tokenStore';
import { requestAdminLogin } from '../api/auth';
import type { AdminUser } from '../types/auth';
import type { AdminLoginResult } from '../api/auth';

/** 로그인 성공 시 토큰을 저장하고 사용자만 돌려준다 — 토큰 보관은 화면이 모른다. */
export async function loginAdmin(
  loginId: string,
  password: string,
  client: AxiosInstance = httpClient,
): Promise<AdminUser> {
  const result: AdminLoginResult = await requestAdminLogin(loginId, password, client);
  tokenStore.set({
    accessToken: result.token.accessToken, refreshToken: result.token.refreshToken
  });
  return result.user;
}

export function resolveLoginErrorMessage(error: unknown, fallbackMessage: string): string {
  return error instanceof ApiError ? error.userMessage : fallbackMessage;
}
