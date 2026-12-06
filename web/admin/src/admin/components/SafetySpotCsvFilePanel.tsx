import type { ReactNode, ReactElement } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Tag, type TagBadge } from '../../common/components/ui/Tag';
import { cn } from '../../common/components/ui/utils';
import { FACILITY_TYPES, safetySpotLabel } from '../lib/safetySpotLabels';
import { CsvRowStatus, CsvSkipReason, SafetySpotCsvMessages, SafetySpotCsvOrigin } from '../enums/safetySpotCsv';
import type { SafetySpotCsvFilesView } from '../hooks/useSafetySpotCsvFiles';
import type { SafetySpotCsvFile, SafetySpotCsvPage, SafetySpotCsvRow } from '../types/safetySpotCsvFile';
import type { SafetySpotType } from '../enums/safetySpot';
import { AdminResourceStatus } from '../enums/resourceStatus';
import { CsvMessageTone } from '../enums/safetySpotCsv';
import { TagVariant } from '../../common/enums/tag';

const ROW_BADGE: Record<CsvRowStatus, TagBadge> = {
  [CsvRowStatus.LOADED]: { variant: TagVariant.MINT, label: '적재' },
  [CsvRowStatus.SKIPPED]: { variant: TagVariant.RED, label: '빠짐' },
};

const SKIP_REASON_LABELS: Record<CsvSkipReason, string> = {
  [CsvSkipReason.TOO_FEW_COLUMNS]: '칸 수 부족',
  [CsvSkipReason.NOT_SECURITY_PURPOSE]: '방범 목적 아님',
  [CsvSkipReason.NO_COORDINATE]: '좌표 없음·범위 밖',
  [CsvSkipReason.NO_COORDINATE_COLUMNS]: '위도·경도 머리글 없음',
};

function fileUsage(file: SafetySpotCsvFile): TagBadge {
  if (!file.readByServer) {
    return { variant: TagVariant.DEFAULT, label: '서버가 읽지 않음' };
  }
  if (file.replacedByUpload) {
    return { variant: TagVariant.YELLOW, label: '업로드분으로 대체됨' };
  }
  return { variant: TagVariant.MINT, label: '사용 중' };
}

function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
  }
  return `${Math.ceil(bytes / 1024)}KB`;
}

function isSameFile(a: SafetySpotCsvFile | null, b: SafetySpotCsvFile): boolean {
  return a !== null && a.origin === b.origin && a.name === b.name;
}

