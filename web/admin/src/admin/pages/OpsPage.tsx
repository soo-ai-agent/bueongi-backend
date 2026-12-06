import { Navigation } from 'lucide-react';
import { Link } from 'react-router';
import { AdminPage } from './AdminPage';
import { OpsStatusPanel } from '../components/OpsStatusPanel';
import { useOpsStatus } from '../hooks/useOpsStatus';
import type { ReactElement } from 'react';
import type { AdminResource } from '../hooks/useAdminResource';
import type { ShareStatus } from '../types/shareStatus';
import { AdminResourceStatus } from '../enums/resourceStatus';

/** 위치공유 — 활성 세션 수. 이동 중 상세는 전용 페이지가 소유한다. */
export function OpsPage(): ReactElement {
  const { data, status, error, reload }: AdminResource<ShareStatus> = useOpsStatus();

  return (
    <AdminPage title="위치공유" onReload={reload} reloading={status === AdminResourceStatus.LOADING}>
      <Link
        to="/admin/active-users"
        data-testid="admin-ops-active-users-link"
        className="inline-flex items-center gap-2 self-start rounded-2xl border border-slate-700 bg-slate-800/60 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700 hover:text-slate-50"
      >
        <Navigation className="h-4 w-4 text-blue-400" />
        이동 중 사용자 목록 보기
      </Link>
      <OpsStatusPanel
        status={status}
        share={data}
        showSessions={false}
        errorMessage={error}
        onRetry={reload}
      />
    </AdminPage>
  );
}
