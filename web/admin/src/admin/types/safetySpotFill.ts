import type { SafetySpotType } from '../enums/safetySpot';

export interface SafetySpotFillProgress {
  /** 'nationwide' 또는 개방자치단체코드 7자리. */
  scope: string;
  nextPage: number;
  // 원천이 전체 건수를 알려 주지 않으면 null 이다.
  totalPages: number | null;
  callCount: number;
  receivedCount: number;
  savedCount: number;
  completed: boolean;
  /** ISO-8601 시각. */
  updatedAt: string;
}

export interface SafetySpotFillStatus {
  type: SafetySpotType;
  label: string;
  /** 서버에 그 원천의 인증키가 있는지. */
  enabled: boolean;
  nationwideOnly: boolean;
  fills: SafetySpotFillProgress[];
}

export interface SafetySpotFillResult {
  type: SafetySpotType;
  scope: string;
  calls: number;
  received: number;
  saved: number;
  duplicated: number;
  nextPage: number;
  // 원천이 전체 건수를 알려 주지 않으면 null 이다.
  totalPages: number | null;
  completed: boolean;
}

export interface SafetySpotFillParams {
  type: SafetySpotType;
  scope: string;
  maxCalls: number;
  restart: boolean;
}
