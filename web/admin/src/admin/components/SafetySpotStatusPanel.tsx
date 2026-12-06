import { AlertCircle, AlertTriangle, Clock, Inbox, Loader2, RefreshCw, ShieldCheck } from 'lucide-react';
import { Tag, type TagBadge } from '../../common/components/ui/Tag';
import { cn } from '../../common/components/ui/utils';
import { safetySpotLabel } from '../lib/safetySpotLabels';
import { BarGroup, type BarDatum } from './StatBars';
import { summarizeCoverage, type CoverageSummary, type SafetySpotCoverage } from '../lib/coverage';
import type { SafetySpotStatus } from '../types/safetySpotStatus';
import type { ReactElement } from 'react';
import { AdminResourceStatus } from '../enums/resourceStatus';
import { SafetySpotHealth } from '../enums/safetySpot';
import { TagVariant } from '../../common/enums/tag';

interface SafetySpotStatusPanelProps {
  status: AdminResourceStatus;
  safetySpots: SafetySpotStatus[];
  // 실패했을 때만 채워진다.
  errorMessage?: string;
  onRetry: () => void;
}

/** 갱신 뱃지 — 업로드 이력이 있으면 '교체됨', 없으면 CDN 파일 그대로라 '갱신 대상 아님'. */
function refreshBadge(lastRefreshAtMs: number | null): TagBadge {
  if (lastRefreshAtMs === null) {
    return { variant: TagVariant.DEFAULT, label: '갱신 대상 아님' };
  }
  return { variant: TagVariant.MINT, label: '교체됨' };
}

/** 마지막 갱신 한 줄 — "시각 · N건". 이력이 없으면 안내. 건수만 결측(방어 파싱)이면 시각만. */
function formatRefresh(atMs: number | null, count: number | null): string {
  if (atMs === null) {
    return '갱신 이력 없음';
  }
  const time: string = new Date(atMs).toLocaleString('ko-KR', { hour12: false });
  if (count === null) {
    return time;
  }
  return `${time} · ${count.toLocaleString('ko-KR')}건`;
}

/** 전체 적재 대비 비중(0~1) → "전체의 34%". */
function formatShare(share: number): string {
  return `전체의 ${Math.round(share * 100)}%`;
}

/** 건강도 → 카드 테두리 색. empty=빨강, stale=노랑 강조, ok=기본 회색. */
function cardBorderClass(health: SafetySpotHealth): string {
  if (health === SafetySpotHealth.EMPTY) {
    return 'border-red-500/50';
  }
  if (health === SafetySpotHealth.STALE) {
    return 'border-amber-500/50';
  }
  return 'border-slate-700';
}

/**
 * 데이터 커버리지 개요 카드 — 총 적재 건수 + 건강 요약(비었/오래된 종류 수) + "점검 필요" 종류 목록.
 * "지금 데이터가 부실한 종류"를 상단에서 즉시 보이게 한다(안심앱에서 시설 0건·오래됨은 위험 신호).
 */
