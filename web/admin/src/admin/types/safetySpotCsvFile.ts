import type { CsvRowStatus, CsvSkipReason, SafetySpotCsvOrigin } from '../enums/safetySpotCsv';
import type { SafetySpotType } from '../enums/safetySpot';

export interface SafetySpotCsvFile {
  origin: SafetySpotCsvOrigin;
  type: SafetySpotType;
  name: string;
  sizeBytes: number;
  modifiedAtMs: number;
  /** false 면 서버가 이 파일을 읽지 않는다 — 파이프라인이 CDN JSON 으로 바꿔 쓰는 원천이다. */
  readByServer: boolean;
  replacedByUpload: boolean;
}

export interface SafetySpotCsvRow {
  rowNumber: number;
  cells: string[];
  status: CsvRowStatus;
  // 빠진 행(SKIPPED)에만 이유가 있다.
  skipReason: CsvSkipReason | null;
}

export interface SafetySpotCsvPage {
  header: string[];
  rows: SafetySpotCsvRow[];
  totalRows: number;
  loadedRows: number;
  skippedRows: number;
  /** 쪽 수를 셀 기준 — '빠진 행만' 보기면 빠진 행 수, 아니면 totalRows. */
  matchedRows: number;
  page: number;
  size: number;
}

export interface SafetySpotCsvRowsParams {
  origin: SafetySpotCsvOrigin;
  name: string;
  page: number;
  size: number;
  skippedOnly: boolean;
  /** 행 내용(주소 등)에 담긴 행만 받는다. 빈 문자열이면 거르지 않는다. */
  keyword: string;
}
