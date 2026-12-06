import { useCallback, useMemo, useState } from 'react';
import { getSafetySpotCsvFiles, getSafetySpotCsvPage } from '../services/safetySpotCsvFile';
import { SafetySpotCsvMessages } from '../enums/safetySpotCsv';
import { FACILITY_TYPES } from '../lib/safetySpotLabels';
import { useAdminResource } from './useAdminResource';
import type { SafetySpotCsvFile, SafetySpotCsvPage, SafetySpotCsvRowsParams } from '../types/safetySpotCsvFile';
import type { AdminResource } from './useAdminResource';
import type { AdminResourceStatus } from '../enums/resourceStatus';

const EMPTY_FILES: SafetySpotCsvFile[] = [];

const CSV_PAGE_SIZE: number = 50;

/** 파일 목록에 실제로 있는 종류만 — 이름표 순서대로, 이름표에 없는 종류도 뒤에 붙인다. */
function presentTypes(files: SafetySpotCsvFile[]): string[] {
  const present: Set<string> = new Set();
  for (const file of files) {
    present.add(file.type);
  }
  const ordered: string[] = [];
  for (const type of FACILITY_TYPES) {
    if (present.has(type)) {
      ordered.push(type);
      present.delete(type);
    }
  }
  return [...ordered, ...present];
}

export interface SafetySpotCsvFiles {
  files: SafetySpotCsvFile[];
  filesStatus: AdminResourceStatus;
  // 실패했을 때만 채워진다.
  filesError?: string;
  reload: () => void;
  /** 파일 목록의 시설 종류 필터. 빈 문자열이면 전체. */
  type: string;
  setType: (type: string) => void;
  typeOptions: string[];
  /** 고른 파일. 고르기 전에는 null — 내용 칸을 그리지 않는다. */
  selected: SafetySpotCsvFile | null;
  select: (file: SafetySpotCsvFile) => void;
  /** 고른 파일의 한 쪽. 고르기 전에는 null. */
  page: SafetySpotCsvPage | null;
  pageStatus: AdminResourceStatus;
  // 실패했을 때만 채워진다.
  pageError?: string;
  pageNumber: number;
  pageCount: number;
  setPageNumber: (pageNumber: number) => void;
  skippedOnly: boolean;
  setSkippedOnly: (skippedOnly: boolean) => void;
  /** 입력 중인 행 검색어. 적용해야 서버에 반영된다. */
  keywordInput: string;
  setKeywordInput: (keywordInput: string) => void;
  /** 적용된 행 검색어 — 주소 등 행 내용에 담긴 행만 받는다. */
  keyword: string;
  applyKeyword: () => void;
}

export function useSafetySpotCsvFiles(): SafetySpotCsvFiles {
  const [type, setTypeState] = useState<string>('');
  const [selected, setSelected] = useState<SafetySpotCsvFile | null>(null);
  const [pageNumber, setPageNumber] = useState<number>(0);
  const [skippedOnly, setSkippedOnlyState] = useState<boolean>(false);
  const [keywordInput, setKeywordInput] = useState<string>('');
  const [keyword, setKeyword] = useState<string>('');

  const loadFiles: (signal: AbortSignal) => Promise<SafetySpotCsvFile[]> = useCallback((signal: AbortSignal) => getSafetySpotCsvFiles({ signal }), []);
  const files: AdminResource<SafetySpotCsvFile[]> = useAdminResource(loadFiles, EMPTY_FILES, SafetySpotCsvMessages.FILES_LOAD_FAILED);

  const shownFiles: SafetySpotCsvFile[] = useMemo<SafetySpotCsvFile[]>((): SafetySpotCsvFile[] => {
    if (type === '') {
      return files.data;
    }
    return files.data.filter((file) => file.type === type);
  }, [files.data, type]);
  const typeOptions: string[] = useMemo<string[]>((): string[] => presentTypes(files.data), [files.data]);

  const loadPage: (signal: AbortSignal) => Promise<SafetySpotCsvPage | null> = useCallback(
    async function loadSelectedPage(signal: AbortSignal): Promise<SafetySpotCsvPage | null> {
      if (selected === null) {
        return null;
      }
      const params: SafetySpotCsvRowsParams = {
        origin: selected.origin, name: selected.name, page: pageNumber, size: CSV_PAGE_SIZE, skippedOnly, keyword,
      };
      return getSafetySpotCsvPage(params, { signal });
    },
    [selected, pageNumber, skippedOnly, keyword],
  );
  const page: AdminResource<SafetySpotCsvPage | null> = useAdminResource<SafetySpotCsvPage | null>(loadPage, null, SafetySpotCsvMessages.PAGE_LOAD_FAILED);

  const setType: (next: string) => void = useCallback(function changeType(next: string): void {
    setTypeState(next);
    // 거른 종류 밖의 파일을 상세로 계속 보여 주면 목록과 어긋난다 — 선택을 푼다.
    setSelected((current) => (current !== null && next !== '' && current.type !== next ? null : current));
  }, []);

  const select: (file: SafetySpotCsvFile) => void = useCallback(function selectFile(file: SafetySpotCsvFile): void {
    setSelected(file);
    setPageNumber(0);
  }, []);

  const setSkippedOnly: (next: boolean) => void = useCallback(function changeSkippedOnly(next: boolean): void {
    setSkippedOnlyState(next);
    // 거르는 기준이 바뀌면 쪽 수도 바뀐다 — 첫 쪽부터 다시 본다.
    setPageNumber(0);
  }, []);

  // 서버가 파일 전체를 훑어 거르므로 키 입력마다 부르지 않고, 적용할 때 한 번 부른다.
  const applyKeyword: () => void = useCallback(function searchRows(): void {
    setKeyword(keywordInput.trim());
    setPageNumber(0);
  }, [keywordInput]);

  let pageCount: number = 0;
  if (page.data !== null) {
    pageCount = Math.max(1, Math.ceil(page.data.matchedRows / page.data.size));
  }

  return {
    files: shownFiles,
    filesStatus: files.status,
    filesError: files.error,
    reload: files.reload,
    type,
    setType,
    typeOptions,
    selected,
    select,
    page: page.data,
    pageStatus: page.status,
    pageError: page.error,
    pageNumber,
    pageCount,
    setPageNumber,
    skippedOnly,
    setSkippedOnly,
    keywordInput,
    setKeywordInput,
    keyword,
    applyKeyword,
  };
}
