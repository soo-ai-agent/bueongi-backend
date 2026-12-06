import { useCallback } from 'react';
import { AdminPage } from './AdminPage';
import { SafetySpotStatusPanel } from '../components/SafetySpotStatusPanel';
import { getSafetySpotStatus } from '../services/safetySpotStatus';
import { useAdminResource } from '../hooks/useAdminResource';
import type { SafetySpotStatus } from '../types/safetySpotStatus';
import type { ReactElement } from 'react';
import type { AdminResource } from '../hooks/useAdminResource';
import { AdminResourceStatus } from '../enums/resourceStatus';

const EMPTY_FACILITIES: SafetySpotStatus[] = [];

/** 시설 현황 — 종류별 적재·갱신(GET /api/admin/safety-spot-status). 지역별·업로드는 하위 화면이다. */
export function SafetySpotPage(): ReactElement {
  const load: (signal: AbortSignal) => Promise<SafetySpotStatus[]> = useCallback(
    (signal: AbortSignal) => getSafetySpotStatus({ signal }).then((result) => result.safetySpots),
    [],
  );
  const { data, status, error, reload }: AdminResource<SafetySpotStatus[]> = useAdminResource(
    load,
    EMPTY_FACILITIES,
    '시설 현황을 불러오지 못했어요.',
  );

  return (
    <AdminPage
      title="시설 현황 — 종류별"
      onReload={reload}
      reloading={status === AdminResourceStatus.LOADING}
    >
      <SafetySpotStatusPanel
        status={status}
        safetySpots={data}
        errorMessage={error}
        onRetry={reload}
      />
    </AdminPage>
  );
}
