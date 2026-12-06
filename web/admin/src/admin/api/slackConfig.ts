import type { AxiosInstance } from 'axios';
import { adminHttpClient } from './adminClient';
import type { SlackConfigUpdateInput } from '../types/slackConfig';

export interface SlackConfigQuery {
  /** 주입 가능한 axios 클라이언트(테스트는 목 어댑터 인스턴스를 주입). 기본은 adminHttpClient. */
  httpClient?: AxiosInstance;
  signal?: AbortSignal; // 취소할 화면만 넘김
}

export const SLACK_CONFIG_ENDPOINT: string = '/api/admin/slack-config';

/** GET /api/admin/slack-config — 현재 Slack 알림 설정. */
export async function requestSlackConfig(query: SlackConfigQuery = {}): Promise<unknown> {
  const client: AxiosInstance = query.httpClient ?? adminHttpClient;
  const response = await client.request<unknown>({
    url: SLACK_CONFIG_ENDPOINT,
    method: 'GET',
    headers: { Accept: 'application/json' },
    errorMessage: 'Slack 설정을 불러오지 못했습니다.',
    signal: query.signal,
  });
  return response.data;
}

/** PUT /api/admin/slack-config — 설정 갱신. 보안 불변식: webhook 관련 필드는 절대 넣지 않는다. */
export async function requestSlackConfigUpdate(
  input: SlackConfigUpdateInput,
  query: SlackConfigQuery = {},
): Promise<unknown> {
  const client: AxiosInstance = query.httpClient ?? adminHttpClient;
  const response = await client.request<unknown>({
    url: SLACK_CONFIG_ENDPOINT,
    method: 'PUT',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    data: {
      enabled: input.enabled, throttleMinutes: input.throttleMinutes,
      mutedCategories: input.mutedCategories
    },
    errorMessage: 'Slack 설정을 저장하지 못했습니다.',
    signal: query.signal,
  });
  return response.data;
}

/** POST /api/admin/slack-config/test — 테스트 알림 1건 발송 시도. */
export async function requestSlackTest(query: SlackConfigQuery = {}): Promise<unknown> {
  const client: AxiosInstance = query.httpClient ?? adminHttpClient;
  const response = await client.request<unknown>({
    url: `${SLACK_CONFIG_ENDPOINT}/test`,
    method: 'POST',
    headers: { Accept: 'application/json' },
    errorMessage: '테스트 알림을 보내지 못했습니다.',
    signal: query.signal,
  });
  return response.data;
}
