import type { ReactNode, ReactElement } from 'react';
import { AlertCircle, CheckCircle2, Download, Loader2 } from 'lucide-react';
import { cn } from '../../common/components/ui/utils';
import { SafetySpotFillMessages } from '../enums/safetySpotFill';
import { MAX_MAX_CALLS, MIN_MAX_CALLS, NATIONWIDE_SCOPE } from '../services/safetySpotFill';
import type { SafetySpotFills } from '../hooks/useSafetySpotFills';
import type {
  SafetySpotFillProgress, SafetySpotFillResult, SafetySpotFillStatus
} from '../types/safetySpotFill';
import { AdminResourceStatus } from '../enums/resourceStatus';

interface SafetySpotFillPanelProps {
  view: SafetySpotFills;
}

const INPUT_CLASS: string =
  'rounded-2xl border border-slate-600 bg-slate-900/40 px-3 py-2 text-sm text-slate-100 ' +
  'placeholder:text-slate-500 disabled:cursor-not-allowed disabled:opacity-50';

function count(value: number): string {
  return value.toLocaleString('ko-KR');
}

function scopeLabel(scope: string): string {
  if (scope === NATIONWIDE_SCOPE) {
    return '전국';
  }
  return scope;
}

function pageLabel(nextPage: number, totalPages: number | null): string {
  const donePages: number = nextPage - 1;
  if (totalPages === null) {
    return `${count(donePages)}쪽`;
  }
  return `${count(donePages)} / ${count(totalPages)}쪽`;
}

function FillResult({ result, label }: { result: SafetySpotFillResult; label: string }): ReactElement {
  return (
    <div
      data-testid="admin-fill-result"
      className="flex items-center gap-2 rounded-2xl border border-emerald-700/50 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
    >
      <CheckCircle2 className="h-4 w-4 shrink-0" />
      <span>
        {`${label} ${scopeLabel(result.scope)}: ${count(result.calls)}번 불러 `}
        <b className="tabular-nums">{count(result.saved)}</b>
        {`건 저장(받은 ${count(result.received)}건 중 중복 ${count(result.duplicated)}건) · `}
        {result.completed ? '다 받았어요' : `진행 ${pageLabel(result.nextPage, result.totalPages)}`}
      </span>
    </div>
  );
}

