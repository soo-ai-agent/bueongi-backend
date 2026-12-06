import { AdminPage } from './AdminPage';
import { RegionSafetySpotMapPanel } from '../components/RegionSafetySpotMapPanel';
import { RegionSafetySpotPanel } from '../components/RegionSafetySpotPanel';
import { useRegionSafetySpots } from '../hooks/useRegionSafetySpots';
import type { ReactElement } from 'react';
import type { RegionSafetySpotsState } from '../hooks/useRegionSafetySpots';
import { AdminResourceStatus } from '../enums/resourceStatus';

/** 시설 현황 — 자치단체별 적재 건수. "어느 지역이 비었나"를 답하는 화면이다. */
export function SafetySpotRegionsPage(): ReactElement {
  const view: RegionSafetySpotsState = useRegionSafetySpots();

  return (
    <AdminPage
      title="시설 현황 — 지역별"
      onReload={view.reload}
      reloading={view.status === AdminResourceStatus.LOADING}
    >
      <RegionSafetySpotMapPanel map={view.map} />
      <RegionSafetySpotPanel
        status={view.status}
        regions={view.regions}
        keyword={view.keyword}
        onKeywordChange={view.setKeyword}
        sidos={view.sidos}
        sido={view.sido}
        onSidoChange={view.setSido}
        errorMessage={view.error}
        onRetry={view.reload}
        selectedCodes={view.map.selectedRegionCodes}
        onSelectRegion={view.map.selectRegion}
      />
    </AdminPage>
  );
}
