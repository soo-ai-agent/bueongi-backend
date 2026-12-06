import { AdminPage } from './AdminPage';
import { SlackConfigPanel } from '../components/SlackConfigPanel';
import { useSlackPage, type SlackPageState } from '../hooks/useSlackPage';

export function SlackPage() {
  const {
    config,
    status,
    errorMessage,
    saving,
    testing,
    saveError,
    saved,
    testResult,
    retry,
    save,
    test,
  }: SlackPageState = useSlackPage();

  return (
    <AdminPage title="Slack 알림 설정" onReload={retry} reloading={status === 'loading'}>
      <SlackConfigPanel
        status={status}
        config={config}
        errorMessage={errorMessage}
        onRetry={retry}
        onSave={save}
        onTest={test}
        saving={saving}
        testing={testing}
        saveError={saveError}
        saved={saved}
        testResult={testResult}
      />
    </AdminPage>
  );
}
