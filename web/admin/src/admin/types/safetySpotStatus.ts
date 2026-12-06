import type { SafetySpotType } from '../enums/safetySpot';

export interface SafetySpotStatus {
  type: SafetySpotType;
  loadedCount: number;
  lastRefreshAtMs: number | null;
  lastRefreshCount: number | null;
  fileCount: number;
  apiCount: number;
}
