import { describe, expect, it } from 'vitest';
import { mockHttpClient } from '../../common/testing/mockHttpClient';
import { getShareLocation } from './shareSession';
import { BASE } from './shareSession.testSupport';
import type { MockHttpClient } from '../../common/testing/mockHttpClient';
import type { ShareLocationResponse } from '../types/shareSession';

describe('getShareLocation', () => {
  it('정상 위치를 DTO 그대로 돌려준다', async () => {
    const { client, calls }: MockHttpClient = mockHttpClient(() => ({
      status: 200,
      data: {
        lat: 37.5, lng: 127, updated_at: '2026-06-19T09:00:00Z', expired: false,
        remaining_meters: null, remaining_seconds: null, status: 'in_progress'
      },
    }));
    await expect(getShareLocation('tok', { baseUrl: BASE, httpClient: client })).resolves.toEqual({
      lat: 37.5, lng: 127, updated_at: '2026-06-19T09:00:00Z', expired: false, remaining_meters: null,
      remaining_seconds: null, status: 'in_progress'
    });
    expect(calls[0].url).toBe(`${BASE}/share/tok/location`);
  });

  it('status 를 표면화(배너 종류의 근거)', async () => {
    const { client }: MockHttpClient = mockHttpClient(() => ({
      status: 200,
      data: {
        lat: 37.5, lng: 127, updated_at: '2026-06-19T09:00:00Z', expired: false,
        remaining_meters: null, remaining_seconds: null, status: 'missed_arrival_suspect'
      },
    }));
    const res: ShareLocationResponse = await getShareLocation('tok', { baseUrl: BASE, httpClient: client });
    expect(res.status).toBe('missed_arrival_suspect');
  });

  it('잔여 거리/시간을 표면화', async () => {
    const { client }: MockHttpClient = mockHttpClient(() => ({
      status: 200,
      data: {
        lat: 37.5, lng: 127, updated_at: 'x', expired: false, remaining_meters: 800,
        remaining_seconds: 420, status: 'in_progress'
      },
    }));
    const res: ShareLocationResponse = await getShareLocation('tok', { baseUrl: BASE, httpClient: client });
    expect(res.remaining_meters).toBe(800);
    expect(res.remaining_seconds).toBe(420);
  });

  it('위치 미수신(lat null)은 waiting 신호', async () => {
    const { client }: MockHttpClient = mockHttpClient(() => ({
      status: 200,
      data: {
        lat: null, lng: null, updated_at: null, expired: false, remaining_meters: null,
        remaining_seconds: null, status: 'in_progress'
      },
    }));
    const res: ShareLocationResponse = await getShareLocation('tok', { baseUrl: BASE, httpClient: client });
    expect(res.expired).toBe(false);
    expect(res.lat).toBeNull();
  });

  it('404는 만료로 간주', async () => {
    const { client }: MockHttpClient = mockHttpClient(() => ({ status: 404 }));
    await expect(
      getShareLocation('tok', { baseUrl: BASE, httpClient: client }),
    ).resolves.toMatchObject({
      expired: true,
    });
  });

  it('빈 토큰은 호출 전 차단', async () => {
    const { client, calls }: MockHttpClient = mockHttpClient(() => ({}));
    await expect(getShareLocation('', { baseUrl: BASE, httpClient: client })).rejects.toThrow(
      '토큰',
    );
    expect(calls).toHaveLength(0);
  });
});
