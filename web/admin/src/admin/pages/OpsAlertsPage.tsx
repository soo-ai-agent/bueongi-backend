import { AdminPage } from './AdminPage';
import { OpsStatusPanel } from '../components/OpsStatusPanel';
import { useOpsStatus } from '../hooks/useOpsStatus';

/** 장애 알림 — 외부 API·서비스 이상 이력. */
export function OpsAlertsPage() {
  const { data, status, error, reload } = useOpsStatus();

  return (
    <AdminPage title="장애 알림" onReload={reload} reloading={status === 'loading'}>
      <OpsStatusPanel
        status={status}
        share={data.share}
        alerts={data.alerts}
        section="alerts"
        showSessions={false}
        errorMessage={error}
        onRetry={reload}
      />
    </AdminPage>
  );
}
