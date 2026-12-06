import type { ReactElement } from 'react';
/**
 * 관리자 패널 공용 인라인 막대 — 차트 라이브러리 없이 CSS 너비로 값 크기를 표기한다.
 * 추천 통계(RouteStatsPanel)와 시설 현황(SafetySpotStatusPanel)이 같은 표기를 공유한다(중복 제거).
 */

/** 막대 한 줄의 데이터 — key(리스트 키)·label(왼쪽 라벨)·count(값). */
export interface BarDatum {
  key: string;
  label: string;
  count: number;
}

/** 인라인 CSS 막대 한 줄 — 너비 = count/max*100%. recharts 등 차트 의존성 미도입. */
export function StatBar({ label, count, max }: { label: string; count: number; max: number }): ReactElement {
  const widthPct: number = max > 0 ? Math.round((count / max) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="w-20 shrink-0 truncate text-xs text-slate-300" title={label}>
        {label}
      </span>
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-700">
        <div className="h-full rounded-full bg-emerald-400" style={{ width: `${widthPct}%` }} />
      </div>
      <span className="w-12 shrink-0 text-right text-xs tabular-nums text-slate-200">
        {count.toLocaleString('ko-KR')}
      </span>
    </div>
  );
}

/** 제목 + 막대 목록 카드. 행이 없으면 안내 문구를 렌더한다(부분 결측 방어). */
export function BarGroup({ title, rows }: { title: string; rows: BarDatum[] }): ReactElement {
  const max: number = rows.reduce((acc, row) => Math.max(acc, row.count), 0);
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-700 bg-slate-800/60 p-4">
      <h3 className="text-xs font-semibold text-slate-400">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-xs text-slate-500">집계된 데이터가 없어요.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {rows.map((row) => (
            <StatBar key={row.key} label={row.label} count={row.count} max={max} />
          ))}
        </div>
      )}
    </div>
  );
}
