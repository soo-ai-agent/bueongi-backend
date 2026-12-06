import { describe, expect, it } from 'vitest';
import { mockHttpClient } from '../../common/testing/mockHttpClient';
import { ApiError } from '../../common/utils/apiError';
import { getSlackConfig, testSlack, updateSlackConfig } from './slackConfig';

const fullConfig = {
  webhookConfigured: true,
  webhookMasked: 'https://hooks.slack.com/services/T***/B***/***',
  enabled: true,
  throttleMinutes: 10,
  categories: [
    { key: 'unhandled', label: '미처리 500', muted: false },
    { key: 'safetySpot', label: '시설 갱신 실패', muted: true },
  ],
};

describe('getSlackConfig', () => {
  it('/api/admin/slack-config를 GET하고 응답을 매핑한다', async () => {
    const { client, calls } = mockHttpClient(() => ({ status: 200, data: fullConfig }));
    const summary = await getSlackConfig({ httpClient: client });

    expect(calls[0].url).toBe('/api/admin/slack-config');
    expect(calls[0].method).toBe('get');
    expect(summary.webhookConfigured).toBe(true);
    expect(summary.webhookMasked).toBe('https://hooks.slack.com/services/T***/B***/***');
    expect(summary.enabled).toBe(true);
    expect(summary.throttleMinutes).toBe(10);
    expect(summary.categories).toEqual([
      { key: 'unhandled', label: '미처리 500', muted: false },
      { key: 'safetySpot', label: '시설 갱신 실패', muted: true },
    ]);
  });

  it('결측/타입 이상 필드는 방어적으로 채운다(카테고리는 key·label 있는 것만, muted는 boolean 강제)', async () => {
    const { client } = mockHttpClient(() => ({
      status: 200,
      data: {
        webhookMasked: 42,
        throttleMinutes: 'nope',
        categories: [
          { key: 'ok', label: '정상', muted: 'yes' },
          { key: 'no-label' },
          { label: '키없음', muted: true },
          null,
        ],
      },
    }));
    const summary = await getSlackConfig({ httpClient: client });

    expect(summary.webhookConfigured).toBe(false);
    expect(summary.webhookMasked).toBe('');
    expect(summary.enabled).toBe(false);
    expect(summary.throttleMinutes).toBe(0);
    expect(summary.categories).toEqual([{ key: 'ok', label: '정상', muted: false }]);
  });

  it('비2xx는 ApiError로 전파', async () => {
    const { client } = mockHttpClient(() => ({ status: 500, data: {} }));
    await expect(getSlackConfig({ httpClient: client })).rejects.toBeInstanceOf(ApiError);
  });
});

describe('updateSlackConfig', () => {
  it('/api/admin/slack-config를 PUT하고 webhook 필드 없는 바디를 보낸다(보안 불변식)', async () => {
    const { client, calls } = mockHttpClient(() => ({ status: 200, data: fullConfig }));
    const summary = await updateSlackConfig(
      { enabled: false, throttleMinutes: 30, mutedCategories: ['safetySpot'] },
      { httpClient: client },
    );

    expect(calls[0].url).toBe('/api/admin/slack-config');
    expect(calls[0].method).toBe('put');
    // axios가 바디를 JSON 문자열로 직렬화해 어댑터에 넘긴다.
    const body = JSON.parse(String(calls[0].data));
    expect(body).toEqual({ enabled: false, throttleMinutes: 30, mutedCategories: ['safetySpot'] });
    // 보안 불변식: webhook 관련 키가 절대 실려선 안 된다.
    expect(Object.keys(body).some((k) => k.toLowerCase().includes('webhook'))).toBe(false);
    // 갱신 요약도 같은 파싱으로 매핑된다.
    expect(summary.categories).toHaveLength(2);
  });
});

describe('testSlack', () => {
  it('/api/admin/slack-config/test를 POST하고 sent/enabled를 반환한다', async () => {
    const { client, calls } = mockHttpClient(() => ({
      status: 200,
      data: { sent: true, enabled: true },
    }));
    const result = await testSlack({ httpClient: client });

    expect(calls[0].url).toBe('/api/admin/slack-config/test');
    expect(calls[0].method).toBe('post');
    expect(result).toEqual({ sent: true, enabled: true });
  });

  it('결측 응답이면 sent/enabled는 false', async () => {
    const { client } = mockHttpClient(() => ({ status: 200, data: {} }));
    expect(await testSlack({ httpClient: client })).toEqual({ sent: false, enabled: false });
  });
});
