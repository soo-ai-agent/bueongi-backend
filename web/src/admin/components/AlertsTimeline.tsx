import { Tag } from '../../common/components/ui/Tag';
import { cn } from '../../common/components/ui/utils';

import { formatRelativeTime, SEVERITY_TAG_VARIANT } from '../lib/alertCategory';
import type { AdminAlert, AlertSeverity } from '../types/alerts';

/**
 * 장애 알림 타임라인(최근순) — 각 알림을 카테고리 태그 + 상대시간(절대시각 hover) + 제목·상세 + 원본 key 로 그린다.
 * 프레젠테이션 전용. 순서는 상위(서버 최신순)를 신뢰하며 첫 항목(가장 최근)만 강조한다.
 */

const SEVERITY_ACCENT: Record<AlertSeverity, string> = {
  critical: 'border-l-red-400',
  degraded: 'border-l-blue-400',
  unknown: 'border-l-slate-500',
};

function formatAbsoluteTime(epochMs: number): string {
  if (!epochMs) {
    return '시각 미상';
  }
  return new Date(epochMs).toLocaleString('ko-KR', { hour12: false });
}

function AlertTimelineItem({ alert, isLatest }: { alert: AdminAlert; isLatest: boolean }) {
  return (
    <li
      className={cn(
        'flex flex-col gap-1.5 rounded-2xl border border-l-2 border-slate-700 bg-slate-800/60 p-3',
        SEVERITY_ACCENT[alert.severity],
        isLatest && 'ring-1 ring-slate-500',
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Tag variant={SEVERITY_TAG_VARIANT[alert.severity]}>{alert.label}</Tag>
        {isLatest && <span className="text-xs font-semibold text-emerald-300">최근</span>}
        <time
          dateTime={alert.atEpochMs ? new Date(alert.atEpochMs).toISOString() : undefined}
          title={formatAbsoluteTime(alert.atEpochMs)}
          className="ml-auto text-xs text-slate-400"
        >
          {formatRelativeTime(alert.atEpochMs)}
        </time>
      </div>
      <p className="text-sm font-medium text-slate-100">{alert.title || '(제목 없음)'}</p>
      {alert.detail && <p className="text-xs leading-relaxed text-slate-400">{alert.detail}</p>}
      <span className="text-xs text-slate-500">{alert.key}</span>
    </li>
  );
}

export function AlertsTimeline({ alerts }: { alerts: AdminAlert[] }) {
  return (
    <ol data-testid="admin-alerts-timeline" className="flex flex-col gap-2">
      {alerts.map((alert, index) => (
        <AlertTimelineItem
          key={`${alert.atEpochMs}-${alert.key}-${index}`}
          alert={alert}
          isLatest={index === 0}
        />
      ))}
    </ol>
  );
}
