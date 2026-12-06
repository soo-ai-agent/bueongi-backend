import type { SafetySpotType } from './safetySpotStatus';

export interface SafetySpotFetchStatus {
  type: SafetySpotType;
  successCount: number;
  failureCount: number;
  lastAtMs: number;
  lastScope: string;
  /** 마지막 호출이 실패였으면 null. */
  lastReceivedCount: number | null;
}
