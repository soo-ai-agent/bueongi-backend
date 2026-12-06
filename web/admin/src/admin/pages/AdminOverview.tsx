import { useCallback } from 'react';
import { AlertCircle, ArrowRight, Loader2, RefreshCw } from 'lucide-react';
import { Link } from 'react-router';
import { AdminPage } from './AdminPage';
import { getShareStatus } from '../services/shareStatus';
import { useAdminResource } from '../hooks/useAdminResource';
import type { ShareStatus } from '../types/shareStatus';
import type { ReactElement } from 'react';
import type { AdminResource } from '../hooks/useAdminResource';
import { AdminResourceStatus } from '../enums/resourceStatus';

const EMPTY_SHARE_STATUS: ShareStatus = { activeSessions: 0 };

/** 개요 요약 카드 한 장 — 라벨 + 큰 수치 + 상세 페이지 링크. */
function OverviewCard({
  label,
  value,
  to,
  cta,
}: {
  label: string;
  value: number;
  to: string;
  cta: string;
}): ReactElement {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-700 bg-slate-800/60 p-4">
      <span className="text-xs text-slate-400">{label}</span>
      <span className="text-3xl font-bold tabular-nums text-emerald-300">
        {value.toLocaleString('ko-KR')}
      </span>
      <Link
        to={to}
        className="mt-auto inline-flex items-center gap-1 text-xs font-medium text-blue-300 hover:text-blue-200"
      >
        {cta}
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

/**
 * 개요(index) — 기존 서비스(getShareStatus)에서 이미 오는 값만 요약 카드로 보여주고 상세 페이지로 링크한다.
 * 신규 백엔드 호출 없이 가볍게 시작점만 제공한다(이후 페이지별로 확장). 3상태(로딩·에러·정상)를 그린다.
 */
export function AdminOverview(): ReactElement {
  const load: (signal: AbortSignal) => Promise<ShareStatus> = useCallback((signal: AbortSignal) => getShareStatus({ signal }), []);
  const { data, status, error, reload }: AdminResource<ShareStatus> = useAdminResource(
    load,
    EMPTY_SHARE_STATUS,
    '개요를 불러오지 못했어요.',
  );

  return (
    <AdminPage
      title="개요"
      description="운영 현황 요약 — 항목을 눌러 상세 페이지로 이동하세요."
      onReload={reload}
      reloading={status === AdminResourceStatus.LOADING}
    >
      {status === AdminResourceStatus.LOADING && (
        <div
          data-testid="admin-overview-loading"
          className="flex items-center justify-center gap-3 rounded-2xl border border-slate-700 bg-slate-800/60 py-10 text-slate-400"
        >
          <Loader2 className="h-6 w-6 animate-spin text-blue-400" />
          <p className="text-sm">개요를 불러오는 중…</p>
        </div>
      )}

      {status === AdminResourceStatus.ERROR && (
        <div
          data-testid="admin-overview-error"
          className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-slate-700 bg-slate-800/60 py-10 text-center"
        >
          <AlertCircle className="h-6 w-6 text-red-400" />
          <p className="text-sm text-slate-300">{error ?? '개요를 불러오지 못했어요.'}</p>
          <button
            type="button"
            data-testid="admin-overview-retry"
            onClick={reload}
            className="inline-flex items-center gap-2 rounded-2xl bg-slate-600 px-4 py-2 text-sm font-medium text-slate-100 hover:bg-slate-500"
          >
            <RefreshCw className="h-4 w-4" />
            다시 시도
          </button>
        </div>
      )}

      {status === AdminResourceStatus.READY && (
        <div data-testid="admin-overview-cards" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <OverviewCard
            label="활성 공유 세션"
            value={data.activeSessions}
            to="/admin/share"
            cta="위치공유"
          />
        </div>
      )}
    </AdminPage>
  );
}
