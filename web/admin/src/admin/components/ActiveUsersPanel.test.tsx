import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { ActiveUsersPanel } from './ActiveUsersPanel';
import type { ActiveShareSession } from '../types/shareStatus';
import { AdminResourceStatus } from '../enums/resourceStatus';

const noop = (): void => {};
const NOW: number = 1720000000000;

function session(overrides: Partial<ActiveShareSession> = {}): ActiveShareSession {
  return {
    token: 'abcdef1234567890',
    shareUrl: 'https://ex/share/abcdef1234567890',
    lat: 37.5,
    lng: 127.0,
    updatedAtMs: NOW,
    ttlSeconds: 600,
    viewerActive: true,
    ...overrides,
  };
}

function render(node: React.ReactElement): string {
  return renderToString(<MemoryRouter>{node}</MemoryRouter>);
}

describe('ActiveUsersPanel 3상태', () => {
  it('로딩 상태를 렌더한다', () => {
    const html: string = render(<ActiveUsersPanel status={AdminResourceStatus.LOADING} sessions={[]} onRetry={noop} />);
    expect(html).toContain('admin-active-users-loading');
    expect(html).toContain('불러오는 중');
  });

  it('에러 상태에 재시도 버튼과 메시지를 렌더한다', () => {
    const html: string = render(
      <ActiveUsersPanel status={AdminResourceStatus.ERROR} sessions={[]} errorMessage="목록 실패" onRetry={noop} />,
    );
    expect(html).toContain('admin-active-users-error');
    expect(html).toContain('admin-active-users-retry');
    expect(html).toContain('목록 실패');
  });

  it('이동 중 사용자가 없으면 0명 + 빈 안내를 렌더한다', () => {
    const html: string = render(
      <ActiveUsersPanel status={AdminResourceStatus.READY} sessions={[]} onRetry={noop} now={NOW} />,
    );
    expect(html).toContain('admin-active-users-count');
    expect(html).toContain('지금 이동 중 없음');
    expect(html).toContain('admin-active-shares-empty');
  });

  it('세션이 있으면 인원 수·안내·목록(관리자 공유 화면 링크)을 렌더한다', () => {
    const html: string = render(
      <ActiveUsersPanel status={AdminResourceStatus.READY} sessions={[session()]} onRetry={noop} now={NOW} />,
    );
    expect(html).toContain('명 공유 중');
    expect(html).toContain('관리자 전용 공유 화면으로 이동');
    expect(html).toContain('admin-active-shares-list');
    expect(html).toContain('/admin/share/sessions/abcdef1234567890');
    expect(html).toContain('보호자 시청 중');
  });
});
