import { AlertCircle, Inbox, Loader2, RefreshCw, Search } from 'lucide-react';
import { safetySpotLabel } from '../lib/safetySpotLabels';
import { sortedTypeKeys } from '../lib/regionSafetySpots';
import type { RegionSafetySpotRow } from '../types/regionSafetySpot';
import type { ReactElement } from 'react';
import { AdminResourceStatus } from '../enums/resourceStatus';

interface RegionSafetySpotPanelProps {
  status: AdminResourceStatus;
  regions: RegionSafetySpotRow[];
  keyword: string;
  onKeywordChange: (keyword: string) => void;
  sidos: string[];
  sido: string;
  onSidoChange: (sido: string) => void;
  // 실패했을 때만 채워진다.
  errorMessage?: string;
  onRetry: () => void;
  /** 지도에서 고른 시군구로 이어지는 지역 코드. 한 시군구에 여러 행이 이어질 수 있다. */
  selectedCodes: string[];
  onSelectRegion: (code: string) => void;
}

const UNKNOWN_REGION_CODE: string = 'unknown';

/** 건수 셀 — 0은 '·' 로 눌러 데이터 없는 칸이 한눈에 비어 보이게 한다. */
function CountCell({ value, valueClassName }: { value: number; valueClassName: string }): ReactElement {
  return (
    <td className={`px-3 py-2.5 text-right tabular-nums ${valueClassName}`}>
      {value ? value.toLocaleString() : <span className="text-slate-600">·</span>}
    </td>
  );
}

/**
 * 자치단체별 적재 건수 표. 어느 지역이 비었는지 찾는 화면이라 검색과 합계를 함께 둔다.
 * 나열은 큰 도시부터(특별시·광역시 → 도), 같은 시도 안에서는 적재가 많은 곳부터다.
 */
export function RegionSafetySpotPanel({
  status, regions, keyword, onKeywordChange, sidos, sido, onSidoChange, errorMessage, onRetry,
  selectedCodes, onSelectRegion,
}: RegionSafetySpotPanelProps): ReactElement {
  if (status === AdminResourceStatus.LOADING) {
    return (
      <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-6">
        <p className="flex items-center gap-2 text-sm text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          지역별 현황을 불러오는 중…
        </p>
      </section>
    );
  }

  if (status === AdminResourceStatus.ERROR) {
    return (
      <section className="rounded-xl border border-rose-900/60 bg-rose-950/20 p-6">
        <p className="flex items-center gap-2 text-sm text-rose-200">
          <AlertCircle className="h-4 w-4" aria-hidden />
          {errorMessage ?? '지역별 현황을 불러오지 못했어요.'}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-rose-800 px-3 py-1.5 text-sm text-rose-100 hover:bg-rose-900/40"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden />
          다시 시도
        </button>
      </section>
    );
  }

  const typeKeys: string[] = sortedTypeKeys(regions);

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/60">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-6 py-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">지역별 적재 현황</h3>
          <p className="mt-0.5 text-xs text-slate-400">
            자치단체 {regions.length.toLocaleString()}곳 · 큰 도시부터 · 지역을 모르는 지점은 &lsquo;지역 미상&rsquo;으로 모읍니다.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="region-sido">시도 선택</label>
        <select
          id="region-sido"
          value={sido}
          onChange={(event) => onSidoChange(event.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
        >
          <option value="">시도 전체</option>
          {sidos.map((name) => (
            <option key={name} value={name}>{name}</option>
          ))}
        </select>
        <label className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden />
          <input
            type="search"
            value={keyword}
            onChange={(event) => onKeywordChange(event.target.value)}
            placeholder="지역 이름·코드 검색"
            aria-label="지역 검색"
            className="w-60 rounded-lg border border-slate-700 bg-slate-950/60 py-2 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
          />
        </label>
        </div>
      </header>

      {regions.length === 0 ? (
        <p className="flex items-center gap-2 px-6 py-10 text-sm text-slate-400">
          <Inbox className="h-4 w-4" aria-hidden />
          {keyword || sido ? '조건에 맞는 지역이 없어요.' : '적재된 지역 데이터가 없어요.'}
        </p>
      ) : (
        // 262행이라 표만 스크롤시킨다 — 페이지가 1만 픽셀이 되면 헤더·검색이 화면 밖으로 나간다.
        <div className="max-h-[32rem] overflow-auto">
          <table className="w-full min-w-4xl text-sm">
            <thead>
              <tr className="sticky top-0 border-b border-slate-800 bg-slate-900 text-left text-xs text-slate-400">
                <th scope="col" className="px-6 py-3 font-medium">지역</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">합계</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">파일</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">API</th>
                {typeKeys.map((type) => (
                  <th key={type} scope="col" className="px-3 py-3 text-right font-medium whitespace-nowrap">
                    {safetySpotLabel(type)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {regions.map((region) => {
                const selected: boolean = selectedCodes.includes(region.code);
                return (
                  <tr
                    key={region.code}
                    data-testid={`admin-region-row-${region.code}`}
                    data-selected={selected ? 'true' : 'false'}
                    className={
                      selected
                        ? 'border-b border-emerald-500/40 bg-emerald-500/10 last:border-0'
                        : 'border-b border-slate-800/60 last:border-0 hover:bg-slate-800/30'
                    }
                  >
                    <th scope="row" className="px-6 py-2.5 text-left font-normal">
                      {/* 이름을 누르면 지도가 그 지역으로 간다 — 표와 지도가 같은 선택을 공유한다. */}
                      <button
                        type="button"
                        onClick={() => onSelectRegion(region.code)}
                        aria-pressed={selected}
                        className="rounded text-left hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                      >
                        <span className="text-slate-100">
                          {region.code === UNKNOWN_REGION_CODE ? '지역 미상' : region.name}
                        </span>
                        {region.sido ? <span className="ml-2 text-xs text-slate-500">{region.sido}</span> : null}
                      </button>
                    </th>
                    <td className="px-3 py-2.5 text-right font-semibold text-emerald-300 tabular-nums">
                      {region.total.toLocaleString()}
                    </td>
                    <CountCell value={region.fileCount} valueClassName="text-slate-300" />
                    <CountCell value={region.apiCount} valueClassName="text-sky-300" />
                    {typeKeys.map((type) => (
                      <CountCell key={type} value={region.counts[type] ?? 0} valueClassName="text-slate-300" />
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
