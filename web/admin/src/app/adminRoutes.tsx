import { createBrowserRouter } from 'react-router';
import { AdminLayout } from '../admin/components/AdminLayout';
import { RouteErrorBoundary } from '../common/components/layout/RouteErrorBoundary';
import { AdminLogin } from '../admin/pages/AdminLogin';
import { RequireAdmin } from '../admin/components/RequireAdmin';
import { AdminShell } from '../admin/pages/AdminShell';
import { AdminOverview } from '../admin/pages/AdminOverview';
import { ActiveUsersPage } from '../admin/pages/ActiveUsersPage';
import { SafetySpotRegionsPage } from '../admin/pages/SafetySpotRegionsPage';
import { SafetySpotUploadPage } from '../admin/pages/SafetySpotUploadPage';
import { SafetySpotCsvFilesPage } from '../admin/pages/SafetySpotCsvFilesPage';
import { SafetySpotFillsPage } from '../admin/pages/SafetySpotFillsPage';
import { SafetySpotPage } from '../admin/pages/SafetySpotPage';
import { OpsPage } from '../admin/pages/OpsPage';
import { AdminSharePreview } from '../admin/pages/AdminSharePreview';
import type { DataRouter } from 'react-router';

/**
 * 관리자 앱 라우터 — 사용자 앱(routes.tsx)과 분리된 **별도 번들**(main-admin.tsx)이 쓴다.
 * `/admin/login`(네비 없는 로그인)과, RequireAdmin 뒤 [AdminShell](네비+헤더) 아래 페이지들로 나뉜다.
 * 폰 프레임 없는 [AdminLayout](bg-slate-900 + Toaster) 아래 렌더된다.
 * dev/preview 는 vite mpa 라우팅이, 운영은 nginx 가 `/admin*` 요청을 admin.html 로 서빙한다(하위 경로 포함).
 */
export const adminRouter: DataRouter = createBrowserRouter([
  {
    path: '/admin',
    Component: AdminLayout,
    errorElement: <RouteErrorBoundary />,
    children: [
      { path: 'login', Component: AdminLogin },
      {
        element: (
          <RequireAdmin>
            <AdminShell />
          </RequireAdmin>
        ),
        children: [
          { index: true, Component: AdminOverview },
          { path: 'safetySpots', Component: SafetySpotPage },
          { path: 'safetySpots/regions', Component: SafetySpotRegionsPage },
          { path: 'safetySpots/upload', Component: SafetySpotUploadPage },
          { path: 'safetySpots/csv-files', Component: SafetySpotCsvFilesPage },
          { path: 'safetySpots/fills', Component: SafetySpotFillsPage },
          { path: 'active-users', Component: ActiveUsersPage },
          { path: 'share', Component: OpsPage },
          { path: 'share/sessions/:token', Component: AdminSharePreview },
        ],
      },
    ],
  },
]);