function Message({ children, tone = CsvMessageTone.MUTED }: { children: ReactNode; tone?: CsvMessageTone }): ReactElement {
  return (
    <p className={cn('flex items-center gap-2 text-sm', tone === CsvMessageTone.ERROR ? 'text-red-300' : 'text-slate-400')}>
      {tone === CsvMessageTone.ERROR ? <AlertCircle className="h-4 w-4" /> : <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </p>
  );
}

/** 종류별 묶음 — 이름표 순서대로 세우고, 이름표에 없는 종류도 뒤에 붙여 감추지 않는다. */
function groupFilesByType(files: SafetySpotCsvFile[]): Map<SafetySpotType, SafetySpotCsvFile[]> {
  const grouped: Map<SafetySpotType, SafetySpotCsvFile[]> = new Map();
  for (const file of files) {
    const group: SafetySpotCsvFile[] = grouped.get(file.type) ?? [];
    group.push(file);
    grouped.set(file.type, group);
  }
  const ordered: Map<SafetySpotType, SafetySpotCsvFile[]> = new Map();
  for (const type of FACILITY_TYPES) {
    const group: SafetySpotCsvFile[] | undefined = grouped.get(type);
    if (group !== undefined) {
      ordered.set(type, group);
      grouped.delete(type);
    }
  }
  for (const [type, group] of grouped) {
    ordered.set(type, group);
  }
  return ordered;
}

function FileTable({ view }: { view: SafetySpotCsvFilesView }): ReactElement {
  const rows: ReactNode[] = [];
  for (const [type, files] of groupFilesByType(view.files)) {
    rows.push(
      <tr key={`type-${type}`} data-testid={`admin-csv-type-${type}`} className="border-t border-slate-700 bg-slate-900/60">
        <th scope="colgroup" colSpan={5} className="px-3 py-1.5 text-left text-xs font-semibold text-emerald-200">
          {safetySpotLabel(type)}
        </th>
      </tr>,
    );
    for (const file of files) {
      const usage: TagBadge = fileUsage(file);
      rows.push(
        <tr
          key={`${file.origin}-${file.name}`}
          data-testid={`admin-csv-file-${file.origin}-${file.name}`}
          onClick={() => view.select(file)}
          className={cn('cursor-pointer border-t border-slate-700 hover:bg-slate-700/40', isSameFile(view.selected, file) && 'bg-slate-700/60')}
        >
          <td className="px-3 py-2 text-slate-300">{file.origin === SafetySpotCsvOrigin.UPLOAD ? '업로드' : '원천'}</td>
          <td className="px-3 py-2 text-slate-100">{file.name}</td>
          <td className="px-3 py-2 text-right tabular-nums text-slate-300">{formatSize(file.sizeBytes)}</td>
          <td className="px-3 py-2 text-slate-400">{new Date(file.modifiedAtMs).toLocaleString('ko-KR', { hour12: false })}</td>
          <td className="px-3 py-2"><Tag variant={usage.variant}>{usage.label}</Tag></td>
        </tr>,
      );
    }
  }
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-700 bg-slate-800/60">
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-slate-400">
          <tr>
            <th className="px-3 py-2">출처</th>
            <th className="px-3 py-2">파일</th>
            <th className="px-3 py-2 text-right">크기</th>
            <th className="px-3 py-2">수정 시각</th>
            <th className="px-3 py-2">상태</th>
          </tr>
        </thead>
        <tbody>{rows}</tbody>
      </table>
    </div>
  );
}

function RowTable({ page }: { page: SafetySpotCsvPage }): ReactElement {
  const headerCells: ReactNode[] = [];
  for (const [index, title] of page.header.entries()) {
    headerCells.push(<th key={index} className="whitespace-nowrap px-2 py-1">{title}</th>);
  }
  const rows: ReactNode[] = [];
  for (const row of page.rows) {
    rows.push(<CsvRowLine key={row.rowNumber} row={row} />);
  }
  return (
    <div className="max-h-[60vh] overflow-auto rounded-2xl border border-slate-700">
      <table className="text-xs">
        <thead className="sticky top-0 bg-slate-800 text-left text-slate-400">
          <tr>
            <th className="px-2 py-1">행</th>
            <th className="px-2 py-1">판정</th>
            {headerCells}
          </tr>
        </thead>
        <tbody>{rows}</tbody>
      </table>
    </div>
  );
}

function CsvRowLine({ row }: { row: SafetySpotCsvRow }): ReactElement {
  const badge: TagBadge = ROW_BADGE[row.status];
  const reason: string = row.skipReason === null ? '' : ` · ${SKIP_REASON_LABELS[row.skipReason]}`;
  const cells: ReactNode[] = [];
  for (const [index, cell] of row.cells.entries()) {
    cells.push(<td key={index} className="whitespace-nowrap px-2 py-1 text-slate-200">{cell}</td>);
  }
  return (
    <tr data-testid={`admin-csv-row-${row.rowNumber}`} className="border-t border-slate-700/60">
      <td className="px-2 py-1 tabular-nums text-slate-400">{row.rowNumber}</td>
      <td className="whitespace-nowrap px-2 py-1"><Tag variant={badge.variant}>{`${badge.label}${reason}`}</Tag></td>
      {cells}
    </tr>
  );
}

