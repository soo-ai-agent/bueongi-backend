import { createBrowserRouter } from 'react-router';
import { RouteErrorBoundary } from '../common/components/layout/RouteErrorBoundary';
import { GuardianShare } from '../share/pages/GuardianShare';
import type { DataRouter } from 'react-router';

export const guardianRouter: DataRouter = createBrowserRouter([
  {
    path: '/share/:token', Component: GuardianShare, errorElement: <RouteErrorBoundary />
  },
]);
