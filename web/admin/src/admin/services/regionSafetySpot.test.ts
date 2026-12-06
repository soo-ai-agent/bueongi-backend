import { describe, expect, it } from 'vitest';
import { mockHttpClient, type MockHttpClient } from '../../common/testing/mockHttpClient';
import { getRegionSafetySpots, getRegionSpots, REGION_SPOT_LIMIT } from './regionSafetySpot';
import type { RegionSafetySpotRow, RegionSafetySpots } from '../types/regionSafetySpot';

describe('지역별 시설 현황', () => {
  it('지역 중심 좌표를 그대로 받고, 좌표가 없는 지역은 null 로 남긴다', async () => {
    const mock: MockHttpClient = mockHttpClient(() => ({
      data: [
        { code: '3130000', sido: '서울특별시', name: '마포구', counts: { cctv: 3 }, total: 3,
          center: { lat: 37.4979, lng: 127.0276 } },
        { code: 'unknown', sido: '', name: 'unknown', counts: {}, total: 0, center: null },
      ],
    }));

    const rows: RegionSafetySpotRow[] = await getRegionSafetySpots({ httpClient: mock.client });

    expect(rows[0].center).toEqual({ lat: 37.4979, lng: 127.0276 });
    expect(rows[1].center).toBeNull();
  });
});

describe('한 지역의 시설 지점', () => {
  it('지역 코드 경로와 상한을 붙여 부른다', async () => {
    const mock: MockHttpClient = mockHttpClient(() => ({
      data: { code: '3130000', name: '마포구', sido: '서울특별시', total: 3, returned: 3, spots: [] },
    }));

    await getRegionSpots('3130000', { httpClient: mock.client });

    expect(mock.calls[0].url).toBe('/api/admin/safety-spot-status/regions/3130000/spots');
    expect(mock.calls[0].params).toEqual({ limit: REGION_SPOT_LIMIT });
  });

  it('자른 응답은 전체와 받은 개수를 함께 돌려준다', async () => {
    const mock: MockHttpClient = mockHttpClient(() => ({
      data: {
        code: '3130000', name: '마포구', sido: '서울특별시', total: 5231, returned: 2,
        spots: [
          { type: 'cctv', lat: 37.5, lng: 127.0, name: '○○사거리' },
          { type: 'lamp', lat: 37.51, lng: 127.01, name: null },
        ],
      },
    }));

    const found: RegionSafetySpots = await getRegionSpots('3130000', { httpClient: mock.client });

    expect(found.total).toBe(5231);
    expect(found.returned).toBe(2);
    expect(found.spots).toHaveLength(2);
    // 원천이 이름을 안 주는 시설은 화면이 분기하지 않도록 빈 문자열로 정규화한다.
    expect(found.spots[1].name).toBe('');
  });

  it('좌표가 없는 지점은 지도에 찍을 수 없으므로 뺀다', async () => {
    const mock: MockHttpClient = mockHttpClient(() => ({
      data: {
        code: '3130000', name: '마포구', sido: '서울특별시', total: 2, returned: 2,
        spots: [{ type: 'cctv', lat: 37.5, lng: 127.0, name: 'A' }, { type: 'cctv', name: 'B' }],
      },
    }));

    const found: RegionSafetySpots = await getRegionSpots('3130000', { httpClient: mock.client });

    expect(found.spots.map((spot) => spot.name)).toEqual(['A']);
  });

  it('지역 코드는 경로에 이스케이프해서 넣는다', async () => {
    const mock: MockHttpClient = mockHttpClient(() => ({ data: {} }));

    await getRegionSpots('지역 미상/1', { httpClient: mock.client });

    expect(mock.calls[0].url).toBe(
      `/api/admin/safety-spot-status/regions/${encodeURIComponent('지역 미상/1')}/spots`,
    );
  });
});
