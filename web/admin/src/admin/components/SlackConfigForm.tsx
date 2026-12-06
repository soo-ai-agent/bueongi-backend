import {  } from 'lucide-react';
import { Tag } from '../../common/components/ui/Tag';
import { Button } from '../../common/components/ui/Button';
import type { SlackConfigSummary, SlackConfigUpdateInput, SlackTestResult } from '../types/slackConfig';
import {
  THROTTLE_MAX, THROTTLE_MIN, useSlackConfigForm, type SlackConfigFormState
} from '../hooks/useSlackConfigForm';

export interface SlackConfigFormProps {
  config: SlackConfigSummary;
  onSave: (input: SlackConfigUpdateInput) => void;
  onTest: () => void;
  saving: boolean;
  testing: boolean;
  saveError?: string; // 저장이 실패했을 때만 채워짐
  /** 직전 저장이 성공했는지(성공 피드백 표시용). 편집이 생기면 폼이 스스로 숨긴다. */
  saved?: boolean;
  testResult?: SlackTestResult; // 테스트 발송을 한 번도 안 눌렀으면 없음
}

/**
 * 테스트 발송 결과 문구 — 성공이면 발송 사실을, 실패면 저장된 설정에서 파생한 정확한 사유를 밝힌다.
 * 사유는 서버가 실제 발송에 쓰는 저장 상태(config)만으로 판정한다(편집 중 초안이 아님).
 */
function testResultMessage(result: SlackTestResult, config: SlackConfigSummary): string {
  if (result.sent) {
    return '테스트 알림을 보냈어요.';
  }
  if (!config.webhookConfigured) {
    return '발송 안 됨 — 웹훅 URL이 설정되지 않았어요.';
  }
  if (!config.enabled) {
    return '발송 안 됨 — 알림 발송이 꺼져 있어요.';
  }
  return '발송 안 됨 — 잠시 후 다시 시도해 주세요.';
}

/** on/off 토글 버튼(발송·음소거 공용). aria-pressed로 상태를 노출한다. */
function ToggleButton({
  pressed,
  onLabel,
  offLabel,
  onToggle,
  testId,
}: {
  pressed: boolean;
  onLabel: string;
  offLabel: string;
  onToggle: () => void;
  // 테스트가 잡아야 하는 토글만 준다.
  testId?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      data-testid={testId}
      onClick={onToggle}
      className={
        pressed
          ? 'rounded-full bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-300'
          : 'rounded-full bg-slate-600 px-3 py-1.5 text-xs font-semibold text-slate-300'
      }
    >
      {pressed ? onLabel : offLabel}
    </button>
  );
}

/**
 * Slack 알림 설정 편집 폼(ready 전용). config를 초기값으로 로컬 편집 상태를 두고,
 * config가 바뀌면(저장·재조회) 렌더 중 동기화한다(useEffect 대신 React 권장 패턴).
 * 저장/테스트 실행은 부모가 소유하며 props 핸들러로 올린다.
 */
