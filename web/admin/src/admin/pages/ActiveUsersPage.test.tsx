import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { ActiveUsersPage } from './ActiveUsersPage';

describe('ActiveUsersPage 스모크', () => {
  it('제목과 초기 로딩 상태를 렌더한다', () => {
    const html: string = renderToString(
      <MemoryRouter initialEntries={['/admin/active-users']}>
        <ActiveUsersPage />
      </MemoryRouter>,
    );
    expect(html).toContain('이동 중 사용자');
    expect(html).toContain('admin-active-users-loading');
  });
});
