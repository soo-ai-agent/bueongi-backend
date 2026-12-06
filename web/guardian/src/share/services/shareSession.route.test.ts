import { describe, expect, it } from 'vitest';
import { mockHttpClient } from '../../common/testing/mockHttpClient';
import { getShareRoute } from './shareSession';
import { BASE } from './shareSession.testSupport';
import type { MockHttpClient } from '../../common/testing/mockHttpClient';
import type { ShareRouteResult } from '../types/shareSession';

/** 와이어 마커 한 벌 — 서버 RouteMarker 와 같은 칸(안 쓰는 부가 정보는 null). */
function wireMarker(overrides: Record<string, unknown>): Record<string, unknown> {
  return {
    type: 'cctv', lat: 37.51, lng: 127.01, x: 0, y: 0, name: null, purpose: null,
    camera_count: null, address: null, phone: null,
    ...overrides,
  };
}

function wireRoute(overrides: Record<string, unknown>): Record<string, unknown> {
  return {
    destination: { name: '집', lat: 37.53, lng: 127.03 },
    path: [
      { lat: 37.5, lng: 127.0 },
      { lat: 37.53, lng: 127.03 },
    ],
    markers: [],
    total_distance_m: 1234,
    total_time_s: 900,
    type: 'safe',
    ...overrides,
  };
}

describe('getShareRoute', () => {
  it('route 와이어를 화면 모델(cameraCount 등 camelCase)로 바꾼다', async () => {
    const payload: Record<string, unknown> = {
      expired: false,
      route: wireRoute({
        markers: [wireMarker({ x: 50, y: 50, name: 'CCTV-1', camera_count: 3 })],
      }),
    };
    const { client }: MockHttpClient = mockHttpClient(() => ({ status: 200, data: payload }));
    const res: ShareRouteResult = await getShareRoute('tok', { baseUrl: BASE, httpClient: client });
    expect(res.expired).toBe(false);
    expect(res.route?.destination).toEqual({ name: '집', lat: 37.53, lng: 127.03 });
    expect(res.route?.path).toHaveLength(2);
    expect(res.route?.markers[0]).toMatchObject({ type: 'cctv', cameraCount: 3, name: 'CCTV-1' });
    expect(res.route?.markers[0]).not.toHaveProperty('camera_count');
    expect(res.route?.totalDistanceM).toBe(1234);
    expect(res.route?.totalTimeS).toBe(900);
    expect(res.route?.type).toBe('safe');
  });

  it('마커의 모든 부가 정보(용도·카메라대수·주소·전화)가 보호자 카드까지 보존된다', async () => {
    const payload: Record<string, unknown> = {
      expired: false,
      route: wireRoute({
        markers: [wireMarker({
          x: 50, y: 50, name: 'CCTV-1', purpose: '생활방범', camera_count: 2,
          address: '서울 어딘가', phone: '02-000-0000'
        })],
      }),
    };
    const { client }: MockHttpClient = mockHttpClient(() => ({ status: 200, data: payload }));
    const res: ShareRouteResult = await getShareRoute('tok', { baseUrl: BASE, httpClient: client });
    expect(res.route?.markers[0]).toEqual({
      type: 'cctv', x: 50, y: 50, lat: 37.51, lng: 127.01, name: 'CCTV-1', purpose: '생활방범',
      cameraCount: 2, address: '서울 어딘가', phone: '02-000-0000'
    });
  });

  it('경로 유형을 그대로 표면화한다', async () => {
    const payload: Record<string, unknown> = {
      expired: false,
      route: wireRoute({ type: 'main' }),
    };
    const { client }: MockHttpClient = mockHttpClient(() => ({ status: 200, data: payload }));
    const res: ShareRouteResult = await getShareRoute('tok', { baseUrl: BASE, httpClient: client });
    expect(res.route?.type).toBe('main');
  });

  it('보안등 마커를 그린다', async () => {
    const payload: Record<string, unknown> = {
      expired: false,
      route: wireRoute({ markers: [wireMarker({ type: 'security_lamp' })] }),
    };
    const { client }: MockHttpClient = mockHttpClient(() => ({ status: 200, data: payload }));
    const res: ShareRouteResult = await getShareRoute('tok', { baseUrl: BASE, httpClient: client });
    expect(res.route?.markers[0].type).toBe('security_lamp');
  });

  it('모르는 마커 종류는 그리지 않는다', async () => {
    const payload: Record<string, unknown> = {
      expired: false,
      route: wireRoute({
        markers: [wireMarker({ type: 'drone_station' }), wireMarker({ type: 'bell' })],
      }),
    };
    const { client }: MockHttpClient = mockHttpClient(() => ({ status: 200, data: payload }));
    const res: ShareRouteResult = await getShareRoute('tok', { baseUrl: BASE, httpClient: client });
    expect(res.route?.markers).toHaveLength(1);
    expect(res.route?.markers[0].type).toBe('bell');
  });

  it('route:null(미등록)은 그대로 null 표면화 → 폴링 재시도 대상', async () => {
    const { client }: MockHttpClient = mockHttpClient(() => ({
      status: 200,
      data: { expired: false, route: null },
    }));
    const res: ShareRouteResult = await getShareRoute('tok', { baseUrl: BASE, httpClient: client });
    expect(res.route).toBeNull();
    expect(res.expired).toBe(false);
  });

  it('404는 expired:true + route:null', async () => {
    const { client }: MockHttpClient = mockHttpClient(() => ({ status: 404 }));
    const res: ShareRouteResult = await getShareRoute('tok', { baseUrl: BASE, httpClient: client });
    expect(res).toEqual({ expired: true, route: null });
  });
});
