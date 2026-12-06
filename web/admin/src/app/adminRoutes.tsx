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
