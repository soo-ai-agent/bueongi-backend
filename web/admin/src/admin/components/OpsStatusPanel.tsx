import { AlertCircle, Loader2, RefreshCw, Share2 } from 'lucide-react';
import { cn } from '../../common/components/ui/utils';
import { ActiveSharesList } from './ActiveSharesList';
import type { ActiveShareSession, ShareStatus } from '../types/shareStatus';
import type { ReactElement } from 'react';
import { AdminResourceStatus } from '../enums/resourceStatus';

interface OpsStatusPanelProps {
  status: AdminResourceStatus;
  share: ShareStatus;
  // 세션 목록은 별도 조회라 아직 안 왔을 수 있다.
  sessions?: ActiveShareSession[];
  // 실패했을 때만 채워진다.
  errorMessage?: string;
  onRetry: () => void;
  /** 이동 중 세션 상세 목록 렌더 여부(기본 true). 전용 '이동 중 사용자' 페이지가 목록을 소유하면 false로 숨긴다. */
  showSessions?: boolean;
}

/** 활성 위치공유 세션 수 게이지. 0이면 "지금 공유 중 없음"으로 안내(값은 중립색, >0은 강조색). */
function ShareGauge({ share }: { share: ShareStatus }): ReactElement {
  const active: boolean = share.activeSessions > 0;
  return (
    <div
      data-testid="admin-share-status-gauge"
      className="flex items-center gap-4 rounded-2xl border border-slate-700 bg-slate-800/60 p-4"
    >
      <span className="[&>svg]:h-6 [&>svg]:w-6 text-blue-400">
        <Share2 />
      </span>
      <div className="flex flex-col">
        <span className="text-xs text-slate-400">활성 위치공유 세션</span>
        <div className="flex items-baseline gap-2">
          <span
            data-testid="admin-share-active-sessions"
            className={cn(
              'text-3xl font-bold tabular-nums',
              active ? 'text-emerald-300' : 'text-slate-300',
            )}
          >
            {share.activeSessions.toLocaleString('ko-KR')}
          </span>
          <span className="text-xs text-slate-400">
            {active ? '개 진행 중' : '지금 공유 중 없음'}
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * 위치공유 현황 패널(관리자). 프레젠테이션 전용 — 데이터/상태는 부모가 소유하고 props로 내린다.
 * 3상태를 반드시 그린다.
 */
export function OpsStatusPanel({
  status,
  share,
  sessions = [],
  errorMessage,
  onRetry,
  showSessions = true,
}: OpsStatusPanelProps): ReactElement {
  if (status === AdminResourceStatus.LOADING) {
    return (
      <div
        data-testid="admin-ops-status-loading"
        className="flex items-center justify-center gap-3 rounded-2xl border border-slate-700 bg-slate-800/60 py-10 text-slate-400"
      >
        <Loader2 className="h-6 w-6 animate-spin text-blue-400" />
        <p className="text-sm">운영 현황을 불러오는 중…</p>
      </div>
    );
  }

  if (status === AdminResourceStatus.ERROR) {
    return (
      <div
        data-testid="admin-ops-status-error"
        className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-slate-700 bg-slate-800/60 py-10 text-center"
      >
        <AlertCircle className="h-6 w-6 text-red-400" />
        <p className="text-sm text-slate-300">{errorMessage ?? '운영 현황을 불러오지 못했어요.'}</p>
        <button
          type="button"
          data-testid="admin-ops-status-retry"
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-2xl bg-slate-600 px-4 py-2 text-sm font-medium text-slate-100 hover:bg-slate-500"
        >
          <RefreshCw className="h-4 w-4" />
          다시 시도
        </button>
      </div>
    );
  }

  return (
    <div data-testid="admin-ops-status-panel" className="flex flex-col gap-3">
      <ShareGauge share={share} />
      {showSessions && <ActiveSharesList sessions={sessions} />}
    </div>
  );
}