function SafetySpotCoverageOverview({ coverage }: { coverage: CoverageSummary }): ReactElement {
  const { totalLoaded, empty, stale, items }: CoverageSummary = coverage;
  const allHealthy: boolean = empty.length === 0 && stale.length === 0;
  const healthyCount: number = items.length - empty.length - stale.length;
  const poorLabels: string = [...empty, ...stale]
    .map((item) => safetySpotLabel(item.safetySpot.type))
    .join(', ');
  return (
    <div
      data-testid="admin-safety-spot-overview"
      className="flex flex-col gap-3 rounded-2xl border border-slate-700 bg-slate-800/60 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tag variant={TagVariant.BLUE}>데이터 커버리지</Tag>
        {allHealthy ? (
          <Tag variant={TagVariant.MINT} icon={<ShieldCheck />} className="whitespace-nowrap">
            모든 종류 최신
          </Tag>
        ) : (
          <div className="flex flex-wrap gap-2">
            {empty.length > 0 && (
              <Tag variant={TagVariant.RED} icon={<AlertTriangle />} className="whitespace-nowrap">
                {`데이터 없음 ${empty.length}종`}
              </Tag>
            )}
            {stale.length > 0 && (
              <Tag variant={TagVariant.YELLOW} icon={<Clock />} className="whitespace-nowrap">
                {`오래됨 ${stale.length}종`}
              </Tag>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span
          data-testid="admin-safety-spot-total"
          className="text-2xl font-bold tabular-nums text-emerald-300"
        >
          {totalLoaded.toLocaleString('ko-KR')}
        </span>
        <span className="text-xs text-slate-400">{`건 적재 · 전체 ${items.length}종`}</span>
        <span data-testid="admin-safety-spot-healthy" className="text-xs text-slate-400">
          {`· 정상 ${healthyCount}종`}
        </span>
      </div>

      {!allHealthy && (
        <p data-testid="admin-safety-spot-poor" className="text-xs text-slate-300">
          <span className="text-slate-400">점검 필요: </span>
          {poorLabels}
        </p>
      )}
    </div>
  );
}

function SafetySpotCard({ item }: { item: SafetySpotCoverage }): ReactElement {
  const spot: SafetySpotStatus = item.safetySpot;
  const badge: TagBadge = refreshBadge(spot.lastRefreshAtMs);
  const empty: boolean = item.health === SafetySpotHealth.EMPTY;
  const stale: boolean = item.health === SafetySpotHealth.STALE;
  return (
    <div
      data-testid={`admin-safetySpot-card-${spot.type}`}
      className={cn(
        'flex flex-col gap-3 rounded-2xl border bg-slate-800/60 p-4',
        cardBorderClass(item.health),
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <Tag variant={TagVariant.BLUE}>{safetySpotLabel(spot.type)}</Tag>
        <Tag variant={badge.variant}>{badge.label}</Tag>
      </div>

      <div className="flex flex-wrap items-baseline gap-2">
        <span
          data-testid={`admin-safetySpot-loaded-${spot.type}`}
          className={cn(
            'text-2xl font-bold tabular-nums',
            empty ? 'text-red-300' : 'text-emerald-300',
          )}
        >
          {spot.loadedCount.toLocaleString('ko-KR')}
        </span>
        <span className="text-xs text-slate-400">건 적재</span>
        {spot.loadedCount > 0 && (
          <span data-testid={`admin-safetySpot-share-${spot.type}`} className="text-xs text-slate-400">
            {formatShare(item.share)}
          </span>
        )}
        {empty && (
          <span data-testid={`admin-safetySpot-empty-${spot.type}`}>
            <Tag variant={TagVariant.RED} icon={<AlertTriangle />} className="whitespace-nowrap">
              데이터 없음
            </Tag>
          </span>
        )}
        {stale && (
          <span data-testid={`admin-safetySpot-stale-${spot.type}`}>
            <Tag variant={TagVariant.YELLOW} icon={<Clock />} className="whitespace-nowrap">
              오래됨
            </Tag>
          </span>
        )}
      </div>

      <dl className="flex flex-col gap-1.5 text-xs">
        <div className="flex justify-between gap-2">
          <dt className="text-slate-400">출처</dt>
          <dd data-testid={`admin-safetySpot-origin-${spot.type}`} className="text-right tabular-nums text-slate-200">
            {`파일 ${spot.fileCount.toLocaleString('ko-KR')} · API ${spot.apiCount.toLocaleString('ko-KR')}`}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-slate-400">마지막 갱신</dt>
          <dd className="text-right tabular-nums text-slate-300">
            {formatRefresh(spot.lastRefreshAtMs, spot.lastRefreshCount)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

/**
 * 안심시설 데이터 커버리지 패널(관리자). 프레젠테이션 전용 — 데이터/상태는 부모가 소유하고 props로 내린다.
 * 커버리지 개요(총 적재·부실 종류)·종류별 적재 건수 막대·종류별 카드(건강도·출처별 수·마지막 갱신)로
 * "어느 종류가 비었/오래됐는지"를 즉시 보이게 한다. 3상태를 반드시 그린다.
 */
export function SafetySpotStatusPanel({
  status,
  safetySpots,
  errorMessage,
  onRetry,
}: SafetySpotStatusPanelProps): ReactElement {
  if (status === AdminResourceStatus.LOADING) {
    return (
      <div
        data-testid="admin-safety-spot-status-loading"
        className="flex items-center justify-center gap-3 rounded-2xl border border-slate-700 bg-slate-800/60 py-10 text-slate-400"
      >
        <Loader2 className="h-6 w-6 animate-spin text-blue-400" />
        <p className="text-sm">시설 현황을 불러오는 중…</p>
      </div>
    );
  }

  if (status === AdminResourceStatus.ERROR) {
    return (
      <div
        data-testid="admin-safety-spot-status-error"
        className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-slate-700 bg-slate-800/60 py-10 text-center"
      >
        <AlertCircle className="h-6 w-6 text-red-400" />
        <p className="text-sm text-slate-300">{errorMessage ?? '시설 현황을 불러오지 못했어요.'}</p>
        <button
          type="button"
          data-testid="admin-safety-spot-status-retry"
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-2xl bg-slate-600 px-4 py-2 text-sm font-medium text-slate-100 hover:bg-slate-500"
        >
          <RefreshCw className="h-4 w-4" />
          다시 시도
        </button>
      </div>
    );
  }

  if (safetySpots.length === 0) {
    return (
      <div
        data-testid="admin-safety-spot-status-empty"
        className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-700 bg-slate-800/60 py-10 text-slate-400"
      >
        <Inbox className="h-6 w-6" />
        <p className="text-sm">표시할 시설 현황이 아직 없어요.</p>
      </div>
    );
  }

  const coverage: CoverageSummary = summarizeCoverage(safetySpots, Date.now());
  const barRows: BarDatum[] = coverage.items.map((item) => ({
    key: item.safetySpot.type,
    label: safetySpotLabel(item.safetySpot.type),
    count: item.safetySpot.loadedCount,
  }));

  return (
    <div data-testid="admin-safety-spot-status-panel" className="flex flex-col gap-3">
      <SafetySpotCoverageOverview coverage={coverage} />
      <BarGroup title="종류별 적재 건수" rows={barRows} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {coverage.items.map((item) => (
          <SafetySpotCard key={item.safetySpot.type} item={item} />
        ))}
      </div>
    </div>
  );
}
