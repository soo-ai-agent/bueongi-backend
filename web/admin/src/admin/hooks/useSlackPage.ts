import { useCallback, useState } from 'react';
import { AdminResultMessages } from '../enums/admin';
import { useAdminErrorHandler } from './useAdminErrorHandler';
import { useAdminResource, type AdminResourceStatus } from './useAdminResource';
import { getSlackConfig, testSlack, updateSlackConfig } from '../services/slackConfig';
import type { SlackConfigSummary, SlackConfigUpdateInput, SlackTestResult } from '../types/slackConfig';

const EMPTY_SLACK_CONFIG: SlackConfigSummary = {
  webhookConfigured: false, webhookMasked: '', enabled: false, throttleMinutes: 10, categories: []
};

export interface SlackPageState {
  config: SlackConfigSummary;
  status: AdminResourceStatus;
  errorMessage?: string; // 조회가 실패했을 때만 채워짐
  saving: boolean;
  testing: boolean;
  saveError?: string; // 저장이 실패했을 때만 채워짐
  saved: boolean;
  testResult?: SlackTestResult; // 테스트 발송을 한 번도 안 눌렀으면 없음
  retry: () => void;
  save: (input: SlackConfigUpdateInput) => void;
  test: () => void;
}

/**
 * 표시용 config 는 로컬 상태로 둔다 — 저장 결과를 로딩 깜빡임 없이 즉시 반영하려는 것이다.
 * 재조회로 로더 data 가 바뀌면 렌더 중 동기화한다(useEffect 대신 React 권장 패턴).
 */
export function useSlackPage(): SlackPageState {
  const handleAdminError = useAdminErrorHandler();
  const load = useCallback((signal: AbortSignal) => getSlackConfig({ signal }), []);
  const { data, status, error, reload } = useAdminResource(
    load,
    EMPTY_SLACK_CONFIG,
    'Slack 설정을 불러오지 못했어요.',
  );

  const [config, setConfig] = useState(data);
  const [prevData, setPrevData] = useState(data);
  if (prevData !== data) {
    setPrevData(data);
    setConfig(data);
  }

  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [saveError, setSaveError] = useState<string | undefined>(undefined);
  const [saved, setSaved] = useState(false);
  const [testResult, setTestResult] = useState<SlackTestResult | undefined>(undefined);

  const retry = useCallback(() => {
    setSaveError(undefined);
    setSaved(false);
    reload();
  }, [reload]);

  const save = useCallback(
    (input: SlackConfigUpdateInput) => {
      setSaving(true);
      setSaveError(undefined);
      setSaved(false);
      setTestResult(undefined);
      updateSlackConfig(input)
        .then((summary) => {
          setConfig(summary);
          setSaved(true);
        })
        .catch((err: unknown) => {
          const message: string = handleAdminError(err, AdminResultMessages.SLACK_SAVE_FAILED);
          if (message.length > 0) {
            setSaveError(message);
          }
        })
        .finally(() => setSaving(false));
    },
    [handleAdminError],
  );

  const test = useCallback(() => {
    setTesting(true);
    testSlack()
      .then((result) => setTestResult(result))
      .catch((err: unknown) => {
        const message: string = handleAdminError(err, '');
        if (message.length > 0) {
          setTestResult({ sent: false, enabled: config.enabled });
        }
      })
      .finally(() => setTesting(false));
  }, [handleAdminError, config.enabled]);

  return {
    config, status, errorMessage: error, saving, testing, saveError, saved, testResult, retry, save,
    test
  };
}
