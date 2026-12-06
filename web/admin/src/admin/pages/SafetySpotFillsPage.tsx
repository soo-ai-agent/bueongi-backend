import { AdminPage } from './AdminPage';
import { SafetySpotFillPanel } from '../components/SafetySpotFillPanel';
import { useSafetySpotFills } from '../hooks/useSafetySpotFills';
import type { ReactElement } from 'react';
import type { SafetySpotFillsView } from '../hooks/useSafetySpotFills';
import { AdminResourceStatus } from '../enums/resourceStatus';

export function SafetySpotFillsPage(): ReactElement {
  const view: SafetySpotFillsView = useSafetySpotFills();

  return (
    <AdminPage
      title="시설 현황 — 외부 수집"
      description="공공데이터 외부 API 에서 시설을 받아 옵니다. 실행할 때만 부르고, 멈춘 곳부터 이어 받습니다."
      onReload={view.reload}
      reloading={view.status === AdminResourceStatus.LOADING}
    >
      <SafetySpotFillPanel view={view} />
    </AdminPage>
  );
}
