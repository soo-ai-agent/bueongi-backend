import { createBrowserRouter } from 'react-router';
import { RouteErrorBoundary } from '../common/components/layout/RouteErrorBoundary';
import { GuardianShare } from '../share/pages/GuardianShare';
import type { DataRouter } from 'react-router';

/**
 * 보호자(수신자) 뷰어 라우터 — 사용자 앱(routes.tsx)과 분리된 **별도 번들**(main-guardian.tsx)이 쓴다.
 * 링크 하나(`/share/{token}`)로 로그인·앱 설치 없이 열람하는 화면이라, 사용자 앱 코드(홈·검색·상태·SQLite)를
 * 로드하지 않고 이 뷰어만 담는다(빠른 첫 로드·격리). 발신자 화면(`/share`)·관리자 미리보기(`/share/preview`)는
 * 사용자 앱에 남는다. dev/preview 는 vite mpa 라우팅이, 운영은 nginx 가 `/share/{token}` 을 guardian.html 로 서빙한다.
 */
export const guardianRouter: DataRouter = createBrowserRouter([
  {
    path: '/share/:token', Component: GuardianShare, errorElement: <RouteErrorBoundary />
  },
]);
