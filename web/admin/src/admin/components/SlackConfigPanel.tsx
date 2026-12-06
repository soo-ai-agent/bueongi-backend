import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '../../common/components/ui/Button';
import { Tag } from '../../common/components/ui/Tag';
import { SlackEffectBanner } from './SlackEffectBanner';
import type { SlackConfigSummary, SlackConfigUpdateInput, SlackTestResult } from '../types/slackConfig';
import { SlackConfigForm } from './SlackConfigForm';

/** 데이터+편집 화면 3상태(로딩·에러·정상). ready에서 편집 폼을 그린다. */
export type SlackConfigPanelStatus = 'loading' | 'error' | 'ready';

interface SlackConfigPanelProps {
  status: SlackConfigPanelStatus;
  config: SlackConfigSummary;
  // 실패했을 때만 채워진다.
  errorMessage?: string;
  onRetry: () => void;
  onSave: (input: SlackConfigUpdateInput) => void;
  onTest: () => void;
  saving: boolean;
  testing: boolean;
  // 저장이 실패했을 때만 채워진다.
  saveError?: string;
  /** 직전 저장이 성공했는지(성공 피드백 표시용). 편집이 생기면 폼이 스스로 숨긴다. */
  saved?: boolean;
  testResult?: SlackTestResult;
}

/**
 * Slack 운영 알림 설정 패널(관리자). 로딩·에러·정상 3상태를 그리고, 정상 상태에서 편집 폼을 렌더한다.
 * 데이터·저장/테스트 진행 상태는 부모가 소유하고 props로 내린다(RouteStatsPanel과 동일 원칙).
 */
export function SlackConfigPanel({
  status,
  config,
  errorMessage,
  onRetry,
  onSave,
  onTest,
  saving,
  testing,
  saveError,
  saved,
  testResult,
}: SlackConfigPanelProps) {
  if (status === 'loading') {
    return (
      <div
        data-testid="admin-slack-config-loading"
        className="flex items-center justify-center gap-3 rounded-2xl border border-slate-700 bg-slate-800/60 py-10 text-slate-400"
      >
        <Loader2 className="h-6 w-6 animate-spin text-blue-400" />
        <p className="text-sm">Slack 설정을 불러오는 중…</p>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div
        data-testid="admin-slack-config-error"
        className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-slate-700 bg-slate-800/60 py-10 text-center"
      >
        <AlertCircle className="h-6 w-6 text-red-400" />
        <p className="text-sm text-slate-300">
          {errorMessage ?? 'Slack 설정을 불러오지 못했어요.'}
        </p>
        <button
          type="button"
          data-testid="admin-slack-config-retry"
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-2xl bg-slate-600 px-4 py-2 text-sm font-medium text-slate-100 hover:bg-slate-500"
        >
          <RefreshCw className="h-4 w-4" />
          다시 시도
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <SlackEffectBanner config={config} />
      <SlackConfigForm
        config={config}
        onSave={onSave}
        onTest={onTest}
        saving={saving}
        testing={testing}
        saveError={saveError}
        saved={saved}
        testResult={testResult}
      />
    </div>
  );
}
