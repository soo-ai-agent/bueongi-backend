import { Outlet } from 'react-router';
import { AppToaster } from '../../common/components/layout/AppToaster';
import type { ReactElement } from 'react';

/**
 * 관리자 웹 페이지 레이아웃 — 사용자 앱의 모바일 셸([Layout], 폰 프레임 `max-w-[480px]`)과 분리된 전체 폭 데스크톱 레이아웃.
 * `/admin`·`/admin/login` 이 이 레이아웃 아래 렌더된다. 관리자는 데스크톱 브라우저로 보는 웹페이지이므로 폰 프레임을 쓰지 않는다.
 * 내부 폭 제약(중앙 정렬 컨테이너)은 각 페이지가 소유한다 — 로그인은 카드 중앙 정렬, 대시보드는 넓은 max-width 그리드.
 */
export function AdminLayout(): ReactElement {
  return (
    <div className="min-h-screen w-full bg-slate-900 text-slate-200">
      <Outlet />
      <AppToaster />
    </div>
  );
}
