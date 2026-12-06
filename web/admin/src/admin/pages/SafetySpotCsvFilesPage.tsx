import { AdminPage } from './AdminPage';
import { SafetySpotCsvFilePanel } from '../components/SafetySpotCsvFilePanel';
import { useSafetySpotCsvFiles } from '../hooks/useSafetySpotCsvFiles';

export function SafetySpotCsvFilesPage() {
  const view = useSafetySpotCsvFiles();

  return (
    <AdminPage
      title="시설 현황 — CSV 파일"
      description="원천은 저장소에 든 공공데이터 파일, 업로드는 관리자가 올린 최신 원본입니다."
      onReload={view.reload}
      reloading={view.filesStatus === 'loading'}
    >
      <SafetySpotCsvFilePanel view={view} />
    </AdminPage>
  );
}
