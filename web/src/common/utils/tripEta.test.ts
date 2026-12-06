import { describe, expect, it } from 'vitest';
import {
  arrivalTargetMs, liveRemainingSeconds, displayRemainingSeconds, formatDistanceKo, formatRemaining
} from './tripEta';

describe('formatDistanceKo', () => {
  it('거리 m/km 라벨', () => {
    expect(formatDistanceKo(640)).toBe('640m');
    expect(formatDistanceKo(1100)).toBe('1.1km');
  });
});

describe('arrivalTargetMs', () => {
  it('updated_at + remaining_seconds를 절대 도착 목표시각(ms)으로 변환', () => {
    const updatedAt: string = '2026-07-09T09:00:00Z';
    expect(arrivalTargetMs(updatedAt, 600)).toBe(Date.parse(updatedAt) + 600_000);
  });

  it('updated_at 없으면 null(계산 근거 없음)', () => {
    expect(arrivalTargetMs(null, 600)).toBeNull();
  });

  it('remaining_seconds 없으면 null', () => {
    expect(arrivalTargetMs('2026-07-09T09:00:00Z', null)).toBeNull();
  });

  it('파싱 불가 시각은 null', () => {
    expect(arrivalTargetMs('not-a-date', 600)).toBeNull();
  });
});

describe('liveRemainingSeconds', () => {
  const updatedAt: string = '2026-07-09T09:00:00Z';
  const base: number = Date.parse(updatedAt);

  it('갱신 직후엔 보고값 그대로(600s)', () => {
    expect(liveRemainingSeconds(updatedAt, 600, base)).toBe(600);
  });

  it('경과분만큼 라이브로 줄어든다(사용자 화면 카운트다운과 동일 감각)', () => {
    // 갱신 60초 뒤 조회 → 잔여 540초.
    expect(liveRemainingSeconds(updatedAt, 600, base + 60_000)).toBe(540);
  });

  it('목표시각을 지나면 0으로 클램프(음수 방지)', () => {
    expect(liveRemainingSeconds(updatedAt, 600, base + 900_000)).toBe(0);
  });

  it('근거가 없으면 null', () => {
    expect(liveRemainingSeconds(null, 600, base)).toBeNull();
    expect(liveRemainingSeconds(updatedAt, null, base)).toBeNull();
  });
});

describe('displayRemainingSeconds', () => {
  const updatedAt: string = '2026-07-09T09:00:00Z';
  const base: number = Date.parse(updatedAt);

  it('갱신 중(stale=false)엔 라이브 카운트다운을 쓴다', () => {
    expect(
      displayRemainingSeconds({
        stale: false, updatedAt, remainingSeconds: 600, totalTimeS: null, now: base + 120_000
      }),
    ).toBe(480);
  });

  it('끊김(stale=true)엔 카운트다운을 멈추고 마지막 보고 잔여를 그대로 둔다', () => {
    // 시간이 5분 흘러도(now 변화) stale이면 마지막 보고값 600을 유지한다 — 끊긴 데이터로 0분 거짓표기 금지.
    expect(
      displayRemainingSeconds({
        stale: true, updatedAt, remainingSeconds: 600, totalTimeS: null, now: base + 300_000
      }),
    ).toBe(600);
  });

  it('라이브 근거가 없으면 마지막 보고값 → 총시간 순으로 폴백', () => {
    expect(
      displayRemainingSeconds({
        stale: false, updatedAt: null, remainingSeconds: 300, totalTimeS: 900, now: base
      }),
    ).toBe(300);
    expect(
      displayRemainingSeconds({
        stale: false, updatedAt: null, remainingSeconds: null, totalTimeS: 900, now: base
      }),
    ).toBe(900);
  });

  it('값이 하나도 없으면 null(미표시)', () => {
    expect(
      displayRemainingSeconds({
        stale: false, updatedAt: null, remainingSeconds: null, totalTimeS: null, now: base
      }),
    ).toBeNull();
  });
});

describe('formatRemaining (사용자·보호자 공용 형식)', () => {
  it('시간·거리 둘 다 있으면 "N분 · X km 남음"', () => {
    expect(formatRemaining(600, 1234)).toBe('10분 · 1.2km 남음');
  });

  it('시간만/거리만', () => {
    expect(formatRemaining(300, null)).toBe('5분 남음');
    expect(formatRemaining(null, 500)).toBe('500m 남음');
  });

  it('60초 미만도 최소 1분으로 올림(0분 오표기 방지)', () => {
    expect(formatRemaining(20, null)).toBe('1분 남음');
  });

  it('둘 다 없으면 null', () => {
    expect(formatRemaining(null, null)).toBeNull();
  });
});
