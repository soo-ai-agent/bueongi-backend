import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { AdminLogin } from './AdminLogin';
import { AdminShell } from './AdminShell';

describe('관리자 페이지 스모크', () => {
  it('AdminLogin은 로그인 폼을 렌더한다', () => {
    const html: string = renderToString(
      <MemoryRouter initialEntries={['/admin/login']}>
        <AdminLogin />
      </MemoryRouter>,
    );
    expect(html).toContain('관리자 로그인');
    expect(html).toContain('관리자 아이디');
  });

  it('AdminShell은 네비게이션과 앱 타이틀을 렌더한다', () => {
    const html: string = renderToString(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminShell />
      </MemoryRouter>,
    );
    expect(html).toContain('admin-nav');
    expect(html).toContain('부엉이 관리자');
    expect(html).toContain('시설 현황');
  });
});
