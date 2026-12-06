import { describe, expect, it } from 'vitest';
import { mockHttpClient } from '../../common/testing/mockHttpClient';
import { ApiError } from '../../common/utils/apiError';
import { getAlerts } from './alerts';

describe('getAlerts', () => {
  it('/api/admin/alerts를 GET하고 limit를 params로 전달, 응답을 매핑한다', async () => {
    const { client, calls } = mockHttpClient(() => ({
      status: 200,
      data: {
        alerts: [
          {
            atEpochMs: 1720000000000, key: 'safety-spot-fetch-failed:cctv', title: '시설 수집 실패',
            detail: 'CCTV 0건', category: 'safety-spot-fetch-failed', label: '시설 수집 실패', severity: 'degraded'
          },
        ],
      },
    }));
    const alerts = await getAlerts({ limit: 50, httpClient: client });

    expect(calls[0].url).toBe('/api/admin/alerts');
    expect(calls[0].method).toBe('get');
    expect(calls[0].params).toEqual({ limit: 50 });
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toEqual({
      atEpochMs: 1720000000000, key: 'safety-spot-fetch-failed:cctv', title: '시설 수집 실패',
      detail: 'CCTV 0건', category: 'safety-spot-fetch-failed', label: '시설 수집 실패', severity: 'degraded'
    });
  });

  it('limit 미지정이면 기본 100을 싣는다', async () => {
    const { client, calls } = mockHttpClient(() => ({ status: 200, data: { alerts: [] } }));
    await getAlerts({ httpClient: client });
    expect(calls[0].params).toEqual({ limit: 100 });
  });

  it('limit는 1~500으로 클램프한다', async () => {
    const { client, calls } = mockHttpClient(() => ({ status: 200, data: { alerts: [] } }));
    await getAlerts({ limit: 9999, httpClient: client });
    expect(calls[0].params).toEqual({ limit: 500 });
  });

  it('결측 필드는 방어적으로 채우고 비객체 행은 제외한다', async () => {
    const { client } = mockHttpClient(() => ({
      status: 200,
      data: { alerts: [{ key: 'x' }, null, 'nope'] },
    }));
    const alerts = await getAlerts({ httpClient: client });
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toEqual({
      atEpochMs: 0, key: 'x', title: '', detail: '', category: '', label: '', severity: 'unknown'
    });
  });

  it('alerts 결측이면 빈 배열', async () => {
    const { client } = mockHttpClient(() => ({ status: 200, data: {} }));
    await expect(getAlerts({ httpClient: client })).resolves.toEqual([]);
  });

  it('비2xx는 ApiError로 전파', async () => {
    const { client } = mockHttpClient(() => ({ status: 500, data: {} }));
    await expect(getAlerts({ httpClient: client })).rejects.toBeInstanceOf(ApiError);
  });
});
