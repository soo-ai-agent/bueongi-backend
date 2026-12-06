import type { ReactNode, ReactElement } from 'react';
import { AlertCircle, ChevronRight, Inbox, Loader2, MapPinOff, RefreshCw, X } from 'lucide-react';
import { StatusOverlay } from '../../common/components/banner/StatusOverlay';
import { RegionMapLevel, RegionMapMessages, RegionMapStatus } from '../enums/regionMap';
import { safetySpotLabel } from '../lib/safetySpotLabels';
import type { RegionSafetySpotMapView } from '../hooks/useRegionSafetySpotMap';
import { AdminResourceStatus } from '../enums/resourceStatus';

interface RegionSafetySpotMapPanelProps {
  map: RegionSafetySpotMapView;
}

const HINT_BY_LEVEL: Record<RegionMapLevel, RegionMapMessages> = {
  [RegionMapLevel.SIDOS]: RegionMapMessages.SIDO_HINT,
  [RegionMapLevel.DISTRICTS]: RegionMapMessages.DISTRICT_HINT,
  [RegionMapLevel.SPOTS]: RegionMapMessages.SPOT_HINT,
};

const CRUMB_LINK: string =
  'rounded px-1 py-0.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 ' +
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500';
const CRUMB_CURRENT: string = 'px-1 py-0.5 font-medium text-slate-100';

const DISTRICT_WITH_DATA: string = 'stroke-slate-900 fill-emerald-500/60 hover:fill-emerald-400/80';
const DISTRICT_WITHOUT_DATA: string = 'stroke-slate-900 fill-slate-600/70 hover:fill-slate-500/80';
// 고른 시군구는 안의 시설 점이 보이게 채움을 옅게 하고 테두리로 표시한다.
const DISTRICT_SELECTED: string = 'fill-emerald-500/10 stroke-emerald-300';

/**
 * 시군구 경계 지도 — 데이터가 있는 곳은 색칠하고 없는 곳은 회색이다. 전국 → 시도 → 시군구 안 시설 점
 * 3단계로 파고들고, 위 경로를 눌러 상위 단계로 되돌아온다.
 */
