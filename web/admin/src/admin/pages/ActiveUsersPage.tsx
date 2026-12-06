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

/**
 * 이동 중 사용자 페이지 — 지금 위치공유(안심귀가) 중인 사용자 목록(GET /api/admin/share-sessions)을
 * 전용 화면으로 보여준다. 목록의 각 사용자를 누르면 관리자 전용 공유 화면(/admin/share/sessions/:token,
 * 비집계 미리보기)으로 이동한다. ActiveUsersPanel이 로딩·에러·빈(이동 중 없음) 3상태를 그린다.
 */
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
