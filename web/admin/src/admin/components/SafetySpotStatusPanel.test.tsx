import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { SafetySpotStatusPanel } from './SafetySpotStatusPanel';
import type { SafetySpotStatus } from '../types/safetySpotStatus';
import { AdminResourceStatus } from '../enums/resourceStatus';
import { SafetySpotType } from '../enums/safetySpot';

const noop = (): void => {};

function safetySpot(overrides: Partial<SafetySpotStatus> = {}): SafetySpotStatus {
  return {
    type: SafetySpotType.CCTV, loadedCount: 1200, lastRefreshAtMs: 1720000000000, lastRefreshCount: 1180,
    fileCount: 900, apiCount: 300,
    ...overrides
  };
}

describe('SafetySpotStatusPanel 3상태', () => {
  it('로딩 상태를 렌더한다', () => {
    const html: string = renderToString(
      <SafetySpotStatusPanel status={AdminResourceStatus.LOADING} safetySpots={[]} onRetry={noop} />,
    );
    expect(html).toContain('admin-safety-spot-status-loading');
    expect(html).toContain('불러오는 중');
  });

  it('에러 상태에 재시도 버튼과 메시지를 렌더한다', () => {
    const html: string = renderToString(
      <SafetySpotStatusPanel
        status={AdminResourceStatus.ERROR}
        safetySpots={[]}
        errorMessage="현황 실패"
        onRetry={noop}
      />,
    );
    expect(html).toContain('admin-safety-spot-status-error');
    expect(html).toContain('admin-safety-spot-status-retry');
    expect(html).toContain('현황 실패');
  });

  it('safetySpots 빈 배열이면 빈 안내를 렌더한다(패널 아님)', () => {
    const html: string = renderToString(
      <SafetySpotStatusPanel status={AdminResourceStatus.READY} safetySpots={[]} onRetry={noop} />,
    );
    expect(html).toContain('admin-safety-spot-status-empty');
    expect(html).not.toContain('admin-safety-spot-status-panel');
  });
});

describe('SafetySpotStatusPanel 정상 렌더', () => {
  it('카드에 라벨·적재 건수·교체 건수를 표기한다', () => {
    const html: string = renderToString(
      <SafetySpotStatusPanel status={AdminResourceStatus.READY} safetySpots={[safetySpot()]} onRetry={noop} />,
    );
    expect(html).toContain('admin-safety-spot-status-panel');
    expect(html).toContain('admin-safetySpot-card-cctv');
    expect(html).toContain('CCTV');
    expect(html).toContain('1,200');
    expect(html).toContain('1,180');
  });

  it('갱신 이력이 있으면 뱃지가 교체됨이다', () => {
    const html: string = renderToString(
      <SafetySpotStatusPanel
        status={AdminResourceStatus.READY}
        safetySpots={[safetySpot()]}
        onRetry={noop}
      />,
    );
    expect(html).toContain('교체됨');
  });

  it('갱신 시각이 없으면 "갱신 이력 없음"을 표기한다', () => {
    const html: string = renderToString(
      <SafetySpotStatusPanel
        status={AdminResourceStatus.READY}
        safetySpots={[safetySpot({ lastRefreshAtMs: null })]}
        onRetry={noop}
      />,
    );
    expect(html).toContain('갱신 이력 없음');
  });

  it('loadedCount=0이면 데이터 없음 뱃지를 강조 표기한다', () => {
    const html: string = renderToString(
      <SafetySpotStatusPanel
        status={AdminResourceStatus.READY}
        safetySpots={[safetySpot({ type: SafetySpotType.POLICE, loadedCount: 0 })]}
        onRetry={noop}
      />,
    );
    expect(html).toContain('admin-safetySpot-empty-police');
    expect(html).toContain('데이터 없음');
    expect(html).toContain('text-red-300');
  });

  it('출처별 수를 표기하고, 갱신 이력이 없으면 안내한다', () => {
    const html: string = renderToString(
      <SafetySpotStatusPanel
        status={AdminResourceStatus.READY}
        safetySpots={[safetySpot({ lastRefreshAtMs: null, lastRefreshCount: null })]}
        onRetry={noop}
      />,
    );
    expect(html).toContain('admin-safetySpot-origin-cctv');
    expect(html).toContain('파일 900 · API 300');
    expect(html).toContain('갱신 이력 없음');
  });

  it('종류별 적재 건수 막대 그룹을 렌더한다', () => {
    const html: string = renderToString(
      <SafetySpotStatusPanel status={AdminResourceStatus.READY} safetySpots={[safetySpot()]} onRetry={noop} />,
    );
    expect(html).toContain('종류별 적재 건수');
  });
});

