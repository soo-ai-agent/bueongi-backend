import type { ReactElement } from 'react';
/** 하단 이동 요약 — 목적지·남은 거리/시간(stale이면 마지막 갱신 기준 병기)·마지막 갱신 시각을 표시한다. */
export function GuardianTripFooter({
  destinationName,
  remainingText,
  remainingIsStale,
  updatedAtText,
}: {
  destinationName: string | null;
  remainingText: string | null;
  remainingIsStale: boolean;
  updatedAtText: string;
}): ReactElement {
  return (
    <div className="px-4 py-3 border-t border-slate-700 bg-slate-800 flex flex-col gap-2">
      {destinationName && (
        <div className="flex items-center justify-between gap-3">
          <span className="text-slate-400 text-sm shrink-0">목적지</span>
          <span
            className="text-slate-100 font-medium text-sm truncate"
            data-testid="guardian-destination"
          >
            {destinationName}
          </span>
        </div>
      )}
      {remainingText && (
        <div className="flex items-center justify-between gap-3">
          <span className="text-slate-400 text-sm shrink-0">남은 거리·시간</span>
          {/* stale(갱신 끊김)이면 라이브 카운트다운을 멈추고 마지막 값에 '마지막 갱신 기준'을 병기·흐림 처리해
              오정보(실시간 잔여로 오인)를 막는다 — stale 배너 체계와 일관. */}
          <span
            className={`font-medium text-sm ${remainingIsStale ? 'text-slate-400' : 'text-slate-100'}`}
            data-testid="guardian-remaining"
          >
            {remainingText}
            {remainingIsStale && <span className="text-slate-500"> · 마지막 갱신 기준</span>}
          </span>
        </div>
      )}
      <div className="flex items-center justify-between gap-3">
        <span className="text-slate-400 text-sm shrink-0">마지막 갱신</span>
        <span className="text-slate-100 font-medium text-sm" data-testid="guardian-updated-at">
          {updatedAtText}
        </span>
      </div>
    </div>
  );
}
