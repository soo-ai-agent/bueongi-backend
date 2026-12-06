import { useNavigate } from 'react-router';
import { AdminPage } from './AdminPage';
import { SafetySpotUploadPanel } from '../components/SafetySpotUploadPanel';
import type { ReactElement } from 'react';
import type { NavigateFunction } from 'react-router';

export function SafetySpotUploadPage(): ReactElement {
  const navigate: NavigateFunction = useNavigate();

  return (
    <AdminPage title="시설 현황 — CSV 업로드">
      <SafetySpotUploadPanel onUploaded={() => void navigate('/admin/safetySpots')} />
    </AdminPage>
  );
}
