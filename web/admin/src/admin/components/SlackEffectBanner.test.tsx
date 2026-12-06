import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { SlackEffectBanner } from './SlackEffectBanner';
import type { SlackConfigSummary } from '../types/slackConfig';

function config(overrides: Partial<SlackConfigSummary> = {}): SlackConfigSummary {
  return {
    webhookConfigured: true,
    webhookMasked: 'https://hooks.slack.com/services/T***/B***/***',
    enabled: true,
    throttleMinutes: 10,
    categories: [
      { key: 'unhandled', label: '미처리 500', muted: false },
      { key: 'safetySpot', label: '시설 갱신 실패', muted: true },
      { key: 'tmap', label: 'Tmap 전면 실패', muted: true },
    ],
    ...overrides,
  };
}

describe('SlackEffectBanner', () => {
  it('웹훅 설정+발송 켜짐이면 "발송 중"과 스로틀·음소거(라벨) 요약을 보여준다', () => {
    const html: string = renderToString(<SlackEffectBanner config={config()} />);
    expect(html).toContain('admin-slack-effect-banner');
    expect(html).toContain('발송 중');
    // 스로틀 간격도 한눈에 보여준다(효과 요약).
    expect(html).toContain('최소 10분 간격');
    // 음소거는 개수 + 실제 분류 라벨로 표기한다.
    expect(html).toContain('2개 분류 음소거');
    expect(html).toContain('시설 갱신 실패');
    expect(html).toContain('Tmap 전면 실패');
  });

  it('발송 중이고 음소거가 없으면 "음소거된 분류 없음"으로 표기한다', () => {
    const categories = config().categories.map((category) => ({ ...category, muted: false }));
    const html: string = renderToString(<SlackEffectBanner config={config({ categories })} />);
    expect(html).toContain('발송 중');
    expect(html).toContain('음소거된 분류 없음');
  });

  it('웹훅 미설정이면 "발송 안 됨"과 웹훅 사유를 밝힌다', () => {
    const html: string = renderToString(
      <SlackEffectBanner config={config({ webhookConfigured: false, webhookMasked: '' })} />,
    );
    expect(html).toContain('발송 안 됨');
    expect(html).toContain('웹훅 URL이 설정되지 않아');
  });

  it('웹훅은 있지만 발송이 꺼져 있으면 발송 꺼짐 사유를 밝힌다', () => {
    const html: string = renderToString(<SlackEffectBanner config={config({ enabled: false })} />);
    expect(html).toContain('발송 안 됨');
    expect(html).toContain('발송이 꺼져 있어');
  });
});