describe('SafetySpotStatusPanel 커버리지 개요', () => {
  it('총 적재 건수를 합산해 개요에 표기한다', () => {
    const now: number = Date.now();
    const html: string = renderToString(
      <SafetySpotStatusPanel
        status={AdminResourceStatus.READY}
        safetySpots={[
          safetySpot({ type: SafetySpotType.CCTV, loadedCount: 1000, lastRefreshAtMs: now - 60_000 }),
          safetySpot({ type: SafetySpotType.POLICE, loadedCount: 500, lastRefreshAtMs: now - 60_000 }),
        ]}
        onRetry={noop}
      />,
    );
    expect(html).toContain('admin-safety-spot-overview');
    expect(html).toContain('admin-safety-spot-total');
    expect(html).toContain('1,500');
  });

  it('종류별 비중(전체의 %)을 카드에 표기한다', () => {
    const now: number = Date.now();
    const html: string = renderToString(
      <SafetySpotStatusPanel
        status={AdminResourceStatus.READY}
        safetySpots={[
          safetySpot({ type: SafetySpotType.CCTV, loadedCount: 750, lastRefreshAtMs: now - 60_000 }),
          safetySpot({ type: SafetySpotType.POLICE, loadedCount: 250, lastRefreshAtMs: now - 60_000 }),
        ]}
        onRetry={noop}
      />,
    );
    expect(html).toContain('admin-safetySpot-share-cctv');
    expect(html).toContain('전체의 75%');
    expect(html).toContain('전체의 25%');
  });

  it('적재 0건 카드에는 비중을 표기하지 않는다', () => {
    const now: number = Date.now();
    const html: string = renderToString(
      <SafetySpotStatusPanel
        status={AdminResourceStatus.READY}
        safetySpots={[
          safetySpot({ type: SafetySpotType.POLICE, loadedCount: 0, lastRefreshAtMs: now - 60_000 }),
        ]}
        onRetry={noop}
      />,
    );
    expect(html).not.toContain('admin-safetySpot-share-police');
  });

  it('커버리지 개요에 정상 종류 수(정상 M종)를 표기한다', () => {
    const now: number = Date.now();
    const html: string = renderToString(
      <SafetySpotStatusPanel
        status={AdminResourceStatus.READY}
        safetySpots={[
          safetySpot({ type: SafetySpotType.CCTV, loadedCount: 1000, lastRefreshAtMs: now - 60_000 }),
          safetySpot({ type: SafetySpotType.POLICE, loadedCount: 0, lastRefreshAtMs: now - 60_000 }),
        ]}
        onRetry={noop}
      />,
    );
    expect(html).toContain('admin-safety-spot-healthy');
    expect(html).toContain('정상 1종');
  });

  it('모든 종류가 건강하면 "모든 종류 최신"을 표기하고 점검 필요 목록은 없다', () => {
    const now: number = Date.now();
    const html: string = renderToString(
      <SafetySpotStatusPanel
        status={AdminResourceStatus.READY}
        safetySpots={[
          safetySpot({ type: SafetySpotType.CCTV, loadedCount: 1000, lastRefreshAtMs: now - 60_000 }),
        ]}
        onRetry={noop}
      />,
    );
    expect(html).toContain('모든 종류 최신');
    expect(html).not.toContain('admin-safety-spot-poor');
  });

  it('0건 종류가 있으면 개요에 "데이터 없음 N종"과 점검 필요 목록을 표기한다', () => {
    const now: number = Date.now();
    const html: string = renderToString(
      <SafetySpotStatusPanel
        status={AdminResourceStatus.READY}
        safetySpots={[
          safetySpot({ type: SafetySpotType.CCTV, loadedCount: 1000, lastRefreshAtMs: now - 60_000 }),
          safetySpot({ type: SafetySpotType.POLICE, loadedCount: 0, lastRefreshAtMs: now - 60_000 }),
        ]}
        onRetry={noop}
      />,
    );
    expect(html).toContain('admin-safety-spot-poor');
    expect(html).toContain('데이터 없음 1종');
    expect(html).toContain('점검 필요');
  });

  it('오래된 종류가 있으면 개요·카드에 "오래됨"을 강조한다', () => {
    const now: number = Date.now();
    const staleMs: number = now - 60 * 86_400_000;
    const html: string = renderToString(
      <SafetySpotStatusPanel
        status={AdminResourceStatus.READY}
        safetySpots={[
          safetySpot({ type: SafetySpotType.CCTV, loadedCount: 1000, lastRefreshAtMs: now - 60_000 }),
          safetySpot({ type: SafetySpotType.LAMP, loadedCount: 50, lastRefreshAtMs: staleMs }),
        ]}
        onRetry={noop}
      />,
    );
    expect(html).toContain('오래됨 1종');
    expect(html).toContain('admin-safetySpot-stale-lamp');
  });
});
