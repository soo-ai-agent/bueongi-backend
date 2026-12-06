import { AdminPage } from './AdminPage';
import { SafetySpotFetchPanel } from '../components/SafetySpotFetchPanel';
import { useSafetySpotFetches } from '../hooks/useSafetySpotFetches';

/** 시설 현황 — 공공데이터 외부 호출이 언제 몇 번 나갔는지 보는 화면. */
export function SafetySpotFetchesPage() {
  const view = useSafetySpotFetches();

  return (
    <AdminPage
      title="시설 현황 — 외부 수집"
      description="경로 탐색이 일으킨 안심시설 공공데이터 호출의 종류별 집계입니다."
      onReload={view.reload}
      reloading={view.status === 'loading'}
    >
      <SafetySpotFetchPanel status={view.status} fetches={view.data} errorMessage={view.error} />
    </AdminPage>
  );
}
