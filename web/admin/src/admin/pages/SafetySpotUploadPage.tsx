import { useNavigate } from 'react-router';
import { AdminPage } from './AdminPage';
import { SafetySpotUploadPanel } from '../components/SafetySpotUploadPanel';
import type { ReactElement } from 'react';
import type { NavigateFunction } from 'react-router';

/** 시설 현황 — 표준 CSV 업로드. 올리고 나면 결과를 봐야 하므로 종류별 화면으로 보낸다. */
export function SafetySpotUploadPage(): ReactElement {
  const navigate: NavigateFunction = useNavigate();

  return (
    <AdminPage title="시설 현황 — CSV 업로드">
      <SafetySpotUploadPanel onUploaded={() => void navigate('/admin/safetySpots')} />
    </AdminPage>
  );
}
