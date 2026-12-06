import { AlertCircle, Loader2, MousePointerClick, Navigation, RefreshCw } from 'lucide-react';
import { cn } from '../../common/components/ui/utils';
import { ActiveSharesList } from './ActiveSharesList';
import type { ActiveShareSession } from '../types/shareStatus';
import type { ReactElement } from 'react';
import { AdminResourceStatus } from '../enums/resourceStatus';

interface ActiveUsersPanelProps {
  status: AdminResourceStatus;
  sessions: ActiveShareSession[];
  errorMessage?: string;
  onRetry: () => void;
  now?: number;
}

export function ActiveUsersPanel({
  status,
  sessions,
  errorMessage,
  onRetry,
  now,
}: ActiveUsersPanelProps): ReactElement {
  if (status === AdminResourceStatus.LOADING) {
    return (
      <div
        data-testid="admin-active-users-loading"
        className="flex items-center justify-center gap-3 rounded-2xl border border-slate-700 bg-slate-800/60 py-10 text-slate-400"
      >
        <Loader2 className="h-6 w-6 animate-spin text-blue-400" />
        <p className="text-sm">이동 중 사용자를 불러오는 중…</p>
      </div>
    );
  }

  if (status === AdminResourceStatus.ERROR) {
    return (
      <div
        data-testid="admin-active-users-error"
        className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-slate-700 bg-slate-800/60 py-10 text-center"
      >
        <AlertCircle className="h-6 w-6 text-red-400" />
        <p className="text-sm text-slate-300">
          {errorMessage ?? '이동 중 사용자를 불러오지 못했어요.'}
        </p>
        <button
          type="button"
          data-testid="admin-active-users-retry"
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-2xl bg-slate-600 px-4 py-2 text-sm font-medium text-slate-100 hover:bg-slate-500"
        >
          <RefreshCw className="h-4 w-4" />
          다시 시도
        </button>
      </div>
    );
  }

  const count: number = sessions.length;
  const active: boolean = count > 0;

  return (
    <section data-testid="admin-active-users" className="flex flex-col gap-4">
      <div className="flex items-center gap-4 rounded-2xl border border-slate-700 bg-slate-800/60 p-4">
        <span className="[&>svg]:h-6 [&>svg]:w-6 text-blue-400">
          <Navigation />
        </span>
        <div className="flex flex-col">
          <span className="text-xs text-slate-400">지금 이동 중인 사용자</span>
          <div className="flex items-baseline gap-2">
            <span
              data-testid="admin-active-users-count"
              className={cn(
                'text-3xl font-bold tabular-nums',
                active ? 'text-emerald-300' : 'text-slate-300',
              )}
            >
              {count.toLocaleString('ko-KR')}
            </span>
            <span className="text-xs text-slate-400">
              {active ? '명 공유 중' : '지금 이동 중 없음'}
            </span>
          </div>
        </div>
      </div>

      {active && (
        <p className="inline-flex items-center gap-1.5 text-xs text-slate-500">
          <MousePointerClick className="h-3.5 w-3.5" />
          목록에서 위치(좌표)를 누르면 관리자 전용 공유 화면으로 이동합니다.
        </p>
      )}

      <ActiveSharesList sessions={sessions} now={now} />
    </section>
  );
}
