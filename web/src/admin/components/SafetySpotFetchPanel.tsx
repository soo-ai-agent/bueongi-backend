import type { ReactNode } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { safetySpotLabel } from '../lib/safetySpotLabels';
import type { AdminResourceStatus } from '../hooks/useAdminResource';
import type { SafetySpotFetchStatus } from '../types/safetySpotFetch';

interface SafetySpotFetchPanelProps {
  status: AdminResourceStatus;
  fetches: SafetySpotFetchStatus[];
  // 실패했을 때만 채워진다.
  errorMessage?: string;
}

function scopeLabel(scope: string): string {
  if (scope === 'nationwide') {
    return '전국';
  }
  return scope;
}

export function SafetySpotFetchPanel({ status, fetches, errorMessage }: SafetySpotFetchPanelProps) {
  if (status === 'error') {
    return (
      <p className="flex items-center gap-2 text-sm text-red-300">
        <AlertCircle className="h-4 w-4" />
        {errorMessage}
      </p>
    );
  }
  if (status === 'loading' && fetches.length === 0) {
    return (
      <p className="flex items-center gap-2 text-sm text-slate-400">
        <Loader2 className="h-4 w-4 animate-spin" />
        불러오는 중…
      </p>
    );
  }
  if (fetches.length === 0) {
    return (
      <p data-testid="admin-fetch-empty" className="text-sm text-slate-400">
        서버가 뜬 뒤 외부 수집 호출이 없습니다. 집계는 메모리 보관이라 서버를 재시작하면 0부터 다시 셉니다.
      </p>
    );
  }
  const rows: ReactNode[] = [];
  for (const fetch of fetches) {
    rows.push(
      <tr key={fetch.type} data-testid={`admin-fetch-${fetch.type}`} className="border-t border-slate-700">
        <td className="px-3 py-2 text-slate-100">{safetySpotLabel(fetch.type)}</td>
        <td className="px-3 py-2 text-right tabular-nums text-emerald-300">{fetch.successCount.toLocaleString('ko-KR')}</td>
        <td className="px-3 py-2 text-right tabular-nums text-red-300">{fetch.failureCount.toLocaleString('ko-KR')}</td>
        <td className="px-3 py-2 text-slate-300">{new Date(fetch.lastAtMs).toLocaleString('ko-KR', { hour12: false })}</td>
        <td className="px-3 py-2 text-slate-300">{scopeLabel(fetch.lastScope)}</td>
        <td className="px-3 py-2 text-right tabular-nums text-slate-200">
          {fetch.lastReceivedCount !== null ? fetch.lastReceivedCount.toLocaleString('ko-KR') : '—'}
        </td>
      </tr>,
    );
  }
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-700 bg-slate-800/60">
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-slate-400">
          <tr>
            <th className="px-3 py-2">종류</th>
            <th className="px-3 py-2 text-right">성공</th>
            <th className="px-3 py-2 text-right">실패</th>
            <th className="px-3 py-2">마지막 호출</th>
            <th className="px-3 py-2">마지막 범위</th>
            <th className="px-3 py-2 text-right">마지막 수집 건수</th>
          </tr>
        </thead>
        <tbody>{rows}</tbody>
      </table>
    </div>
  );
}
