import { describe, expect, it, vi, type Mock } from 'vitest';
import { renderToString } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router';
import { useShareTracking, type ShareTracking } from './useShareTracking';
import type { ShareLocationResponse, ShareRouteResult } from '../types/shareSession';

function captureScreen(
  fetchLocation: (token: string) => Promise<ShareLocationResponse>,
  fetchRoute: (token: string) => Promise<ShareRouteResult>,
  onFetchError: (error: unknown) => void,
): ShareTracking {
  let captured: ShareTracking | null = null;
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
    const screen: ShareTracking = captureScreen(() => Promise.reject(boom), NEVER_ROUTE, onFetchError);

    await screen.pollOnce().catch(() => {});

    expect(onFetchError).toHaveBeenCalledWith(boom);
  });

  it('조회가 성공하면 화면에 오류를 넘기지 않는다', async () => {
    const onFetchError: Mock = vi.fn();
    const ok: ShareLocationResponse = {
      lat: 37.5, lng: 127, updated_at: '2026-06-19T09:00:00Z', expired: false, remaining_meters: null,
      remaining_seconds: null, status: 'in_progress'
    };
    const screen: ShareTracking = captureScreen(() => Promise.resolve(ok), NEVER_ROUTE, onFetchError);

    await screen.pollOnce().catch(() => {});

    expect(onFetchError).not.toHaveBeenCalled();
  });
});
