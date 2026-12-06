import { useCallback } from 'react';
import { getShareStatus } from '../services/shareStatus';
import { getAlerts } from '../services/alerts';
import { useAdminResource, type AdminResource } from './useAdminResource';
import type { AdminAlert } from '../types/alerts';
import type { ShareStatus } from '../types/shareStatus';

export interface OpsData {
  share: ShareStatus;
  alerts: AdminAlert[];
}

const EMPTY_OPS: OpsData = { share: { activeSessions: 0 }, alerts: [] };

/** 위치공유 현황과 장애 알림. 두 화면(위치공유·장애 알림)이 같은 응답을 쓴다. */
export function useOpsStatus(): AdminResource<OpsData> {
  const load = useCallback(
    (signal: AbortSignal) =>
      Promise.all([getShareStatus({ signal }), getAlerts({ signal })]).then(([share, alerts]) => ({
        share,
        alerts,
      })),
    [],
  );
  return useAdminResource(load, EMPTY_OPS, '위치공유 현황을 불러오지 못했어요.');
}
