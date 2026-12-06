/** CSV 파일의 출처 — 저장소에 든 공공데이터 원천인지, 관리자가 올린 업로드 원본인지. */
export enum SafetySpotCsvOrigin {
  SOURCE = 'SOURCE',
  UPLOAD = 'UPLOAD',
}

/** 한 행의 적재 판정. */
export enum CsvRowStatus {
  LOADED = 'LOADED',
  SKIPPED = 'SKIPPED',
}

export enum CsvSkipReason {
  TOO_FEW_COLUMNS = 'TOO_FEW_COLUMNS',
  NOT_SECURITY_PURPOSE = 'NOT_SECURITY_PURPOSE',
  NO_COORDINATE = 'NO_COORDINATE',
  NO_COORDINATE_COLUMNS = 'NO_COORDINATE_COLUMNS',
}

export enum SafetySpotCsvMessages {
  FILES_LOAD_FAILED = 'CSV 파일 목록을 불러오지 못했어요.',
  PAGE_LOAD_FAILED = 'CSV 내용을 불러오지 못했어요.',
  FILES_LOADING = '목록을 불러오는 중…',
  PAGE_LOADING = '불러오는 중…',
  NO_FILES = '서버에 CSV 파일이 없어요.',
  PICK_FILE_HINT = '파일을 고르면 내용과 행마다의 적재 여부가 나옵니다.',
}

export enum CsvMessageTone {
  MUTED = 'muted',
  ERROR = 'error',
}
