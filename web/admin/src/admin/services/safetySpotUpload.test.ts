import { describe, expect, it } from 'vitest';
import { mockHttpClient } from '../../common/testing/mockHttpClient';
import { ApiError } from '../../common/utils/apiError';
import { uploadSafetySpotCsv } from './safetySpotUpload';
import type { MockHttpClient } from '../../common/testing/mockHttpClient';
import type { SafetySpotUploadResult } from '../types/safetySpotUpload';
import { SafetySpotType } from '../enums/safetySpot';

function csvFile(): File {
  return new File(['위도,경도,관리기관명\n37.5,127.0,강남구'], 'cctv.csv', { type: 'text/csv' });
}

describe('uploadSafetySpotCsv', () => {
  it('POST /api/admin/safety-spot-types/{type}/uploads 로 파일을 multipart 전송하고 결과를 매핑한다', async () => {
    const { client, calls }: MockHttpClient = mockHttpClient(() => ({
      status: 200,
      data: { type: 'cctv', coordSystem: 'wgs84', received: 10, saved: 8, skipped: 2 },
    }));
    const result: SafetySpotUploadResult = await uploadSafetySpotCsv(SafetySpotType.CCTV, csvFile(), { httpClient: client });

    expect(calls[0].url).toBe('/api/admin/safety-spot-types/cctv/uploads');
    expect(calls[0].method).toBe('post');
    expect(calls[0].data).toBeInstanceOf(FormData);
    expect((calls[0].data as FormData).has('file')).toBe(true);
    expect(result).toEqual({
      type: 'cctv', coordSystem: 'wgs84', received: 10, saved: 8, skipped: 2
    });
  });

  it('종류가 URL에 인코딩되어 들어간다(emergency_bell)', async () => {
    const { client, calls }: MockHttpClient = mockHttpClient(() => ({ status: 200, data: { saved: 1 } }));
    await uploadSafetySpotCsv(SafetySpotType.EMERGENCY_BELL, csvFile(), { httpClient: client });
    expect(calls[0].url).toBe('/api/admin/safety-spot-types/emergency_bell/uploads');
  });

  it('결측 필드는 0으로 방어한다', async () => {
    const { client }: MockHttpClient = mockHttpClient(() => ({ status: 200, data: {} }));
    const result: SafetySpotUploadResult = await uploadSafetySpotCsv(SafetySpotType.POLICE, csvFile(), { httpClient: client });
    expect(result).toEqual({ type: 'police', coordSystem: '', received: 0, saved: 0, skipped: 0 });
  });

  it('비2xx는 ApiError로 전파(400 잘못된 파일 등)', async () => {
    const { client }: MockHttpClient = mockHttpClient(() => ({ status: 400, data: {} }));
    await expect(
      uploadSafetySpotCsv(SafetySpotType.CCTV, csvFile(), { httpClient: client }),
    ).rejects.toBeInstanceOf(ApiError);
  });
});
