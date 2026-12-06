import { requestAlerts, type AlertsQuery } from '../api/alerts';
import type { AdminAlert, AlertSeverity } from '../types/alerts';

/**
 * 관리자 — 장애 알림 이력(외부 API 장애·서비스 이상 등 시스템 알림, 최신순). same-origin(/api/admin/alerts) 호출.
 * GET /api/admin/alerts?limit -> { alerts: [{ atEpochMs, key, title, detail, category, label, severity }] }.
 * 종류의 이름·심각도는 서버(AlertCategory)가 정해 보낸다 — 화면은 그대로 쓴다.
 * key/title/detail은 시스템 메시지(개인정보 없음). Bearer 인증이 필요하므로 기본 클라이언트는 adminHttpClient다.
 */

const DEFAULT_LIMIT: number = 100;
const MAX_LIMIT: number = 500;

function num(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

const SEVERITIES: readonly AlertSeverity[] = ['critical', 'degraded', 'unknown'];

function severity(value: unknown): AlertSeverity {
  for (const known of SEVERITIES) {
    if (value === known) {
      return known;
    }
  }
  return 'unknown';
}

function parseAlert(raw: unknown): AdminAlert | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const r: Record<string, unknown> = raw as Record<string, unknown>;
  return {
    atEpochMs: num(r.atEpochMs), key: str(r.key), title: str(r.title), detail: str(r.detail),
    category: str(r.category), label: str(r.label), severity: severity(r.severity)
  };
}

/** GET /api/admin/alerts — 장애 알림 이력(최신순). */
export async function getAlerts(query: AlertsQuery = {}): Promise<AdminAlert[]> {
  const limit: number = Math.min(Math.max(1, Math.trunc(query.limit ?? DEFAULT_LIMIT)), MAX_LIMIT);
  const data: unknown = await requestAlerts(limit, query);
  const body: Record<string, unknown> =
    data && typeof data === 'object'
      ? (data as Record<string, unknown>)
      : {};
  const rows = Array.isArray(body.alerts) ? body.alerts : [];
  return rows.map(parseAlert).filter((a): a is AdminAlert => a !== null);
}
