import { useCallback } from 'react';
import { AdminPage } from './AdminPage';
import { ActiveUsersPanel } from '../components/ActiveUsersPanel';
import { getShareSessions } from '../services/shareStatus';
import { useAdminResource } from '../hooks/useAdminResource';
import type { ActiveShareSession } from '../types/shareStatus';
import type { ReactElement } from 'react';
import type { AdminResource } from '../hooks/useAdminResource';
import { AdminResourceStatus } from '../enums/resourceStatus';

const EMPTY_SESSIONS: ActiveShareSession[] = [];

export function ActiveUsersPage(): ReactElement {
  const loadSessions: (signal: AbortSignal) => Promise<ActiveShareSession[]> = useCallback((signal: AbortSignal) => getShareSessions({ signal }), []);
  const sessions: AdminResource<ActiveShareSession[]> = useAdminResource(
    loadSessions,
    EMPTY_SESSIONS,
    '이동 중 사용자를 불러오지 못했어요.',
  );

  return (
    <AdminPage
      title="이동 중 사용자"
      description="지금 위치공유 중인 사용자와 보호자 공유 링크를 실시간으로 확인합니다."
      onReload={sessions.reload}
      reloading={sessions.status === AdminResourceStatus.LOADING}
    >
      <ActiveUsersPanel
        status={sessions.status}
        sessions={sessions.data}
        errorMessage={sessions.error}
        onRetry={sessions.reload}
      />
    </AdminPage>
  );
}
