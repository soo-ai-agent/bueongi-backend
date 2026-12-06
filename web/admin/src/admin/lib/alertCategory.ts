import type { TagVariant } from '../../common/components/ui/Tag';
import type { AdminAlert, AlertSeverity } from '../types/alerts';

/**
 * 장애 알림 집계·상대시간 — OpsStatusPanel의 순수 표현 로직(프레젠테이션 전용, 서버 호출 없음).
 * 알림의 종류·이름·심각도는 서버(AlertCategory)가 실어 보낸 값을 그대로 쓴다.
 */

/**
 * 심각도 → Tag 색(단일 출처) — critical 빨강, degraded 파랑, unknown 회색 테두리.
 * 타임라인 항목 태그와 심각도 요약 스트립이 같은 매핑을 공유한다(색 드리프트 방지, 토큰 4색만).
 */
export const SEVERITY_TAG_VARIANT: Record<AlertSeverity, TagVariant> = {
  critical: 'red',
  degraded: 'blue',
  unknown: 'outline',
};

/** 심각도 → 짧은 한국어 라벨(요약 스트립 표기용) — 운영자가 조치 시급성을 한눈에 읽도록. */
export const ALERT_SEVERITY_LABEL: Record<AlertSeverity, string> = {
  critical: '즉시 확인',
  degraded: '부분 장애',
  unknown: '기타',
};

export interface AlertCategoryCount {
  /** 알림 종류 key(서버 category). */
  id: string;
  label: string;
  severity: AlertSeverity;
  count: number;
}

/** 카테고리별 발생 건수 집계(건수 내림차순, 동수는 라벨 오름차순). 분포 막대의 입력. */
export function summarizeAlertCategories(alerts: AdminAlert[]): AlertCategoryCount[] {
  const byId: Map<string, AlertCategoryCount> = new Map<string, AlertCategoryCount>();
  for (const alert of alerts) {
    const existing: AlertCategoryCount | undefined = byId.get(alert.category);
    if (existing) {
      existing.count += 1;
    } else {
      byId.set(alert.category, { id: alert.category, label: alert.label, severity: alert.severity, count: 1 });
    }
  }
  return [...byId.values()].sort(
    (a, b) => b.count - a.count || a.label.localeCompare(b.label, 'ko'),
  );
}

/** 심각도 3버킷 집계 — 즉시 확인(critical)·부분 장애(degraded)·기타(unknown) 건수와 총계. 심각도 요약 스트립의 입력. */
export interface AlertSeveritySummary {
  critical: number;
  degraded: number;
  unknown: number;
  total: number;
}

/** 심각도 요약 스트립 표시 순서 — 시급한 것부터(critical → degraded → unknown). */
export const ALERT_SEVERITY_ORDER: AlertSeverity[] = ['critical', 'degraded', 'unknown'];

/** 알림들을 심각도 버킷으로 집계한다(서버가 정한 severity 기준). 0건 버킷도 키는 유지, total 은 전체 건수. */
export function summarizeAlertSeverities(alerts: AdminAlert[]): AlertSeveritySummary {
  const summary: AlertSeveritySummary = {
    critical: 0, degraded: 0, unknown: 0, total: alerts.length
  };
  for (const alert of alerts) {
    summary[alert.severity] += 1;
  }
  return summary;
}

const MINUTE_MS: number = 60_000;
const HOUR_MS: number = 60 * MINUTE_MS;
const DAY_MS: number = 24 * HOUR_MS;
const WEEK_MS: number = 7 * DAY_MS;

/**
 * epoch(ms) 를 한국어 상대 시간으로. 0/결측이면 '—', 1분 미만·미래(시계 오차)면 '방금 전',
 * 7일 이상이면 절대 날짜로 폴백한다. nowMs 는 테스트에서 고정 주입(기본 Date.now()).
 */
export function formatRelativeTime(epochMs: number, nowMs: number = Date.now()): string {
  if (!epochMs) {
    return '—';
  }
  const diffMs: number = nowMs - epochMs;
  if (diffMs < MINUTE_MS) {
    return '방금 전';
  }
  if (diffMs < HOUR_MS) {
    return `${Math.floor(diffMs / MINUTE_MS)}분 전`;
  }
  if (diffMs < DAY_MS) {
    return `${Math.floor(diffMs / HOUR_MS)}시간 전`;
  }
  if (diffMs < WEEK_MS) {
    return `${Math.floor(diffMs / DAY_MS)}일 전`;
  }
  return new Date(epochMs).toLocaleDateString('ko-KR');
}
