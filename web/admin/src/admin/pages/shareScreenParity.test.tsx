import { describe, expect, it, vi, type Mock } from 'vitest';
import { renderToString } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router';
import { AdminSharePreview } from './AdminSharePreview';
import { GuardianShare } from '../../share/pages/GuardianShare';
import type { ShareTrackingScreen } from '../../share/hooks/useShareTracking';
import type { ShareRouteContext } from '../../share/types/shareSession';
import { RouteMapRouteType, RouteMapPoiType } from '../../common/enums/route';
import { GuardianState } from '../../share/enums/guardian';

/**
 * 보호자 화면과 관리자 미리보기는 **각자의 화면**이지만(조회 경로·집계 정책이 다르다) 겉모습은 같아야 한다.
 * 같은 추적 상태를 두 화면에 넣었을 때 보이는 부분(guardian-share 블록)이 **문자 그대로 동일**한지 못 박는다.
 * 두 화면이 표현을 각자 그리기 시작하면 이 테스트가 깨진다.
 */
const useShareTracking: Mock = vi.hoisted(() => vi.fn());

vi.mock('../../share/hooks/useShareTracking', () => ({ useShareTracking }));

const ROUTE: ShareRouteContext = {
  destination: { name: '집', lat: 37.53, lng: 127.03 },
  path: [
    { lat: 37.5, lng: 127.0 },
    { lat: 37.53, lng: 127.03 },
  ],
  markers: [{ type: RouteMapPoiType.CCTV, x: 50, y: 50, lat: 37.51, lng: 127.01 }],
  totalDistanceM: 1234,
  totalTimeS: 900,
  type: RouteMapRouteType.SAFE,
};

function screen(): ShareTrackingScreen {
  return {
    view: {
      state: GuardianState.LIVE, lat: 37.52, lng: 127.02, updatedAt: '2026-06-19T09:00:00Z',
      remainingMeters: 1234, remainingSeconds: 900, status: 'in_progress'
    },
    now: Date.parse('2026-06-19T09:00:03Z'),
    route: ROUTE,
    routeMapRef: { current: null },
    staleBannerRef: { current: null },
    staleBannerHeight: 0,
    location: { lat: 37.52, lng: 127.02 },
    framing: {
      showRoute: true, origin: ROUTE.path[0], destination: { lat: 37.53, lng: 127.03 },
      path: ROUTE.path, pois: ROUTE.markers, routeType: RouteMapRouteType.SAFE
    },
    destinationName: '집',
    effectiveState: GuardianState.LIVE,
    missedArrivalStopped: false,
    arrivalLikelyStopped: false,
    remainingIsStale: false,
    remainingText: '15분 · 1.2km 남음',
    pollOnce: async () => {},
  };
}

function renderGuardian(): string {
  useShareTracking.mockReturnValue(screen());
  return renderToString(
    <MemoryRouter initialEntries={['/share/tok-xyz']}>
      <Routes>
        <Route path="/share/:token" element={<GuardianShare />} />
      </Routes>
    </MemoryRouter>,
  );
}

function renderAdmin(): string {
  useShareTracking.mockReturnValue(screen());
  return renderToString(
    <MemoryRouter initialEntries={['/admin/share/sessions/tok-xyz']}>
      <Routes>
        <Route path="/admin/share/sessions/:token" element={<AdminSharePreview />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('보호자 화면 ↔ 관리자 미리보기 겉모습', () => {
  it('같은 추적 상태면 보이는 블록이 문자 그대로 같다', () => {
    const guardian: string = renderGuardian();
    const admin: string = renderAdmin();

    // 보호자 화면의 루트가 곧 공유 표현 블록이다 — 관리자 화면은 그 블록을 그대로 품는다.
    expect(guardian).toContain('data-testid="guardian-share"');
    expect(admin).toContain(guardian);
  });

  it('목적지·잔여·마지막 갱신 표기가 두 화면에서 같다', () => {
    const guardian: string = renderGuardian();
    const admin: string = renderAdmin();

    for (const shown of ['집', '15분 · 1.2km 남음', '방금 전', 'guardian-destination',
      'guardian-remaining', 'guardian-updated-at', 'guardian-recenter']) {
      expect(guardian).toContain(shown);
      expect(admin).toContain(shown);
    }
  });

  it('관리자 화면은 보호자 화면에 없는 관리자 껍데기(목록 복귀)만 더 그린다', () => {
    const guardian: string = renderGuardian();
    const admin: string = renderAdmin();

    expect(admin).toContain('admin-share-preview');
    expect(admin).toContain('목록으로');
    expect(guardian).not.toContain('admin-share-preview');
  });
});
