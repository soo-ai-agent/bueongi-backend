import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { SlackConfigPanel } from './SlackConfigPanel';
import type { SlackConfigSummary } from '../types/slackConfig';

const noop = () => {};

const emptyConfig: SlackConfigSummary = {
  webhookConfigured: false, webhookMasked: '', enabled: false, throttleMinutes: 10, categories: []
};

function config(overrides: Partial<SlackConfigSummary> = {}): SlackConfigSummary {
  return {
    webhookConfigured: true,
    webhookMasked: 'https://hooks.slack.com/services/T***/B***/***',
    enabled: true,
    throttleMinutes: 10,
    categories: [
      { key: 'unhandled', label: '미처리 500', muted: false },
      { key: 'safetySpot', label: '시설 갱신 실패', muted: true },
      { key: 'safetySpot_empty', label: '시설 0건', muted: false },
      { key: 'tmap', label: 'Tmap 전면 실패', muted: false },
      { key: 'kakao', label: 'Kakao 검색 폴백', muted: false },
    ],
    ...overrides,
  };
}

function panel(props: Partial<Parameters<typeof SlackConfigPanel>[0]> = {}) {
  return renderToString(
    <SlackConfigPanel
      status="ready"
      config={config()}
      onRetry={noop}
      onSave={noop}
      onTest={noop}
      saving={false}
      testing={false}
      {...props}
    />,
  );
}

describe('SlackConfigPanel 3상태', () => {
  it('로딩 상태를 렌더한다', () => {
    const html: string = panel({ status: 'loading', config: emptyConfig });
    expect(html).toContain('admin-slack-config-loading');
    expect(html).toContain('불러오는 중');
  });

  it('에러 상태에 재시도 버튼과 메시지를 렌더한다', () => {
    const html: string = panel({ status: 'error', config: emptyConfig, errorMessage: '설정 실패' });
    expect(html).toContain('admin-slack-config-error');
    expect(html).toContain('admin-slack-config-retry');
    expect(html).toContain('설정 실패');
  });

  it('정상 상태에 편집 폼(패널)을 렌더한다', () => {
    const html: string = panel();
    expect(html).toContain('admin-slack-config-panel');
    expect(html).not.toContain('admin-slack-config-loading');
  });

  it('정상 상태 상단에 현재 발송 상태 배너를 렌더한다', () => {
    const html: string = panel();
    expect(html).toContain('admin-slack-effect-banner');
    expect(html).toContain('발송 중');
  });
});

describe('SlackConfigPanel 정상 렌더', () => {
  it('5개 카테고리 라벨·음소거 토글·저장/테스트 버튼을 렌더한다', () => {
    const html: string = panel();
    expect(html).toContain('미처리 500');
    expect(html).toContain('시설 갱신 실패');
    expect(html).toContain('Tmap 전면 실패');
    expect(html).toContain('Kakao 검색 폴백');
    // 5개 분류 음소거 토글
    expect(html).toContain('admin-slack-mute-unhandled');
    expect(html).toContain('admin-slack-mute-kakao');
    // 발송 토글 + 저장/테스트 버튼
    expect(html).toContain('admin-slack-config-enabled');
    expect(html).toContain('admin-slack-config-save');
    expect(html).toContain('admin-slack-config-test');
  });

  it('웹훅 미설정이면 안내 문구를 렌더한다', () => {
    const html: string = panel({ config: config({ webhookConfigured: false, webhookMasked: '' }) });
    expect(html).toContain('웹훅 URL 미설정');
    expect(html).toContain('실제 알림 발송은 되지 않아요');
  });

  it('웹훅 설정 시 마스킹 문자열만 표시한다(원문 없음)', () => {
    const html: string = panel();
    expect(html).toContain('T***/B***/***');
    expect(html).toContain('웹훅 연결됨');
  });

  it('스로틀 범위 밖이면 안내를 렌더한다', () => {
    const html: string = panel({ config: config({ throttleMinutes: 0 }) });
    expect(html).toContain('admin-slack-config-throttle-error');
    expect(html).toContain('1~1440');
  });

  it('스로틀이 유효하면 의미 안내(N분 내 1회)를 렌더한다', () => {
    const html: string = panel({ config: config({ throttleMinutes: 15 }) });
    expect(html).toContain('admin-slack-config-throttle-hint');
    expect(html).toContain('같은 알림은 15분 안에 한 번만 보내요.');
    expect(html).not.toContain('admin-slack-config-throttle-error');
  });

  it('테스트 결과 sent=false면 정직하게 발송 안 됨을 표기한다', () => {
    const html: string = panel({ testResult: { sent: false, enabled: false } });
    expect(html).toContain('발송 안 됨');
  });

  it('테스트 실패 시 웹훅 미설정이면 그 사유를 정확히 표기한다', () => {
    const html: string = panel({
      config: config({ webhookConfigured: false, webhookMasked: '' }),
      testResult: { sent: false, enabled: false }
    });
    expect(html).toContain('웹훅 URL이 설정되지 않');
  });

  it('테스트 실패 시 발송이 꺼져 있으면 그 사유를 정확히 표기한다', () => {
    const html: string = panel({
      config: config({ enabled: false }), testResult: { sent: false, enabled: false }
    });
    expect(html).toContain('알림 발송이 꺼져');
  });

  it('분류 음소거의 의미(이벤트→알림, 음소거는 제외) 안내를 렌더한다', () => {
    const html: string = panel();
    expect(html).toContain('음소거하면 그 분류만 제외');
  });

  it('저장 성공 시(saved, 미변경) 성공 피드백을 렌더한다', () => {
    const html: string = panel({ saved: true });
    expect(html).toContain('admin-slack-config-saved');
    expect(html).toContain('변경사항을 저장했어요');
  });

  it('최초 로드(미변경) 상태에서는 미저장 변경 표시를 렌더하지 않는다', () => {
    const html: string = panel();
    expect(html).not.toContain('admin-slack-config-dirty');
    expect(html).not.toContain('admin-slack-config-revert');
  });

  it('저장 에러를 표기한다', () => {
    const html: string = panel({ saveError: '저장 실패' });
    expect(html).toContain('admin-slack-config-save-error');
    expect(html).toContain('저장 실패');
  });
});
