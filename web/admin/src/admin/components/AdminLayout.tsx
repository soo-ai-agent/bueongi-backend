import { Outlet } from 'react-router';
import { AppToaster } from '../../common/components/layout/AppToaster';
import type { ReactElement } from 'react';

export function AdminLayout(): ReactElement {
  return (
    <div className="min-h-screen w-full bg-slate-900 text-slate-200">
      <Outlet />
      <AppToaster />
    </div>
  );
}
