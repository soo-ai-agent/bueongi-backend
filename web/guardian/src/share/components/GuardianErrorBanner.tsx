/** 하단 연결 오류 배너 — 마지막 위치(지도)는 유지한 채 수동 새로고침을 유도한다. */
import { RefreshCw } from 'lucide-react';
import type { ReactElement } from 'react';

export function GuardianErrorBanner({ onRetry }: { onRetry: () => void }): ReactElement {
  return (
    <div className="absolute inset-x-0 bottom-0 z-30 p-4">
      <div className="bg-slate-700/95 border border-slate-600 rounded-2xl p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-slate-200 text-sm">
          <RefreshCw className="w-4 h-4 text-amber-300" />
          연결이 일시적으로 끊겼어요.
        </div>
        <button
          data-testid="guardian-retry"
          onClick={onRetry}
          className="px-3 py-1.5 rounded-full bg-blue-500 text-white text-sm font-medium active:scale-95"
        >
          새로고침
        </button>
      </div>
    </div>
  );
}
