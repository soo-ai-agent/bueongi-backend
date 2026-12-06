import { describe, expect, it } from 'vitest';
import { mockHttpClient } from '../../common/testing/mockHttpClient';
import { ApiError } from '../../common/utils/apiError';
import {
  getAdminShareLocation, getAdminShareRoute, getShareSessions, getShareStatus
} from './shareStatus';
import type { MockHttpClient } from '../../common/testing/mockHttpClient';
import type { ActiveShareSession, ShareStatus } from '../types/shareStatus';
import type { ShareLocationResponse, ShareRouteResult } from '../../share/types/shareSession';

describe('getShareStatus', () => {
  it('/api/admin/share-status를 GET하고 응답을 그대로 돌려준다', async () => {
    const { client, calls }: MockHttpClient = mockHttpClient(() => ({ status: 200, data: { activeSessions: 7 } }));
    const result: ShareStatus = await getShareStatus({ httpClient: client });

    expect(calls[0].url).toBe('/api/admin/share-status');
    expect(calls[0].method).toBe('get');
    expect(result).toEqual({ activeSessions: 7 });
  });

  it('비2xx는 ApiError로 전파', async () => {
    const { client }: MockHttpClient = mockHttpClient(() => ({ status: 500, data: {} }));
    await expect(getShareStatus({ httpClient: client })).rejects.toBeInstanceOf(ApiError);
  });
});

describe('getShareSessions', () => {
  it('/api/admin/share-sessions를 GET하고 세션 배열을 벗겨 돌려준다', async () => {
    const { client, calls }: MockHttpClient = mockHttpClient(() => ({
      status: 200,
      data: {
        sessions: [
          {
            token: 'tok-1',
            shareUrl: 'https://ex/share/tok-1',
            lat: 37.5,
            lng: 127.0,
            updatedAtMs: 1720000000000,
            ttlSeconds: 600,
            viewerActive: true,
          },
        ],
      },
    }));

    const result: ActiveShareSession[] = await getShareSessions({ httpClient: client });

    expect(calls[0].url).toBe('/api/admin/share-sessions');
    expect(calls[0].method).toBe('get');
    expect(result).toEqual([
      {
        token: 'tok-1',
        shareUrl: 'https://ex/share/tok-1',
        lat: 37.5,
        lng: 127.0,
        updatedAtMs: 1720000000000,
        ttlSeconds: 600,
        viewerActive: true,
      },
    ]);
  });

  it('세션이 없으면 빈 배열을 돌려준다', async () => {
    const { client }: MockHttpClient = mockHttpClient(() => ({ status: 200, data: { sessions: [] } }));
    await expect(getShareSessions({ httpClient: client })).resolves.toEqual([]);
  });

  it('비2xx는 ApiError로 전파', async () => {
    const { client }: MockHttpClient = mockHttpClient(() => ({ status: 500, data: {} }));
    await expect(getShareSessions({ httpClient: client })).rejects.toBeInstanceOf(ApiError);
  });
});

describe('getAdminShareLocation', () => {
  it('GET /api/admin/share-sessions/{token}/location 응답을 DTO 그대로 돌려준다', async () => {
    const { client, calls }: MockHttpClient = mockHttpClient(() => ({
      status: 200,
      data: {
        lat: 37.5, lng: 127.0, updated_at: '2026-07-13T00:00:00Z', expired: false,
        remaining_meters: 800, remaining_seconds: 300, status: 'in_progress'
      },
    }));

    const result: ShareLocationResponse = await getAdminShareLocation('tok-1', { httpClient: client });

    expect(calls[0].url).toBe('/api/admin/share-sessions/tok-1/location');
    expect(calls[0].method).toBe('get');
    expect(result).toEqual({
      lat: 37.5, lng: 127.0, updated_at: '2026-07-13T00:00:00Z', expired: false,
      remaining_meters: 800, remaining_seconds: 300, status: 'in_progress'
    });
  });

  it('토큰을 URL 인코딩한다', async () => {
    const { client, calls }: MockHttpClient = mockHttpClient(() => ({ status: 200, data: {} }));
    await getAdminShareLocation('a/b c', { httpClient: client });
    expect(calls[0].url).toBe('/api/admin/share-sessions/a%2Fb%20c/location');
  });

  it('만료(expired:true)와 위치 미수신(null)을 정직하게 표면화한다', async () => {
    const { client }: MockHttpClient = mockHttpClient(() => ({
      status: 200,
      data: {
        lat: null, lng: null, updated_at: null, expired: true, remaining_meters: null,
        remaining_seconds: null, status: 'in_progress'
      },
    }));
    await expect(getAdminShareLocation('t', { httpClient: client })).resolves.toEqual({
      lat: null, lng: null, updated_at: null, expired: true, remaining_meters: null,
      remaining_seconds: null, status: 'in_progress'
    });
  });

  it('비2xx는 ApiError로 전파', async () => {
    const { client }: MockHttpClient = mockHttpClient(() => ({ status: 500, data: {} }));
    await expect(getAdminShareLocation('t', { httpClient: client })).rejects.toBeInstanceOf(
      ApiError,
    );
  });
});

describe('getAdminShareRoute', () => {
  // 보호자 조회는 공유 서버 base URL(VITE_SHARE_API_BASE_URL)이 필요해 관리자 화면에서 던진다.
  // 관리자는 같은 오리진의 관리자 엔드포인트로 받아야 경로선·목적지·잔여 표기가 보호자와 같아진다.
  it('/api/admin/share-sessions/{token}/route를 GET하고 화면 모델로 바꾼다', async () => {
    const { client, calls }: MockHttpClient = mockHttpClient(() => ({
      status: 200,
      data: {
        expired: false,
        route: {
          destination: { lat: 37.5, lng: 127.1, name: '삼성역' },
          path: [{ lat: 37.4, lng: 127.0 }, { lat: 37.5, lng: 127.1 }],
          markers: [],
          total_distance_m: 1200,
          total_time_s: 900,
          type: 'safe',
        },
      },
    }));
    const result: ShareRouteResult = await getAdminShareRoute('tok-1', { httpClient: client });

    expect(calls[0].url).toBe('/api/admin/share-sessions/tok-1/route');
    expect(calls[0].method).toBe('get');
    expect(result.expired).toBe(false);
    expect(result.route?.destination.name).toBe('삼성역');
    expect(result.route?.path).toHaveLength(2);
    expect(result.route?.totalDistanceM).toBe(1200);
  });

  it('경로 미등록(route:null)이면 route를 null로 돌려준다', async () => {
    const { client }: MockHttpClient = mockHttpClient(() => ({ status: 200, data: { expired: false, route: null } }));
    await expect(getAdminShareRoute('tok-1', { httpClient: client }))
      .resolves.toEqual({ expired: false, route: null });
  });

  it('토큰을 URL 인코딩한다', async () => {
    const { client, calls }: MockHttpClient = mockHttpClient(() => ({
      status: 200,
      data: { expired: false, route: null },
    }));
    await getAdminShareRoute('a/b', { httpClient: client });
    expect(calls[0].url).toBe('/api/admin/share-sessions/a%2Fb/route');
  });

  it('비2xx는 ApiError로 전파', async () => {
    const { client }: MockHttpClient = mockHttpClient(() => ({ status: 500, data: {} }));
    await expect(getAdminShareRoute('tok-1', { httpClient: client })).rejects.toBeInstanceOf(ApiError);
  });
});
