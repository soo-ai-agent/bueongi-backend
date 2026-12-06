import {
  requestSlackConfig, requestSlackConfigUpdate, requestSlackTest, type SlackConfigQuery
} from '../api/slackConfig';
import type { SlackCategory, SlackConfigSummary, SlackConfigUpdateInput, SlackTestResult } from '../types/slackConfig';

/**
 * 관리자 — Slack 운영 알림 설정 조회·편집. bueongi 백엔드 same-origin(/api/admin/slack-config) 호출.
 * GET  /api/admin/slack-config        -> 웹훅 설정 여부/마스킹 표시·발송 on·off·스로틀·카테고리 음소거.
 * PUT  /api/admin/slack-config        -> 갱신 요약(GET과 동일 shape).
 * POST /api/admin/slack-config/test   -> 테스트 알림 1건 발송 시도 결과.
 * Bearer 인증이 필요하므로 기본 클라이언트는 adminHttpClient(401 시 refresh 재시도)다.
 *
 * 보안 불변식: 웹훅 원문 URL은 이 서비스 어디에서도 편집·전송하지 않는다. 표시는 서버가 내려준 webhookMasked뿐이고,
 * PUT 바디에는 webhook 관련 필드를 절대 넣지 않는다(enabled/throttleMinutes/mutedCategories만).
 */

function num(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function nullableStr(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function parseCategory(raw: unknown): SlackCategory | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const r: Record<string, unknown> = raw as Record<string, unknown>;
  const key: string | null = nullableStr(r.key);
  const label: string | null = nullableStr(r.label);
  if (key === null || label === null) {
    return null;
  }
  return { key, label, muted: r.muted === true };
}

function parseArray<T>(value: unknown, parse: (raw: unknown) => T | null): T[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.map(parse).filter((row): row is T => row !== null);
}

/** GET/PUT 응답 본문 → 요약(같은 shape). 방어적 파싱으로 결측/타입 이상을 흡수한다. */
function parseSummary(data: unknown): SlackConfigSummary {
  const body: Record<string, unknown> =
    data && typeof data === 'object' ? (data as Record<string, unknown>) : {};
  return {
    webhookConfigured: body.webhookConfigured === true,
    webhookMasked: typeof body.webhookMasked === 'string' ? body.webhookMasked : '',
    enabled: body.enabled === true, throttleMinutes: num(body.throttleMinutes),
    categories: parseArray(body.categories, parseCategory)
  };
}

/** GET /api/admin/slack-config — 현재 Slack 알림 설정. */
export async function getSlackConfig(query: SlackConfigQuery = {}): Promise<SlackConfigSummary> {
  const data: unknown = await requestSlackConfig(query);
  return parseSummary(data);
}

/** PUT /api/admin/slack-config — 발송 여부·스로틀·음소거 분류를 갱신하고 갱신 요약을 받는다. */
export async function updateSlackConfig(
  input: SlackConfigUpdateInput,
  query: SlackConfigQuery = {},
): Promise<SlackConfigSummary> {
  const data: unknown = await requestSlackConfigUpdate(input, query);
  return parseSummary(data);
}

/** POST /api/admin/slack-config/test — 테스트 알림 1건 발송 시도 결과. */
export async function testSlack(query: SlackConfigQuery = {}): Promise<SlackTestResult> {
  const data: unknown = await requestSlackTest(query);
  const body: Record<string, unknown> =
    data && typeof data === 'object'
      ? (data as Record<string, unknown>)
      : {};
  return { sent: body.sent === true, enabled: body.enabled === true };
}
