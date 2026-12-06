import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { OpsStatusPanel } from './OpsStatusPanel';
import type { ActiveShareSession, ShareStatus } from '../types/shareStatus';
import { AdminResourceStatus } from '../enums/resourceStatus';

const noop = (): void => {};
const share = (activeSessions: number): ShareStatus => ({ activeSessions });

describe('OpsStatusPanel 3상태', () => {
  it('로딩 상태를 렌더한다', () => {
    const html: string = renderToString(
      <OpsStatusPanel status={AdminResourceStatus.LOADING} share={share(0)} onRetry={noop} />,
    );
    expect(html).toContain('admin-ops-status-loading');
    expect(html).toContain('불러오는 중');
  });

  it('에러 상태에 재시도 버튼과 메시지를 렌더한다', () => {
    const html: string = renderToString(
      <OpsStatusPanel
        status={AdminResourceStatus.ERROR}
        share={share(0)}
       
        errorMessage="현황 실패"
        onRetry={noop}
      />,
    );
    expect(html).toContain('admin-ops-status-error');
    expect(html).toContain('admin-ops-status-retry');
    expect(html).toContain('현황 실패');
  });
});

describe('OpsStatusPanel 세션 수 게이지', () => {
  it('활성 세션 수를 강조(emerald) 표기한다', () => {
    const html: string = renderToString(
      <OpsStatusPanel status={AdminResourceStatus.READY} share={share(1234)} onRetry={noop} />,
    );
    expect(html).toContain('admin-share-active-sessions');
    expect(html).toContain('1,234');
    expect(html).toContain('text-emerald-300');
    expect(html).toContain('개 진행 중');
  });

  it('0이면 중립(회색)으로 "지금 공유 중 없음"을 안내한다', () => {
    const html: string = renderToString(
      <OpsStatusPanel status={AdminResourceStatus.READY} share={share(0)} onRetry={noop} />,
    );
    expect(html).toContain('admin-share-active-sessions');
    expect(html).toContain('text-slate-300');
    expect(html).toContain('지금 공유 중 없음');
    expect(html).not.toContain('text-emerald-300');
  });
});

function activeSession(overrides: Partial<ActiveShareSession> = {}): ActiveShareSession {
  return {
    token: 'abcdef1234567890',
    shareUrl: 'https://ex/share/abcdef1234567890',
    lat: 37.5,
    lng: 127.0,
    updatedAtMs: Date.now(),
    ttlSeconds: 600,
    viewerActive: true,
    ...overrides,
  };
}

describe('OpsStatusPanel 이동 중 세션 목록', () => {
  it('세션이 없으면(기본) 활성 공유 빈 안내를 렌더한다', () => {
    const html: string = renderToString(
      <OpsStatusPanel status={AdminResourceStatus.READY} share={share(0)} onRetry={noop} />,
    );
    expect(html).toContain('admin-active-shares');
    expect(html).toContain('admin-active-shares-empty');
    expect(html).toContain('지금 공유 중(이동 중)인 사용자가 없습니다.');
  });

  it('세션이 있으면 목록과 시청 배지를 렌더한다', () => {
    const html: string = renderToString(
      <OpsStatusPanel
        status={AdminResourceStatus.READY}
        share={share(1)}
        sessions={[activeSession()]}
       
        onRetry={noop}
      />,
    );
    expect(html).toContain('admin-active-shares-list');
    expect(html).toContain('보호자 시청 중');
  });
});
