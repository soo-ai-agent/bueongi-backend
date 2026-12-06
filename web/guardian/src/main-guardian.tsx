import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { guardianRouter } from './app/guardianRoutes';
import { AppToaster } from './common/components/layout/AppToaster';
import './common/styles/index.css';

/**
 * 보호자 뷰어 앱 진입점 — 사용자 앱(main.tsx)·관리자 앱(main-admin.tsx)과 분리된 **별도 번들**(guardian.html).
 * 공유 링크(`/share/{token}`)를 받은 사람이 여는 지도 화면만 담는다(사용자 앱 상태·SQLite 미로드).
 */
const root: HTMLElement | null = document.getElementById('root');
if (root === null) {
  throw new Error('#root 요소가 없습니다.');
}
createRoot(root).render(
  <>
    <RouterProvider router={guardianRouter} />
    {/* 보호자 번들에도 토스트 컨테이너가 있어야 지도 로드 실패 알림이 화면에 보인다. */}
    <AppToaster />
  </>,
);
