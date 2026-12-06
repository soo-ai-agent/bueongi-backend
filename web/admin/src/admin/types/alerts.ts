/** 서버(AlertSeverity)가 정한 심각도 — critical(즉시 확인), degraded(부분 장애), unknown(종류를 모르는 key). */
export type AlertSeverity = 'critical' | 'degraded' | 'unknown';

export interface AdminAlert {
  atEpochMs: number;
  /** 스로틀용 키(시스템 식별자). 종류 뒤에 ':대상' 이 붙을 수 있다. */
  key: string;
  title: string;
  detail: string;
  /** 알림 종류 key(서버 AlertCategory). */
  category: string;
  /** 알림 종류의 화면 이름. */
  label: string;
  severity: AlertSeverity;
}
