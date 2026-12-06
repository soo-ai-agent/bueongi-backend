import { createAdminHttpClient } from '@/common/utils/httpClient.ts';
import { tokenStore } from '../lib/tokenStore';
import { refreshAdminToken } from './auth';
import type { AxiosInstance } from 'axios';
import type { AdminTokenBundle } from '../types/auth';

/**
 * 관리자 백엔드(/api/admin/*) 전용 axios 인스턴스.
 * Bearer 자동 첨부 + 401 시 refresh 1회(single-flight) 재시도를 tokenStore·refresh 서비스에 배선한다.
 * 일반 앱 httpClient와 분리돼 사용자앱 요청에는 영향이 없다.
 */
export const adminHttpClient: AxiosInstance = createAdminHttpClient({
  getAccessToken: () => tokenStore.getAccessToken(),
  getRefreshToken: () => tokenStore.getRefreshToken(),
  refresh: async (refreshToken) => {
    const token: AdminTokenBundle = await refreshAdminToken(refreshToken);
    tokenStore.set({ accessToken: token.accessToken, refreshToken: token.refreshToken });
    return { accessToken: token.accessToken, refreshToken: token.refreshToken };
  },
  // 세션이 끝났다는 유일한 신호 자리 — expire() 가 토큰을 비우고 자동 로그아웃 구독자에게 알린다.
  onAuthCleared: () => tokenStore.expire(),
});
