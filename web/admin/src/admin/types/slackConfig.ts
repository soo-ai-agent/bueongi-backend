export interface SlackCategory {
  /** 알림 분류 키(서버 고정). */
  key: string;
  /** 표시용 라벨(서버가 내려준다 — 하드코딩 금지). */
  label: string;
  muted: boolean;
}

export interface SlackConfigSummary {
  /** 서버 env에 웹훅 URL이 설정돼 있는지. false면 저장은 되지만 실제 발송 불가. */
  webhookConfigured: boolean;
  /** 마스킹된 표시용 문자열. 미설정이면 "". 원문은 절대 내려오지 않는다. */
  webhookMasked: string;
  /** 발송 on/off(편집 가능). */
  enabled: boolean;
  /** 스로틀 분(편집 가능, 1~1440). */
  throttleMinutes: number;
  /** 5개 고정 분류(label은 서버 제공). */
  categories: SlackCategory[];
}

export interface SlackConfigUpdateInput {
  enabled: boolean;
  throttleMinutes: number;
  mutedCategories: string[];
}

export interface SlackTestResult {
  /** 테스트 알림이 실제로 발송됐는지. 비활성/웹훅 미설정이면 false. */
  sent: boolean;
  enabled: boolean;
}