function FillForm({ view, selected }: { view: SafetySpotFills; selected: SafetySpotFillStatus }): ReactElement {
  const typeButtons: ReactNode[] = [];
  for (const status of view.statuses) {
    typeButtons.push(
      <button
        key={status.type}
        type="button"
        data-testid={`admin-fill-type-${status.type}`}
        aria-pressed={selected.type === status.type}
        onClick={() => view.selectType(status.type)}
        className={cn(
          'rounded-2xl border px-3 py-1.5 text-sm font-medium transition-colors',
          selected.type === status.type
            ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200'
            : 'border-slate-600 bg-slate-900/40 text-slate-300 hover:bg-slate-700',
        )}
      >
        {status.label}
      </button>,
    );
  }
  return (
    <section
      data-testid="admin-fill-form"
      className="flex flex-col gap-4 rounded-2xl border border-slate-700 bg-slate-800/60 p-5"
    >
      <div className="flex flex-wrap gap-2" role="group" aria-label="시설 종류 선택">
        {typeButtons}
      </div>
      {!selected.enabled && (
        <p data-testid="admin-fill-disabled" className="text-sm text-amber-300">
          {SafetySpotFillMessages.SOURCE_DISABLED}
        </p>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex flex-1 flex-col gap-1 text-xs text-slate-400">
          범위
          <input
            type="text"
            inputMode="numeric"
            data-testid="admin-fill-scope"
            value={selected.nationwideOnly ? '' : view.scopeInput}
            onChange={(event) => view.setScopeInput(event.target.value)}
            disabled={selected.nationwideOnly}
            placeholder={selected.nationwideOnly ? '전국만 받는 종류' : '자치단체 코드 7자리(비우면 전국)'}
            className={INPUT_CLASS}
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-slate-400">
          한 번에 부를 횟수
          <input
            type="number"
            data-testid="admin-fill-max-calls"
            min={MIN_MAX_CALLS}
            max={MAX_MAX_CALLS}
            value={view.maxCalls}
            onChange={(event) => view.setMaxCalls(event.target.valueAsNumber)}
            className={cn(INPUT_CLASS, 'w-32 tabular-nums')}
          />
        </label>
        <label className="flex items-center gap-2 py-2 text-sm text-slate-300">
          <input
            type="checkbox"
            data-testid="admin-fill-restart"
            checked={view.restart}
            onChange={(event) => view.setRestart(event.target.checked)}
          />
          처음부터 다시
        </label>
        <button
          type="button"
          data-testid="admin-fill-submit"
          onClick={() => void view.startFill()}
          disabled={!selected.enabled || view.running}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-emerald-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-600 disabled:text-slate-400"
        >
          {view.running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          {view.running ? '받는 중…' : '받기'}
        </button>
      </div>
      {view.result && <FillResult result={view.result} label={selected.label} />}
      {view.runError && (
        <div
          data-testid="admin-fill-error"
          className="flex items-center gap-2 rounded-2xl border border-red-700/50 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{view.runError}</span>
        </div>
      )}
    </section>
  );
}

function progressRow(status: SafetySpotFillStatus, fill: SafetySpotFillProgress): ReactNode {
  return (
    <tr
      key={`${status.type}:${fill.scope}`}
      data-testid={`admin-fill-${status.type}-${fill.scope}`}
      className="border-t border-slate-700"
    >
      <td className="px-3 py-2 text-slate-100">{status.label}</td>
      <td className="px-3 py-2 text-slate-300">{scopeLabel(fill.scope)}</td>
      <td className="px-3 py-2 text-right tabular-nums text-slate-200">{pageLabel(fill.nextPage, fill.totalPages)}</td>
      <td className="px-3 py-2 text-right tabular-nums text-slate-200">{count(fill.callCount)}</td>
      <td className="px-3 py-2 text-right tabular-nums text-slate-200">{count(fill.receivedCount)}</td>
      <td className="px-3 py-2 text-right tabular-nums text-emerald-300">{count(fill.savedCount)}</td>
      <td className={cn('px-3 py-2', fill.completed ? 'text-emerald-300' : 'text-amber-300')}>
        {fill.completed ? '완료' : '받는 중'}
      </td>
      <td className="px-3 py-2 text-slate-300">
        {new Date(fill.updatedAt).toLocaleString('ko-KR', { hour12: false })}
      </td>
    </tr>
  );
}

function neverFilledRow(status: SafetySpotFillStatus): ReactNode {
  return (
    <tr key={status.type} data-testid={`admin-fill-${status.type}-none`} className="border-t border-slate-700">
      <td className="px-3 py-2 text-slate-100">{status.label}</td>
      <td colSpan={7} className="px-3 py-2 text-slate-500">
        {status.enabled ? '아직 받은 적이 없어요.' : '인증키 없음'}
      </td>
    </tr>
  );
}

function FillProgressTable({ statuses }: { statuses: SafetySpotFillStatus[] }): ReactElement {
  const rows: ReactNode[] = [];
  for (const status of statuses) {
    if (status.fills.length === 0) {
      rows.push(neverFilledRow(status));
      continue;
    }
    for (const fill of status.fills) {
      rows.push(progressRow(status, fill));
    }
  }
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-700 bg-slate-800/60">
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-slate-400">
          <tr>
            <th className="px-3 py-2">종류</th>
            <th className="px-3 py-2">범위</th>
            <th className="px-3 py-2 text-right">진행</th>
            <th className="px-3 py-2 text-right">호출</th>
            <th className="px-3 py-2 text-right">받은 건수</th>
            <th className="px-3 py-2 text-right">저장 건수</th>
            <th className="px-3 py-2">상태</th>
            <th className="px-3 py-2">마지막 실행</th>
          </tr>
        </thead>
        <tbody>{rows}</tbody>
      </table>
    </div>
  );
}

export function SafetySpotFillPanel({ view }: SafetySpotFillPanelProps): ReactElement {
  if (view.status === AdminResourceStatus.ERROR) {
    return (
      <p data-testid="admin-fill-load-error" className="flex items-center gap-2 text-sm text-red-300">
        <AlertCircle className="h-4 w-4" />
        {view.error}
      </p>
    );
  }
  if (view.selected === null) {
    return (
      <p data-testid="admin-fill-loading" className="flex items-center gap-2 text-sm text-slate-400">
        <Loader2 className="h-4 w-4 animate-spin" />
        {SafetySpotFillMessages.LOADING}
      </p>
    );
  }
  return (
    <>
      <FillForm view={view} selected={view.selected} />
      <FillProgressTable statuses={view.statuses} />
    </>
  );
}
