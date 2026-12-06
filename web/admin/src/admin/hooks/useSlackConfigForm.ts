import { useState } from 'react';
import type { SlackConfigSummary, SlackConfigUpdateInput } from '../types/slackConfig';

export const THROTTLE_MIN: number = 1;
export const THROTTLE_MAX: number = 1440;

/** config에서 음소거된 분류 키 집합을 만든다(편집 상태 초기값·동기화). */
function mutedKeys(config: SlackConfigSummary): Set<string> {
  return new Set(config.categories.filter((c) => c.muted).map((c) => c.key));
}

/** 두 키 집합이 같은지(미저장 변경 판정에 사용). */
function sameKeys(a: Set<string>, b: Set<string>): boolean {
  if (a.size !== b.size) {
    return false;
  }
  for (const key of a) {
    if (!b.has(key)) {
      return false;
    }
  }
  return true;
}

export interface SlackConfigFormParams {
  config: SlackConfigSummary;
  saving: boolean;
  onSave: (input: SlackConfigUpdateInput) => void;
}

export interface SlackConfigFormState {
  enabled: boolean;
  throttleText: string;
  throttle: number;
  muted: Set<string>;
  throttleValid: boolean;
  isDirty: boolean;
  canSave: boolean;
  toggleEnabled: () => void;
  setThrottleText: (text: string) => void;
  toggleMuted: (key: string) => void;
  revert: () => void;
  submit: () => void;
}

/**
 * config 를 초기값으로 로컬 편집 상태를 두고, config 가 바뀌면(저장·재조회) 렌더 중 동기화한다
 * (useEffect 대신 React 권장 패턴). 저장 실행은 호출부가 소유하고 이 훅은 입력만 모은다.
 */
export function useSlackConfigForm({
  config,
  saving,
  onSave,
}: SlackConfigFormParams): SlackConfigFormState {
  const [prevConfig, setPrevConfig] = useState(config);
  const [enabled, setEnabled] = useState(config.enabled);
  const [throttleText, setThrottleText] = useState(String(config.throttleMinutes));
  const [muted, setMuted] = useState<Set<string>>(() => mutedKeys(config));

  if (prevConfig !== config) {
    setPrevConfig(config);
    setEnabled(config.enabled);
    setThrottleText(String(config.throttleMinutes));
    setMuted(mutedKeys(config));
  }

  const throttle: number = Number(throttleText);
  const throttleValid: boolean =
    throttleText.trim().length > 0 &&
    Number.isInteger(throttle) &&
    throttle >= THROTTLE_MIN &&
    throttle <= THROTTLE_MAX;
  // 저장된 config 대비 편집값이 달라졌는지(미저장 변경). 렌더 중 계산 — 상태로 두지 않는다.
  const isDirty: boolean =
    enabled !== config.enabled ||
    throttleText !== String(config.throttleMinutes) ||
    !sameKeys(muted, mutedKeys(config));
  const canSave: boolean = throttleValid && isDirty && !saving;

  function toggleMuted(key: string): void {
    setMuted((prev) => {
      const next: Set<string> = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }

  function revert(): void {
    setEnabled(config.enabled);
    setThrottleText(String(config.throttleMinutes));
    setMuted(mutedKeys(config));
  }

  function submit(): void {
    if (!canSave) {
      return;
    }
    onSave({ enabled, throttleMinutes: throttle, mutedCategories: [...muted] });
  }

  function toggleEnabled(): void {
    setEnabled((prev) => !prev);
  }

  return {
    enabled, throttleText, throttle, muted, throttleValid, isDirty, canSave, toggleEnabled,
    setThrottleText, toggleMuted, revert, submit
  };
}
