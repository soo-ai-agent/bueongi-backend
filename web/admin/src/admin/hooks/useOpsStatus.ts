import { getShareStatus } from '../services/shareStatus';
import { useAdminResource, type AdminResource } from './useAdminResource';
import type { ShareStatus } from '../types/shareStatus';

const EMPTY_SHARE: ShareStatus = { activeSessions: 0 };

export function useOpsStatus(): AdminResource<ShareStatus> {
  return useAdminResource(loadShareStatus, EMPTY_SHARE, '위치공유 현황을 불러오지 못했어요.');
}

function loadShareStatus(signal: AbortSignal): Promise<ShareStatus> {
  return getShareStatus({ signal });
}
