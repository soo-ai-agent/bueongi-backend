import type { SafetySpotStatus } from '../types/safetySpotStatus';
import { SafetySpotHealth } from '../enums/safetySpot';

/**
 * 안심시설 데이터 커버리지·건강도 파생 로직(순수 함수) — SafetySpotStatusPanel이 렌더 중 호출한다.
 * 백엔드는 시설을 월 1회(기동 1회 + 매월 cron) 갱신하므로, 그 주기를 넘겨 오래된 데이터를 "오래됨"으로 경고한다.
 * 프레젠테이션과 분리해 두어 시간·집계 규칙을 결정적으로 테스트한다(now를 인자로 받는다).
 */

/** 월 1회 갱신 주기 + 여유 버퍼(15일). 실효 신선도가 이보다 오래되면 stale(경고). */
export const STALE_THRESHOLD_MS: number = 45 * 24 * 60 * 60 * 1000;

/** 종류 1종 + 파생 판정(건강도·비중). */
export interface SafetySpotCoverage {
  safetySpot: SafetySpotStatus;
  health: SafetySpotHealth;
  /** 전체 적재 건수 대비 이 종류의 비중(0~1). 총합이 0이면 0. */
  share: number;
}

/** 커버리지 집계 — 종류별 판정 목록 + 총 적재 건수 + 비었(empty)·오래된(stale) 종류. */
export interface CoverageSummary {
  items: SafetySpotCoverage[];
  totalLoaded: number;
  empty: SafetySpotCoverage[];
  stale: SafetySpotCoverage[];
}

/** 건강도 판정 — 0건이면 empty(신선도와 무관하게 최우선), 마지막 갱신이 임계보다 오래면 stale, 아니면 ok. 갱신 이력이 없으면 ok(오탐 방지). */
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

/** 커버리지 집계 — safetySpots를 판정 목록으로 변환하고 총합·비었/오래된 종류를 모은다. */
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
