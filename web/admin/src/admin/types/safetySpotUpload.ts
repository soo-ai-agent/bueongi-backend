import type { SafetySpotType } from '../enums/safetySpot';

export interface SafetySpotUploadResult {
  type: SafetySpotType;
  coordSystem: string;
  received: number;
  saved: number;
  skipped: number;
}
