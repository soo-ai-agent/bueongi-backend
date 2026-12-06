import { describe, expect, it } from 'vitest';

import { formatRelativeTime, summarizeAlertCategories, summarizeAlertSeverities } from './alertCategory';
import type { AdminAlert, AlertSeverity } from '../types/alerts';

const KINDS: Record<string, { label: string; severity: AlertSeverity }> = {
  'api-500': { label: '서버 오류(미처리 500)', severity: 'critical' },
  'share-store-unavailable': { label: '위치 공유 저장소 장애', severity: 'critical' },
  'place-search-failed': { label: '장소 검색 실패', severity: 'degraded' },
  'tmap-route-failed': { label: '경로 검색 실패', severity: 'degraded' },
  'safety-spot-fetch-failed': { label: '시설 수집 실패', severity: 'degraded' },
};

/** 서버가 보내는 모양 그대로 — 종류를 모르면 key 의 ':' 앞부분이 이름, 심각도는 unknown. */
function alert(key: string): AdminAlert {
  const category: string = key.split(':')[0];
  const kind = KINDS[category] ?? { label: category, severity: 'unknown' };
  return { atEpochMs: 1720000000000, key, title: 't', detail: 'd', category, label: kind.label, severity: kind.severity };
}

describe('summarizeAlertCategories', () => {
  it('카테고리별 건수를 집계하고 건수 내림차순으로 정렬한다', () => {
    const summary = summarizeAlertCategories([
      alert('api-500:A'),
      alert('api-500:B'),
      alert('place-search-failed'),
      alert('safety-spot-fetch-failed:cctv'),
      alert('safety-spot-fetch-failed:police'),
      alert('safety-spot-fetch-failed:safehouse'),
    ]);
    expect(summary.map((c) => [c.id, c.count])).toEqual([
      ['safety-spot-fetch-failed', 3],
      ['api-500', 2],
      ['place-search-failed', 1],
    ]);
  });

  it('동수는 라벨 오름차순으로 정렬한다(ko locale)', () => {
    const summary = summarizeAlertCategories([alert('api-500:X'), alert('tmap-route-failed')]);
    // '경로 검색 실패'(tmap) < '서버 오류(미처리 500)'(api-500) — localeCompare(ko) 기준
    expect(summary.map((c) => [c.id, c.count])).toEqual([
      ['tmap-route-failed', 1],
      ['api-500', 1],
    ]);
  });

  it('빈 배열이면 빈 집계', () => {
    expect(summarizeAlertCategories([])).toEqual([]);
  });
});

describe('summarizeAlertSeverities', () => {
  it('카테고리 severity 기준으로 심각도 버킷과 총계를 집계한다', () => {
    const summary = summarizeAlertSeverities([
      alert('api-500:A'), // critical
      alert('share-store-unavailable'), // critical
      alert('place-search-failed'), // degraded
      alert('tmap-route-failed'), // degraded
      alert('safety-spot-fetch-failed:cctv'), // degraded
      alert('mystery-signal:x'), // unknown
    ]);
    expect(summary).toEqual({ critical: 2, degraded: 3, unknown: 1, total: 6 });
  });

  it('빈 배열이면 모든 버킷 0', () => {
    expect(summarizeAlertSeverities([])).toEqual({
      critical: 0, degraded: 0, unknown: 0, total: 0
    });
  });
});

describe('formatRelativeTime', () => {
  const now: number = 1_720_000_000_000;

  it('0/결측이면 "—"', () => {
    expect(formatRelativeTime(0, now)).toBe('—');
  });

  it('1분 미만과 미래(시계 오차)는 "방금 전"', () => {
    expect(formatRelativeTime(now - 30_000, now)).toBe('방금 전');
    expect(formatRelativeTime(now + 5_000, now)).toBe('방금 전');
  });

  it('분/시간/일 단위로 표기한다', () => {
    expect(formatRelativeTime(now - 5 * 60_000, now)).toBe('5분 전');
    expect(formatRelativeTime(now - 3 * 3_600_000, now)).toBe('3시간 전');
    expect(formatRelativeTime(now - 2 * 86_400_000, now)).toBe('2일 전');
  });

  it('7일 이상은 절대 날짜로 폴백한다', () => {
    const old: number = now - 10 * 86_400_000;
    expect(formatRelativeTime(old, now)).toBe(new Date(old).toLocaleDateString('ko-KR'));
  });
});
