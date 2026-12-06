import { describe, expect, it } from 'vitest';
import { mockHttpClient, type MockHttpClient } from '../../common/testing/mockHttpClient';
import { SafetySpotCsvOrigin } from '../enums/safetySpotCsv';
import { getSafetySpotCsvPage } from './safetySpotCsvFile';
import type { SafetySpotCsvRowsParams } from '../types/safetySpotCsvFile';

describe('CSV 파일 내용', () => {
  it('파일 출처·이름·쪽·거르기를 쿼리로 붙여 부른다', async () => {
    const mock: MockHttpClient = mockHttpClient(() => ({ data: { header: [], rows: [] } }));
    const params: SafetySpotCsvRowsParams = {
      origin: SafetySpotCsvOrigin.SOURCE, name: 'CCTV정보.csv.gz', page: 2, size: 50, skippedOnly: true, keyword: '종로',
    };

    await getSafetySpotCsvPage(params, { httpClient: mock.client });

    expect(mock.calls[0].url).toBe('/api/admin/safety-spot-csv-files/rows');
    expect(mock.calls[0].params).toEqual(params);
  });
});
