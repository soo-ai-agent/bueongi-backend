import { AlertCircle, Loader2, MousePointerClick, Navigation, RefreshCw } from 'lucide-react';
import { cn } from '../../common/components/ui/utils';
import { ActiveSharesList } from './ActiveSharesList';
import type { ActiveShareSession } from '../types/shareStatus';
import type { ReactElement } from 'react';

/** 데이터 화면 3상태(로딩·에러·정상). 빈 목록(0명)은 정상 상태의 하위 케이스(ActiveSharesList가 빈 안내). */
export type ActiveUsersPanelStatus = 'loading' | 'error' | 'ready';

interface ActiveUsersPanelProps {
  status: ActiveUsersPanelStatus;
  sessions: ActiveShareSession[];
  // 실패했을 때만 채워진다.
  errorMessage?: string;
  onRetry: () => void;
  /** 상대시간/TTL 임박 판정 기준시각(기본은 렌더 시점). 테스트는 고정값을 주입한다. */
  now?: number;
}

/**
 * 현재 이동 중(위치공유 진행 중)인 사용자 목록 패널(관리자) — 프레젠테이션 전용(데이터/상태는 부모 소유).
 * 지금 이동 중인 인원 수 요약 + 안내(행을 누르면 관리자 전용 공유 화면으로 이동) + [ActiveSharesList].
 * 목록의 각 행은 `/admin/share/sessions/{token}`(비집계 관리자 미리보기)로 연결된다.
 */
export function ActiveUsersPanel({
  status,
  sessions,
  errorMessage,
  onRetry,
  now,
}: ActiveUsersPanelProps): ReactElement {
  if (status === 'loading') {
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

  if (status === 'error') {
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
      {/* 지금 이동 중 인원 요약 */}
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

      {/* 목록 → 관리자 전용 공유 화면 안내 */}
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
