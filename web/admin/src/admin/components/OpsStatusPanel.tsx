import { AlertCircle, Inbox, Loader2, RefreshCw, Share2 } from 'lucide-react';
import { Tag } from '../../common/components/ui/Tag';
import { cn } from '../../common/components/ui/utils';
import { BarGroup, type BarDatum } from './StatBars';
import { ActiveSharesList } from './ActiveSharesList';
import { AlertsTimeline } from './AlertsTimeline';
import {
  ALERT_SEVERITY_LABEL, ALERT_SEVERITY_ORDER, SEVERITY_TAG_VARIANT, summarizeAlertCategories, summarizeAlertSeverities
} from '../lib/alertCategory';
import type { AdminAlert } from '../types/alerts';
import type { ActiveShareSession, ShareStatus } from '../types/shareStatus';

/** 데이터 화면 3상태(로딩·에러·정상). 빈 알림은 정상 상태의 하위 케이스(정상 신호 안내). */
export type OpsStatusPanelStatus = 'loading' | 'error' | 'ready';

export type OpsSection = 'all' | 'share' | 'alerts';

interface OpsStatusPanelProps {
  /** URL 로 나뉜 화면 중 어느 쪽인가. 'all' 은 한 화면에 다 그린다(개요 등). */
  section?: OpsSection;
  status: OpsStatusPanelStatus;
  share: ShareStatus;
  // 세션 목록은 별도 조회라 아직 안 왔을 수 있다.
  sessions?: ActiveShareSession[];
  alerts: AdminAlert[];
  // 실패했을 때만 채워진다.
  errorMessage?: string;
  onRetry: () => void;
  /** 이동 중 세션 상세 목록 렌더 여부(기본 true). 전용 '이동 중 사용자' 페이지가 목록을 소유하면 false로 숨긴다. */
  showSessions?: boolean;
}

/** 활성 위치공유 세션 수 게이지. 0이면 "지금 공유 중 없음"으로 안내(값은 중립색, >0은 강조색). */
function ShareGauge({ share }: { share: ShareStatus }) {
  const active = share.activeSessions > 0;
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

/** 장애 알림이 하나도 없을 때의 정상 신호 안내(에러가 아님). */
function AlertsEmpty() {
  return (
    <div
      data-testid="admin-alerts-empty"
      className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-800/60 py-10 text-center text-slate-400"
    >
      <Inbox className="h-6 w-6" />
      <p className="text-sm">최근 장애 알림 없음</p>
      <p className="text-xs text-slate-500">외부 API·서비스 이상이 감지되면 여기에 쌓여요.</p>
    </div>
  );
}

/**
 * 심각도 한눈 요약 스트립 — 즉시 확인(critical)·부분 장애(degraded)·기타(unknown) 건수를 색 태그로 묶어
 * "지금 조치가 필요한가?"를 카테고리 막대보다 먼저 답한다. 0건 버킷은 생략한다.
 */
function AlertSeverityStrip({ alerts }: { alerts: AdminAlert[] }) {
  const summary = summarizeAlertSeverities(alerts);
  const rows = ALERT_SEVERITY_ORDER.filter((severity) => summary[severity] > 0);
  return (
    <div data-testid="admin-alerts-severity-summary" className="flex flex-wrap items-center gap-2">
      {rows.map((severity) => (
        <Tag key={severity} variant={SEVERITY_TAG_VARIANT[severity]}>
          {`${ALERT_SEVERITY_LABEL[severity]} ${summary[severity].toLocaleString('ko-KR')}`}
        </Tag>
      ))}
    </div>
  );
}

/** 장애 알림 요약 — 심각도 스트립 + 카테고리별 발생 건수 분포(막대) + 최근순 타임라인. 알림이 1건 이상일 때만 렌더한다. */
function AlertsSection({ alerts }: { alerts: AdminAlert[] }) {
  const distributionRows: BarDatum[] = summarizeAlertCategories(alerts).map((category) => ({
    key: category.id,
    label: category.label,
    count: category.count,
  }));
  return (
    <div data-testid="admin-alerts-section" className="flex flex-col gap-3">
      <AlertSeverityStrip alerts={alerts} />
      <BarGroup title="장애 유형별 발생 건수" rows={distributionRows} />
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-xs font-semibold text-slate-400">최근 장애 알림</h3>
          <span className="text-xs tabular-nums text-slate-400">{`총 ${alerts.length.toLocaleString('ko-KR')}건`}</span>
        </div>
        <AlertsTimeline alerts={alerts} />
      </div>
    </div>
  );
}

/**
 * 위치공유 현황 + 장애 알림 이력 패널(관리자). 프레젠테이션 전용 — 데이터/상태는 부모가 소유하고 props로 내린다.
 * 활성 세션 수 게이지 + 장애 알림(유형별 분포 막대 + 최근순 타임라인). 알림 0건이면 "최근 장애 알림 없음"(정상 신호).
 * 3상태를 반드시 그린다.
 */
export function OpsStatusPanel({
  status,
  share,
  sessions = [],
  alerts,
  errorMessage,
  onRetry,
  showSessions = true,
  section = 'all',
}: OpsStatusPanelProps) {
  if (status === 'loading') {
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

  if (status === 'error') {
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
      {section !== 'alerts' && <ShareGauge share={share} />}
      {section !== 'alerts' && showSessions && <ActiveSharesList sessions={sessions} />}
      {section !== 'share' &&
        (alerts.length === 0 ? <AlertsEmpty /> : <AlertsSection alerts={alerts} />)}
    </div>
  );
}
