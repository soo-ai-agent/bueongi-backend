import { createAdminHttpClient } from '@/common/utils/httpClient.ts';
import { tokenStore } from '../lib/tokenStore';
import { refreshAdminToken } from './auth';
import type { AxiosInstance } from 'axios';
import type { AdminTokenBundle } from '../types/auth';

export const adminHttpClient: AxiosInstance = createAdminHttpClient({
  getAccessToken: () => tokenStore.getAccessToken(),
  getRefreshToken: () => tokenStore.getRefreshToken(),
  refresh: async (refreshToken) => {
    const token: AdminTokenBundle = await refreshAdminToken(refreshToken);
    tokenStore.set({ accessToken: token.accessToken, refreshToken: token.refreshToken });
    return { accessToken: token.accessToken, refreshToken: token.refreshToken };
  },
  onAuthCleared: () => tokenStore.expire(),
});
