import type { CsvRowStatus, CsvSkipReason, SafetySpotCsvOrigin } from '../enums/safetySpotCsv';
import type { SafetySpotType } from '../enums/safetySpot';

export interface SafetySpotCsvFile {
  origin: SafetySpotCsvOrigin;
  type: SafetySpotType;
  name: string;
  sizeBytes: number;
  modifiedAtMs: number;
  readByServer: boolean;
  replacedByUpload: boolean;
}

export interface SafetySpotCsvRow {
  rowNumber: number;
  cells: string[];
  status: CsvRowStatus;
  skipReason: CsvSkipReason | null;
}

export interface SafetySpotCsvPage {
  header: string[];
  rows: SafetySpotCsvRow[];
  totalRows: number;
  loadedRows: number;
  skippedRows: number;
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
  keyword: string;
}
