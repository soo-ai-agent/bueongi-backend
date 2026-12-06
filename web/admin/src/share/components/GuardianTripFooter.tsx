import type { ReactElement } from 'react';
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
