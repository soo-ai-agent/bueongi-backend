import { describe, expect, it } from 'vitest';

import { STALE_THRESHOLD_MS, safetySpotHealth, summarizeCoverage } from './coverage';
import type { SafetySpotStatus } from '../types/safetySpotStatus';
import type { CoverageSummary } from './coverage';
import { SafetySpotType } from '../enums/safetySpot';

const NOW: number = 1_720_000_000_000;

function safetySpot(overrides: Partial<SafetySpotStatus> = {}): SafetySpotStatus {
  return {
    type: SafetySpotType.CCTV, loadedCount: 1200, lastRefreshAtMs: NOW - 1000, lastRefreshCount: 1180,
    fileCount: 900, apiCount: 300, ...overrides
  };
}

describe('safetySpotHealth', () => {
  it('0건이면 신선도와 무관하게 empty(최우선)', () => {
    expect(safetySpotHealth(safetySpot({ loadedCount: 0, lastRefreshAtMs: NOW }), NOW)).toBe(
      'empty',
    );
  });

  it('마지막 갱신이 임계보다 오래면 stale', () => {
    expect(
      safetySpotHealth(safetySpot({ lastRefreshAtMs: NOW - STALE_THRESHOLD_MS - 1 }), NOW),
    ).toBe('stale');
  });

  it('임계 이내면 ok', () => {
    expect(safetySpotHealth(safetySpot({ lastRefreshAtMs: NOW - 1000 }), NOW)).toBe('ok');
  });

  it('적재는 있으나 갱신 이력이 아예 없으면 ok로 둔다(오래됨 오탐 방지)', () => {
    expect(safetySpotHealth(safetySpot({ lastRefreshAtMs: null }), NOW)).toBe('ok');
  });
});

describe('summarizeCoverage', () => {
  it('총 적재 건수를 합산하고 비었/오래된 종류를 분류한다', () => {
    const summary: CoverageSummary = summarizeCoverage(
      [
        safetySpot({ type: SafetySpotType.CCTV, loadedCount: 1000, lastRefreshAtMs: NOW - 1000 }),
        safetySpot({ type: SafetySpotType.POLICE, loadedCount: 0, lastRefreshAtMs: NOW }),
        safetySpot({
          type: SafetySpotType.LAMP, loadedCount: 50, lastRefreshAtMs: NOW - STALE_THRESHOLD_MS - 1
        }),
      ],
      NOW,
    );
    expect(summary.totalLoaded).toBe(1050);
    expect(summary.empty.map((item) => item.safetySpot.type)).toEqual(['police']);
    expect(summary.stale.map((item) => item.safetySpot.type)).toEqual(['lamp']);
    expect(summary.items).toHaveLength(3);
  });

  it('빈 입력이면 총합 0·빈 분류', () => {
    const summary: CoverageSummary = summarizeCoverage([], NOW);
    expect(summary.totalLoaded).toBe(0);
    expect(summary.empty).toEqual([]);
    expect(summary.stale).toEqual([]);
  });

  it('종류별 비중(share)을 총 적재 대비로 계산한다', () => {
    const summary: CoverageSummary = summarizeCoverage(
      [
        safetySpot({ type: SafetySpotType.CCTV, loadedCount: 750 }),
        safetySpot({ type: SafetySpotType.POLICE, loadedCount: 250 }),
      ],
      NOW,
    );
    expect(summary.items[0].share).toBeCloseTo(0.75);
    expect(summary.items[1].share).toBeCloseTo(0.25);
  });

  it('총 적재가 0이면 비중은 0(0 나눗셈 방어)', () => {
    const summary: CoverageSummary = summarizeCoverage([safetySpot({ loadedCount: 0 })], NOW);
    expect(summary.items[0].share).toBe(0);
  });
});
