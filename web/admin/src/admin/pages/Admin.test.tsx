import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { AdminLogin } from './AdminLogin';
import { AdminShell } from './AdminShell';

// 라우터 훅(useNavigate/useSearchParams)을 쓰는 관리자 페이지가 크래시 없이 렌더되는지(스모크).
// renderToString은 useEffect를 실행하지 않으므로 데이터 페이지는 초기 '로딩' 상태로 안전하게 그려진다(네트워크 미발생).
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