function FileContent({ view }: { view: SafetySpotCsvFilesView }): ReactElement {
  if (view.selected === null) {
    return <p className="text-sm text-slate-400">{SafetySpotCsvMessages.PICK_FILE_HINT}</p>;
  }
  if (view.pageStatus === AdminResourceStatus.ERROR) {
    return <Message tone={CsvMessageTone.ERROR}>{view.pageError}</Message>;
  }
  if (view.page === null) {
    return <Message>{SafetySpotCsvMessages.PAGE_LOADING}</Message>;
  }
  const page: SafetySpotCsvPage = view.page;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p data-testid="admin-csv-summary" className="text-slate-300">
          {`${view.selected.name} · 전체 ${page.totalRows.toLocaleString('ko-KR')}행 · 적재 ${page.loadedRows.toLocaleString('ko-KR')} · 빠짐 ${page.skippedRows.toLocaleString('ko-KR')}`}
          {view.keyword !== '' && ` · '${view.keyword}' 검색 ${page.matchedRows.toLocaleString('ko-KR')}행`}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              view.applyKeyword();
            }}
            className="flex items-center gap-2"
          >
            <label className="sr-only" htmlFor="csv-row-keyword">행 검색</label>
            <input
              id="csv-row-keyword"
              type="search"
              data-testid="admin-csv-keyword"
              value={view.keywordInput}
              onChange={(event) => view.setKeywordInput(event.target.value)}
              placeholder="주소·내용 검색"
              className="w-44 rounded-lg border border-slate-700 bg-slate-950/60 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="submit"
              data-testid="admin-csv-keyword-apply"
              className="rounded-xl border border-slate-700 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-700"
            >
              검색
            </button>
          </form>
          <label className="flex items-center gap-2 text-slate-300">
            <input
              type="checkbox"
              data-testid="admin-csv-skipped-only"
              checked={view.skippedOnly}
              onChange={(event) => view.setSkippedOnly(event.target.checked)}
            />
            빠진 행만
          </label>
        </div>
      </div>
      <RowTable page={page} />
      <div className="flex items-center justify-end gap-2 text-sm text-slate-300">
        {view.pageStatus === AdminResourceStatus.LOADING && <Loader2 className="h-4 w-4 animate-spin" />}
        <button
          type="button"
          data-testid="admin-csv-prev"
          disabled={view.pageNumber === 0}
          onClick={() => view.setPageNumber(view.pageNumber - 1)}
          className="rounded-xl border border-slate-700 px-3 py-1 disabled:opacity-40"
        >
          이전
        </button>
        <span data-testid="admin-csv-page" className="tabular-nums">{`${view.pageNumber + 1} / ${view.pageCount}`}</span>
        <button
          type="button"
          data-testid="admin-csv-next"
          disabled={view.pageNumber + 1 >= view.pageCount}
          onClick={() => view.setPageNumber(view.pageNumber + 1)}
          className="rounded-xl border border-slate-700 px-3 py-1 disabled:opacity-40"
        >
          다음
        </button>
      </div>
    </div>
  );
}

export function SafetySpotCsvFilePanel({ view }: { view: SafetySpotCsvFilesView }): ReactElement {
  return (
    <div className="flex flex-col gap-4">
      {view.typeOptions.length > 0 && (
        <div>
          <label className="sr-only" htmlFor="csv-type-filter">시설 종류</label>
          <select
            id="csv-type-filter"
            data-testid="admin-csv-type-filter"
            value={view.type}
            onChange={(event) => view.setType(event.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
          >
            <option value="">시설 전체</option>
            {view.typeOptions.map((type) => (
              <option key={type} value={type}>{safetySpotLabel(type)}</option>
            ))}
          </select>
        </div>
      )}
      {view.filesStatus === AdminResourceStatus.ERROR && <Message tone={CsvMessageTone.ERROR}>{view.filesError}</Message>}
      {view.filesStatus === AdminResourceStatus.LOADING && view.files.length === 0 && <Message>{SafetySpotCsvMessages.FILES_LOADING}</Message>}
      {view.filesStatus === AdminResourceStatus.READY && view.files.length === 0 && (
        <p className="text-sm text-slate-400">{SafetySpotCsvMessages.NO_FILES}</p>
      )}
      {view.files.length > 0 && <FileTable view={view} />}
      <FileContent view={view} />
    </div>
  );
}
