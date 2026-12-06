import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { SafetySpotCsvFilePanel } from './SafetySpotCsvFilePanel';
import { CsvRowStatus, CsvSkipReason, SafetySpotCsvOrigin } from '../enums/safetySpotCsv';
import type { SafetySpotCsvFilesView } from '../hooks/useSafetySpotCsvFiles';
import type { SafetySpotCsvFile, SafetySpotCsvPage } from '../types/safetySpotCsvFile';
import { AdminResourceStatus } from '../enums/resourceStatus';
import { SafetySpotType } from '../enums/safetySpot';

const noop = (): void => {};

const cctvSource: SafetySpotCsvFile = {
  origin: SafetySpotCsvOrigin.SOURCE, type: SafetySpotType.CCTV, name: 'CCTV정보.csv.gz', sizeBytes: 8_300_000,
  modifiedAtMs: 1720000000000, readByServer: true, replacedByUpload: false,
};

function view(overrides: Partial<SafetySpotCsvFilesView>): SafetySpotCsvFilesView {
  return {
    files: [cctvSource], filesStatus: AdminResourceStatus.READY, reload: noop,
    type: '', setType: noop, typeOptions: ['cctv'],
    selected: cctvSource, select: noop,
    page: null, pageStatus: AdminResourceStatus.READY,
    pageNumber: 0, pageCount: 1, setPageNumber: noop,
    skippedOnly: false, setSkippedOnly: noop,
    keywordInput: '', setKeywordInput: noop, keyword: '', applyKeyword: noop,
    ...overrides,
  };
}

describe('SafetySpotCsvFilePanel', () => {
  it('빠진 행에는 빠진 이유를 함께 보여 준다', () => {
    const page: SafetySpotCsvPage = {
      header: ['관리기관명', '설치목적구분'],
      rows: [{
        rowNumber: 7, cells: ['종로구청', '교통단속'],
        status: CsvRowStatus.SKIPPED, skipReason: CsvSkipReason.NOT_SECURITY_PURPOSE,
      }],
      totalRows: 10, loadedRows: 9, skippedRows: 1, matchedRows: 10, page: 0, size: 50,
    };

    const html: string = renderToString(<SafetySpotCsvFilePanel view={view({ page })} />);

    expect(html).toContain('admin-csv-row-7');
    expect(html).toContain('빠짐 · 방범 목적 아님');
    expect(html).toContain('교통단속');
  });

  it('서버가 읽지 않는 원천 파일은 목록에 그렇게 표시한다', () => {
    const bell: SafetySpotCsvFile = { ...cctvSource, type: SafetySpotType.EMERGENCY_BELL, name: '안전비상벨위치정보.csv.gz', readByServer: false };

    const html: string = renderToString(<SafetySpotCsvFilePanel view={view({ files: [bell], selected: null })} />);

    expect(html).toContain('서버가 읽지 않음');
  });

  it('파일을 시설 종류별로 묶어 이름표 순서대로 세운다', () => {
    const bell: SafetySpotCsvFile = { ...cctvSource, type: SafetySpotType.EMERGENCY_BELL, name: '안전비상벨위치정보.csv.gz' };

    const html: string = renderToString(<SafetySpotCsvFilePanel view={view({ files: [bell, cctvSource], selected: null })} />);

    expect(html).toContain('admin-csv-type-cctv');
    expect(html).toContain('admin-csv-type-emergency_bell');
    expect(html.indexOf('admin-csv-type-cctv')).toBeLessThan(html.indexOf('admin-csv-type-emergency_bell'));
    // CCTV 파일 행이 CCTV 묶음 머리글 뒤에 온다.
    expect(html.indexOf('admin-csv-type-cctv')).toBeLessThan(html.indexOf('admin-csv-file-SOURCE-CCTV정보.csv.gz'));
  });

  it('종류 필터와 행 검색 입력을 보여 준다', () => {
    const page: SafetySpotCsvPage = {
      header: ['관리기관명'], rows: [],
      totalRows: 1, loadedRows: 1, skippedRows: 0, matchedRows: 0, page: 0, size: 50,
    };

    const html: string = renderToString(<SafetySpotCsvFilePanel view={view({ page, keyword: '종로' })} />);

    expect(html).toContain('admin-csv-type-filter');
    expect(html).toContain('admin-csv-keyword');
    // 적용된 검색어와 걸린 행 수를 요약에 적는다.
    expect(html).toContain('검색 0행');
  });
});