export function SlackConfigForm({
  config,
  onSave,
  onTest,
  saving,
  testing,
  saveError,
  saved,
  testResult,
}: SlackConfigFormProps) {
  const {
    enabled,
    throttleText,
    throttle,
    muted,
    throttleValid,
    isDirty,
    canSave,
    toggleEnabled,
    setThrottleText,
    toggleMuted,
    revert,
    submit,
  }: SlackConfigFormState = useSlackConfigForm({ config, saving, onSave });

  return (
    <div data-testid="admin-slack-config-panel" className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 rounded-2xl border border-slate-700 bg-slate-800/60 p-4">
        <h3 className="text-xs font-semibold text-slate-400">웹훅 상태</h3>
        {config.webhookConfigured ? (
          <div className="flex flex-col gap-1.5">
            <Tag variant="mint">웹훅 연결됨</Tag>
            <p className="truncate text-xs text-slate-400" title={config.webhookMasked}>
              {config.webhookMasked}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            <Tag variant="yellow">웹훅 URL 미설정</Tag>
            <p className="text-xs text-slate-400">저장은 되지만 실제 알림 발송은 되지 않아요.</p>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-700 bg-slate-800/60 p-4">
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-medium text-slate-200">알림 발송</span>
          <span className="text-xs text-slate-500">끄면 모든 운영 알림을 보내지 않아요.</span>
        </div>
        <ToggleButton
          pressed={enabled}
          onLabel="켜짐"
          offLabel="꺼짐"
          onToggle={toggleEnabled}
          testId="admin-slack-config-enabled"
        />
      </div>

      <div className="flex flex-col gap-2 rounded-2xl border border-slate-700 bg-slate-800/60 p-4">
        <label htmlFor="admin-slack-throttle" className="text-sm font-medium text-slate-200">
          스로틀(분)
        </label>
        <input
          id="admin-slack-throttle"
          type="number"
          min={THROTTLE_MIN}
          max={THROTTLE_MAX}
          value={throttleText}
          onChange={(e) => setThrottleText(e.target.value)}
          data-testid="admin-slack-config-throttle"
          className="w-32 rounded-2xl border border-slate-600 bg-slate-900 px-4 py-2.5 text-slate-50 outline-none focus:border-blue-400"
        />
        {throttleValid ? (
          <p data-testid="admin-slack-config-throttle-hint" className="text-xs text-slate-500">
            {`같은 알림은 ${throttle}분 안에 한 번만 보내요.`}
          </p>
        ) : (
          <p data-testid="admin-slack-config-throttle-error" className="text-xs text-amber-300">
            {`${THROTTLE_MIN}~${THROTTLE_MAX} 사이 숫자를 입력하세요.`}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-700 bg-slate-800/60 p-4">
        <div className="flex flex-col gap-1">
          <h3 className="text-xs font-semibold text-slate-400">알림 분류별 음소거</h3>
          <p className="text-xs text-slate-500">
            분류별 이벤트가 발생하면 Slack으로 알림을 보내요. 음소거하면 그 분류만 제외돼요.
          </p>
        </div>
        <ul className="flex flex-col gap-2">
          {config.categories.map((category) => (
            <li key={category.key} className="flex items-center justify-between gap-3">
              <span className="truncate text-sm text-slate-300" title={category.label}>
                {category.label}
              </span>
              <ToggleButton
                pressed={muted.has(category.key)}
                onLabel="음소거"
                offLabel="알림"
                onToggle={() => toggleMuted(category.key)}
                testId={`admin-slack-mute-${category.key}`}
              />
            </li>
          ))}
        </ul>
      </div>

      {isDirty && (
        <p data-testid="admin-slack-config-dirty" className="text-xs font-medium text-amber-300">
          저장되지 않은 변경이 있어요. 저장을 눌러 반영하세요.
        </p>
      )}
      {saved && !isDirty && !saveError && (
        <p data-testid="admin-slack-config-saved" className="text-sm text-emerald-300">
          변경사항을 저장했어요.
        </p>
      )}
      {testResult && (
        <p
          data-testid="admin-slack-config-test-result"
          className={testResult.sent ? 'text-sm text-emerald-300' : 'text-sm text-amber-300'}
        >
          {testResultMessage(testResult, config)}
        </p>
      )}
      {saveError && (
        <p data-testid="admin-slack-config-save-error" className="text-sm text-red-400">
          {saveError}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={testing}
          onClick={onTest}
          data-testid="admin-slack-config-test"
        >
          {testing ? '보내는 중…' : '테스트 알림 보내기'}
        </Button>
        {isDirty && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={saving}
            onClick={revert}
            data-testid="admin-slack-config-revert"
          >
            되돌리기
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          disabled={!canSave}
          onClick={submit}
          data-testid="admin-slack-config-save"
        >
          {saving ? '저장 중…' : '저장'}
        </Button>
      </div>
    </div>
  );
}
