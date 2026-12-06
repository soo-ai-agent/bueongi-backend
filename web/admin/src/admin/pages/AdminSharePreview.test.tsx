import { afterEach, describe, expect, it, vi, type Mock } from 'vitest';
import { renderToString } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router';
import { AdminSharePreview } from './AdminSharePreview';
import { getAdminShareLocation, getAdminShareRoute } from '../services/shareStatus';
import { ApiError } from '../../common/utils/apiError';
import { tokenStore } from '../lib/tokenStore';
import type { ShareTrackingScreen } from '../../share/hooks/useShareTracking';
import { RouteMapRouteType } from '../../common/enums/route';
import { GuardianState } from '../../share/enums/guardian';

const useShareTracking: Mock = vi.hoisted(() => vi.fn());

vi.mock('../../share/hooks/useShareTracking', () => ({ useShareTracking }));

/** 훅이 폴링을 실제로 돌리지 않도록, 화면이 그릴 수 있는 최소 상태만 돌려준다. */
function stubScreen(): ShareTrackingScreen {
  return {
    view: {
      state: GuardianState.LOADING, lat: null, lng: null, updatedAt: null, remainingMeters: null,
      remainingSeconds: null, status: 'in_progress'
    },
    now: 0,
    route: null,
    routeMapRef: { current: null },
    staleBannerRef: { current: null },
    staleBannerHeight: 0,
    location: null,
    framing: {
      showRoute: false, origin: null, destination: null, path: undefined, pois: [],
      routeType: RouteMapRouteType.SAFE
    },
    destinationName: null,
    effectiveState: GuardianState.LOADING,
    missedArrivalStopped: false,
    arrivalLikelyStopped: false,
    remainingIsStale: false,
    remainingText: null,
    pollOnce: async () => {},
  };
}

function render(): string {
  useShareTracking.mockReturnValue(stubScreen());
  return renderToString(
    <MemoryRouter initialEntries={['/admin/share/sessions/tok-xyz']}>
      <Routes>
        <Route path="/admin/share/sessions/:token" element={<AdminSharePreview />} />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(() => {
  useShareTracking.mockReset();
  tokenStore.clear();
});

describe('AdminSharePreview', () => {
  it('보호자 화면과 같은 표현(ShareTrackingView)을 앱 내에서 렌더한다', () => {
    const html: string = render();
    expect(html).toContain('admin-share-preview');
    expect(html).toContain('guardian-share');
    expect(html).toContain('guardian-loading');
    expect(html).toContain('실시간 위치 공유');
  });

  it('목록으로 돌아가는 앱 내 링크(/admin/share)를 제공한다', () => {
    const html: string = render();
    expect(html).toContain('목록으로');
    expect(html).toContain('href="/admin/share"');
  });

  /**
   * 관리자 열람이 '보호자 시청'으로 집계되면 앱에 "부엉이 동행 중"이 뜬다 → 위치는 관리자 조회여야 한다.
   * 경로는 공유 서버 base URL(VITE_SHARE_API_BASE_URL) 없이 관리자 오리진에서 받아야
   * 목적지·경로선·잔여 표기가 보호자 화면과 같아진다.
   */
  it('위치·경로 조회를 모두 관리자 전용 함수로 넘긴다', () => {
    render();
    const [fetchLocation, fetchRoute] = useShareTracking.mock.calls[0];
    expect(fetchLocation).toBe(getAdminShareLocation);
    expect(fetchRoute).toBe(getAdminShareRoute);
  });

  /**
   * 회귀 가드(화면이 통째로 비던 증상): 관리자 세션이 만료되면 위치·경로 조회가 401을 맞는데,
   * 추적 훅은 모든 실패를 "일시적 끊김"으로만 다뤄 지도·마커·경로·잔여가 전부 빈 채
   * "연결이 일시적으로 끊겼어요"만 남았다. 401은 재시도로 풀리지 않으므로 세션을 정리해
   * 로그인으로 되돌려야 한다(관리자 다른 화면과 같은 규칙).
   */
  it('401(세션 만료)은 조용한 빈 화면으로 두지 않고 세션을 정리한다', () => {
    tokenStore.set({ accessToken: 'a', refreshToken: 'r' });
    render();
    const onFetchError: (error: unknown) => void = useShareTracking.mock.calls[0][2] as (error: unknown) => void;

    onFetchError(
      new ApiError('unauthorized', { status: 401, userMessage: '세션이 만료되었습니다.' }),
    );

    expect(tokenStore.isAuthenticated()).toBe(false);
  });

  it('일시적 실패(500)는 세션을 지우지 않는다 — 재시도 배너로 충분하다', () => {
    tokenStore.set({ accessToken: 'a', refreshToken: 'r' });
    render();
    const onFetchError: (error: unknown) => void = useShareTracking.mock.calls[0][2] as (error: unknown) => void;

    onFetchError(new ApiError('boom', { status: 500, userMessage: '서버 오류' }));

    expect(tokenStore.isAuthenticated()).toBe(true);
  });
});
