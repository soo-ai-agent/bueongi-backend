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
  filesError?: string;
  reload: () => void;
  type: string;
  setType: (type: string) => void;
  typeOptions: string[];
  selected: SafetySpotCsvFile | null;
  select: (file: SafetySpotCsvFile) => void;
  page: SafetySpotCsvPage | null;
  pageStatus: AdminResourceStatus;
  pageError?: string;
  pageNumber: number;
  pageCount: number;
  setPageNumber: (pageNumber: number) => void;
  skippedOnly: boolean;
  setSkippedOnly: (skippedOnly: boolean) => void;
  keywordInput: string;
  setKeywordInput: (keywordInput: string) => void;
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
    setSelected((current) => (current !== null && next !== '' && current.type !== next ? null : current));
  }, []);

  const select: (file: SafetySpotCsvFile) => void = useCallback(function selectFile(file: SafetySpotCsvFile): void {
    setSelected(file);
    setPageNumber(0);
  }, []);

  const setSkippedOnly: (next: boolean) => void = useCallback(function changeSkippedOnly(next: boolean): void {
    setSkippedOnlyState(next);
    setPageNumber(0);
  }, []);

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
