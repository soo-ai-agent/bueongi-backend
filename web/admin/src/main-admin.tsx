import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { adminRouter } from './app/adminRoutes';
import './common/styles/index.css';

/**
 * 관리자 앱 진입점 — 사용자 앱(main.tsx)과 **완전히 분리된 별도 번들**(admin.html 엔트리).
 * 사용자 앱 상태(AppProvider·SQLite 미러·dev reset)를 로드하지 않는다 — 관리자는 메모리 토큰만 쓰므로
 * 사용자 앱 코드가 관리자 번들에 섞이지 않는다(코드·데이터 격리).
 */
const root: HTMLElement | null = document.getElementById('root');
if (root === null) {
  throw new Error('#root 요소가 없습니다.');
}
createRoot(root).render(<RouterProvider router={adminRouter} />);