export function RegionSafetySpotMapPanel({ map }: RegionSafetySpotMapPanelProps): ReactElement {
  const selecting: boolean = map.selectedCode !== '';
  const spotsLoading: boolean = selecting && map.spotsStatus === AdminResourceStatus.LOADING;
  const spotsFailed: boolean = selecting && map.spotsStatus === AdminResourceStatus.ERROR;
  const spotsEmpty: boolean =
    selecting && map.spotsStatus === AdminResourceStatus.READY && map.spots.spots.length === 0;
  const nationwide: boolean = map.level === RegionMapLevel.SIDOS;
  /** 전국 단계는 시도 단위로, 시도 안에서는 시군구 단위로 센다. */
  const regionUnit: string = nationwide ? '시도' : '시군구';
  const shownCount: number = nationwide ? map.sidos.length : map.districts.length;
  const coveredCount: number = shownCount - map.emptyNames.length;
  const scopeName: string = map.sido === '' ? '전국' : map.sido;

  const regionShapes: ReactNode[] = [];
  if (nationwide) {
    for (const sido of map.sidos) {
      const countLabel: string = sido.hasData ? `${sido.count.toLocaleString()}개` : '데이터 없음';
      regionShapes.push(
        <path
          key={sido.sido}
          data-testid={`admin-region-map-sido-${sido.sido}`}
          data-has-data={sido.hasData ? 'true' : 'false'}
          d={sido.path}
          fillRule="evenodd"
          vectorEffect="non-scaling-stroke"
          strokeWidth={0.8}
          onClick={() => map.selectSido(sido.sido)}
          className={`cursor-pointer ${sido.hasData ? DISTRICT_WITH_DATA : DISTRICT_WITHOUT_DATA}`}
        >
          <title>{`${sido.sido} · ${countLabel}`}</title>
        </path>,
      );
    }
  }
  for (const district of nationwide ? [] : map.districts) {
    let fill: string = district.hasData ? DISTRICT_WITH_DATA : DISTRICT_WITHOUT_DATA;
    if (district.selected) {
      fill = DISTRICT_SELECTED;
    }
    const countLabel: string = district.hasData ? `${district.count.toLocaleString()}개` : '데이터 없음';
    regionShapes.push(
      <path
        key={district.code}
        data-testid={`admin-region-map-district-${district.code}`}
        data-has-data={district.hasData ? 'true' : 'false'}
        d={district.path}
        fillRule="evenodd"
        vectorEffect="non-scaling-stroke"
        strokeWidth={district.selected ? 2 : 0.6}
        onClick={() => map.selectDistrict(district.code)}
        className={`cursor-pointer ${fill}`}
      >
        <title>{`${district.sido} ${district.name} · ${countLabel}`}</title>
      </path>,
    );
  }

  const spotDots: ReactNode[] = [];
  for (const mark of map.spotMarks) {
    spotDots.push(
      <circle
        key={mark.key} cx={mark.x} cy={mark.y} r={map.spotRadius} fill={mark.color}
        className="pointer-events-none"
      />,
    );
  }

  return (
    <section
      data-testid="admin-region-map-panel"
      className="rounded-xl border border-slate-800 bg-slate-900/60"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-6 py-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">지도에서 보기</h3>
          <nav
            data-testid="admin-region-map-breadcrumb"
            aria-label="지도 단계"
            className="mt-1 flex items-center gap-0.5 text-xs"
          >
            {map.level === RegionMapLevel.SIDOS ? (
              <span className={CRUMB_CURRENT}>전국</span>
            ) : (
              <button
                type="button"
                data-testid="admin-region-map-up-nation"
                onClick={map.clearSido}
                className={CRUMB_LINK}
              >
                전국
              </button>
            )}
            {map.sido !== '' && (
              <>
                <ChevronRight className="h-3 w-3 shrink-0 text-slate-600" aria-hidden />
                {map.level === RegionMapLevel.DISTRICTS ? (
                  <span className={CRUMB_CURRENT}>{map.sido}</span>
                ) : (
                  <button
                    type="button"
                    data-testid="admin-region-map-up-sido"
                    onClick={map.clearSelection}
                    className={CRUMB_LINK}
                  >
                    {map.sido}
                  </button>
                )}
              </>
            )}
            {selecting && (
              <>
                <ChevronRight className="h-3 w-3 shrink-0 text-slate-600" aria-hidden />
                <span className={CRUMB_CURRENT}>{map.selectedName}</span>
              </>
            )}
          </nav>
          <p className="mt-1 text-xs text-slate-400">{HINT_BY_LEVEL[map.level]}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="region-map-type">시설 종류</label>
          <select
            id="region-map-type"
            data-testid="admin-region-map-type"
            value={map.type}
            onChange={(event) => map.setType(event.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
          >
            <option value="">시설 전체</option>
            {map.typeOptions.map((type) => (
              <option key={type} value={type}>{safetySpotLabel(type)}</option>
            ))}
          </select>
          {selecting && (
            <button
              type="button"
              data-testid="admin-region-map-clear"
              onClick={map.clearSelection}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-700"
            >
              <X className="h-3.5 w-3.5" aria-hidden />
              {map.selectedName} 선택 해제
            </button>
          )}
        </div>
      </header>

      <div className="relative h-[32rem] overflow-hidden bg-slate-950">
        <svg
          data-testid="admin-region-map"
          viewBox={`${map.viewBox.x} ${map.viewBox.y} ${map.viewBox.width} ${map.viewBox.height}`}
          preserveAspectRatio="xMidYMid meet"
          className="absolute inset-0 h-full w-full"
          role="img"
          aria-label={`${scopeName} ${regionUnit}별 시설 데이터 지도`}
        >
          {regionShapes}
          {spotDots}
        </svg>

        {map.status === RegionMapStatus.LOADING && (
          <StatusOverlay
            testid="admin-region-map-loading"
            icon={<Loader2 className="h-6 w-6 animate-spin text-blue-400" aria-hidden />}
            title={RegionMapMessages.LOADING_TITLE}
            desc={RegionMapMessages.LOADING_DESC}
          />
        )}

        {map.status === RegionMapStatus.UNAVAILABLE && (
          <StatusOverlay
            testid="admin-region-map-unavailable"
            icon={<MapPinOff className="h-6 w-6 text-amber-400" aria-hidden />}
            title={RegionMapMessages.SHAPES_FAILED_TITLE}
            desc={RegionMapMessages.SHAPES_FAILED_DESC}
          />
        )}

        {map.status === RegionMapStatus.READY && spotsLoading && (
          <StatusOverlay
            testid="admin-region-map-spots-loading"
            icon={<Loader2 className="h-6 w-6 animate-spin text-blue-400" aria-hidden />}
            title={RegionMapMessages.SPOTS_LOADING_TITLE}
            desc={RegionMapMessages.SPOTS_LOADING_DESC}
          />
        )}

        {map.status === RegionMapStatus.READY && spotsFailed && (
          <StatusOverlay
            testid="admin-region-map-spots-error"
            icon={<AlertCircle className="h-6 w-6 text-rose-400" aria-hidden />}
            title={RegionMapMessages.SPOTS_FAILED}
            desc={map.spotsError ?? RegionMapMessages.SPOTS_FAILED}
            action={
              <button
                type="button"
                data-testid="admin-region-map-spots-retry"
                onClick={map.reloadSpots}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-800 px-3 py-1.5 text-sm text-rose-100 hover:bg-rose-900/40"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden />
                다시 시도
              </button>
            }
          />
        )}

        {map.status === RegionMapStatus.READY && spotsEmpty && (
          <StatusOverlay
            testid="admin-region-map-spots-empty"
            icon={<Inbox className="h-6 w-6 text-slate-400" aria-hidden />}
            title={RegionMapMessages.SPOTS_EMPTY_TITLE}
            desc={RegionMapMessages.SPOTS_EMPTY_DESC}
          />
        )}
      </div>

      <footer className="flex flex-col gap-2 border-t border-slate-800 px-6 py-3 text-xs">
        <div data-testid="admin-region-map-coverage" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-300">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500/60" aria-hidden />
            데이터 있음 <span className="tabular-nums text-slate-100">{coveredCount}곳</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-slate-600/70" aria-hidden />
            데이터 없음 <span className="tabular-nums text-slate-100">{map.emptyNames.length}곳</span>
          </span>
          <span className="text-slate-500">{scopeName} {regionUnit} {shownCount}곳 기준</span>
        </div>
        {map.emptyNames.length > 0 && (
          <p data-testid="admin-region-map-empty-list" className="text-slate-400">
            데이터 없는 {regionUnit}: {map.emptyNames.join(', ')}
          </p>
        )}
        {map.unmapped !== '' && (
          <p data-testid="admin-region-map-unmapped" className="text-slate-400">{map.unmapped}</p>
        )}
        {map.notOnMap && (
          <p data-testid="admin-region-map-not-on-map" className="font-medium text-amber-300">
            {RegionMapMessages.NOT_ON_MAP}
          </p>
        )}
        {map.legend.length > 0 && (
          <ul data-testid="admin-region-map-legend" className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {map.legend.map((item) => (
              <li key={item.type} className="flex items-center gap-1.5 text-slate-300">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: item.color }}
                  aria-hidden
                />
                {item.label}
                <span className="tabular-nums text-slate-500">{item.count.toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
        {map.truncation !== '' && (
          <p data-testid="admin-region-map-truncated" className="font-medium text-amber-300">
            {map.truncation}
          </p>
        )}
        {map.selectedMissingFromTable && (
          <p data-testid="admin-region-map-out-of-filter" className="text-slate-400">
            {RegionMapMessages.OUT_OF_FILTER}
          </p>
        )}
        <p className="text-slate-600">
          경계: 통계청 SGIS 행정동 경계 · vuski/admdongkor 가공 (CC BY 4.0)
        </p>
      </footer>
    </section>
  );
}
