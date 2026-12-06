import type { SafetySpotType } from '../enums/safetySpot';

export interface SafetySpotFillProgress {
  scope: string;
  nextPage: number;
  totalPages: number | null;
  callCount: number;
  receivedCount: number;
  savedCount: number;
  completed: boolean;
  updatedAt: string;
}

export interface SafetySpotFillStatus {
  type: SafetySpotType;
  label: string;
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
  totalPages: number | null;
  completed: boolean;
}

export interface SafetySpotFillParams {
  type: SafetySpotType;
  scope: string;
  maxCalls: number;
  restart: boolean;
}
