import type { SafetySpotStatus } from '../types/safetySpotStatus';
import { SafetySpotHealth } from '../enums/safetySpot';

export const STALE_THRESHOLD_MS: number = 45 * 24 * 60 * 60 * 1000;

export interface SafetySpotCoverage {
  safetySpot: SafetySpotStatus;
  health: SafetySpotHealth;
  share: number;
}

export interface CoverageSummary {
  items: SafetySpotCoverage[];
  totalLoaded: number;
  empty: SafetySpotCoverage[];
  stale: SafetySpotCoverage[];
}

export function safetySpotHealth(safetySpot: SafetySpotStatus, now: number): SafetySpotHealth {
  if (safetySpot.loadedCount === 0) {
    return SafetySpotHealth.EMPTY;
  }
  const refreshedAt: number | null = safetySpot.lastRefreshAtMs;
  if (refreshedAt !== null && now - refreshedAt > STALE_THRESHOLD_MS) {
    return SafetySpotHealth.STALE;
  }
  return SafetySpotHealth.OK;
}

export function summarizeCoverage(safetySpots: SafetySpotStatus[], now: number): CoverageSummary {
  const totalLoaded: number = safetySpots.reduce(
    (sum, safetySpot) => sum + safetySpot.loadedCount,
    0,
  );
  const items: SafetySpotCoverage[] = safetySpots.map((safetySpot) => ({
    safetySpot,
    health: safetySpotHealth(safetySpot, now),
    share: totalLoaded > 0 ? safetySpot.loadedCount / totalLoaded : 0,
  }));
  return {
    items, totalLoaded, empty: items.filter((item) => item.health === SafetySpotHealth.EMPTY),
    stale: items.filter((item) => item.health === SafetySpotHealth.STALE)
  };
}
