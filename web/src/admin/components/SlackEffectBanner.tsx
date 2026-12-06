import { BellOff, BellRing } from 'lucide-react';
import type { SlackConfigSummary } from '../types/slackConfig';

/**
 * 지금 실제로 운영 알림이 나가는지 한눈에 보여주는 상태 배너(읽기 전용, 프레젠테이션 전용).
 * 편집 중인 값이 아니라 저장된 설정(config)만 반영한다 — "지금 효과가 있는" 상태다.
 * 발송 조건은 webhookConfigured && enabled. 아니면 왜 안 나가는지(웹훅 미설정/발송 꺼짐)를 밝힌다.
 */
export function SlackEffectBanner({ config }: { config: SlackConfigSummary }) {
  const sending = config.webhookConfigured && config.enabled;

  if (sending) {
    const mutedLabels: string[] = config.categories
      .filter((category) => category.muted)
      .map((category) => category.label);
    const mutedSummary: string =
      mutedLabels.length > 0
        ? `${mutedLabels.length}개 분류 음소거 · ${mutedLabels.join(', ')}`
        : '음소거된 분류 없음';
    return (
      <div
        data-testid="admin-slack-effect-banner"
        className="flex flex-col gap-1.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4"
      >
        <div className="flex items-center gap-2">
          <BellRing className="h-4 w-4 text-emerald-300" />
          <span className="text-sm font-semibold text-emerald-300">발송 중</span>
        </div>
        <p className="text-xs text-slate-300">운영 알림이 Slack으로 전송되고 있어요.</p>
        <p data-testid="admin-slack-effect-throttle" className="text-xs text-slate-500">
          {`같은 알림은 최소 ${config.throttleMinutes}분 간격으로 보내요.`}
        </p>
        <p data-testid="admin-slack-effect-muted" className="break-words text-xs text-slate-500">
          {mutedSummary}
        </p>
      </div>
    );
  }

  const reason: string = config.webhookConfigured
    ? '알림 발송이 꺼져 있어 아무 알림도 나가지 않아요.'
    : '웹훅 URL이 설정되지 않아 알림이 나가지 않아요.';

  return (
    <div
      data-testid="admin-slack-effect-banner"
      className="flex flex-col gap-1.5 rounded-2xl border border-slate-700 bg-slate-800/60 p-4"
    >
      <div className="flex items-center gap-2">
        <BellOff className="h-4 w-4 text-slate-400" />
        <span className="text-sm font-semibold text-slate-200">발송 안 됨</span>
      </div>
      <p className="text-xs text-slate-400">{reason}</p>
    </div>
  );
}
