import { describe, expect, it, vi, type Mock } from 'vitest';
import { renderToString } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router';
import { useShareTracking, type ShareTrackingScreen } from './useShareTracking';
import type { ShareLocationResponse, ShareRouteResult } from '../types/shareSession';

/**
 * SSR 렌더는 useEffect(폴링)를 돌리지 않으므로, 훅이 돌려준 pollOnce 를 직접 불러 실패 경로만 본다.
 * 화면이 조회 실패를 가로챌 수 있어야(onFetchError) 관리자 미리보기가 세션 만료를
 * "일시적으로 끊겼어요" 배너로 덮지 않고 로그인으로 되돌릴 수 있다.
 */
function captureScreen(
  fetchLocation: (token: string) => Promise<ShareLocationResponse>,
  fetchRoute: (token: string) => Promise<ShareRouteResult>,
  onFetchError: (error: unknown) => void,
): ShareTrackingScreen {
  let captured: ShareTrackingScreen | null = null;
  function Probe(): null {
    captured = useShareTracking(fetchLocation, fetchRoute, onFetchError);
    return null;
  }
  renderToString(
    <MemoryRouter initialEntries={['/share/tok-1']}>
      <Routes>
        <Route path="/share/:token" element={<Probe />} />
      </Routes>
    </MemoryRouter>,
  );
  if (captured === null) {
    throw new Error('훅 상태를 잡지 못했다');
  }
  return captured;
}

const NEVER_ROUTE = (): Promise<ShareRouteResult> => Promise.resolve<ShareRouteResult>({ expired: false, route: null });

describe('useShareTracking 조회 실패', () => {
  it('위치 조회가 실패하면 원본 오류를 화면에 넘긴다', async () => {
    const boom: Error = new Error('401');
    const onFetchError: Mock = vi.fn();
    const screen: ShareTrackingScreen = captureScreen(() => Promise.reject(boom), NEVER_ROUTE, onFetchError);

    await screen.pollOnce().catch(() => {});

    expect(onFetchError).toHaveBeenCalledWith(boom);
  });

  it('조회가 성공하면 화면에 오류를 넘기지 않는다', async () => {
    const onFetchError: Mock = vi.fn();
    const ok: ShareLocationResponse = {
      lat: 37.5, lng: 127, updated_at: '2026-06-19T09:00:00Z', expired: false, remaining_meters: null,
      remaining_seconds: null, status: 'in_progress'
    };
    const screen: ShareTrackingScreen = captureScreen(() => Promise.resolve(ok), NEVER_ROUTE, onFetchError);

    await screen.pollOnce().catch(() => {});

    expect(onFetchError).not.toHaveBeenCalled();
  });
});
