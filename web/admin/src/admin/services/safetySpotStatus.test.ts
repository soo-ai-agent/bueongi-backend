import { describe, expect, it } from 'vitest';
import { mockHttpClient } from '../../common/testing/mockHttpClient';
import { ApiError } from '../../common/utils/apiError';
import { safetySpotLabel } from '../lib/safetySpotLabels';
import { getSafetySpotStatus } from './safetySpotStatus';
import type { MockHttpClient } from '../../common/testing/mockHttpClient';
import type { SafetySpotStatusResult } from './safetySpotStatus';

describe('getSafetySpotStatus', () => {
  it('/api/admin/safety-spot-status를 GET하고 응답을 매핑한다', async () => {
    const { client, calls }: MockHttpClient = mockHttpClient(() => ({
      status: 200,
      data: {
        safetySpots: [
          {
            type: 'cctv', loadedCount: 1200, lastRefreshAtMs: 1720000000000, lastRefreshCount: 1180,
            fileCount: 900, apiCount: 300
          },
        ],
      },
    }));
    const result: SafetySpotStatusResult = await getSafetySpotStatus({ httpClient: client });

    expect(calls[0].url).toBe('/api/admin/safety-spot-status');
    expect(calls[0].method).toBe('get');
    expect(result.safetySpots).toHaveLength(1);
    expect(result.safetySpots[0]).toEqual({
      type: 'cctv', loadedCount: 1200, lastRefreshAtMs: 1720000000000, lastRefreshCount: 1180,
      fileCount: 900, apiCount: 300
    });
  });

  it('type별 한글 라벨을 매핑한다', () => {
    expect(safetySpotLabel('cctv')).toBe('CCTV');
    expect(safetySpotLabel('lamp')).toBe('가로등');
    expect(safetySpotLabel('emergency_bell')).toBe('안전비상벨');
    expect(safetySpotLabel('safehouse')).toBe('안심지킴이집');
    expect(safetySpotLabel('police')).toBe('치안시설');
  });

  it('결측/비정상 필드는 방어적으로 채운다(0·null·skipped)', async () => {
    const { client }: MockHttpClient = mockHttpClient(() => ({
      status: 200,
      data: { safetySpots: [{ type: 'lamp' }] },
    }));
    const result: SafetySpotStatusResult = await getSafetySpotStatus({ httpClient: client });
    expect(result.safetySpots[0]).toEqual({
      type: 'lamp', loadedCount: 0, lastRefreshAtMs: null, lastRefreshCount: null,
      fileCount: 0, apiCount: 0
    });
  });

  it('알 수 없는 type·비객체 행은 제외한다', async () => {
    const { client }: MockHttpClient = mockHttpClient(() => ({
      status: 200,
      data: { safetySpots: [{ type: 'unknown', loadedCount: 5 }, null, { loadedCount: 3 }] },
    }));
    const result: SafetySpotStatusResult = await getSafetySpotStatus({ httpClient: client });
    expect(result.safetySpots).toHaveLength(0);
  });

  it('safetySpots 결측이면 빈 배열', async () => {
    const { client }: MockHttpClient = mockHttpClient(() => ({ status: 200, data: {} }));
    const result: SafetySpotStatusResult = await getSafetySpotStatus({ httpClient: client });
    expect(result.safetySpots).toEqual([]);
  });

  it('비2xx는 ApiError로 전파', async () => {
    const { client }: MockHttpClient = mockHttpClient(() => ({ status: 500, data: {} }));
    await expect(getSafetySpotStatus({ httpClient: client })).rejects.toBeInstanceOf(ApiError);
  });
});
