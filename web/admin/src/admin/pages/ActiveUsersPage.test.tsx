import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { ActiveUsersPage } from './ActiveUsersPage';

// renderToString은 useEffect를 실행하지 않으므로 데이터 페이지는 초기 '로딩' 상태로 안전하게 그려진다(네트워크 미발생).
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
