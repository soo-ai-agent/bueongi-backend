import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { OpsStatusPanel } from './OpsStatusPanel';
import type { AdminAlert } from '../types/alerts';
import type { ActiveShareSession, ShareStatus } from '../types/shareStatus';

const noop = () => {};
const share = (activeSessions: number): ShareStatus => ({ activeSessions });

const SERVER_ERROR: Partial<AdminAlert> = { category: 'api-500', label: '서버 오류(미처리 500)', severity: 'critical' };
const SHARE_STORE: Partial<AdminAlert> = { category: 'share-store-unavailable', label: '위치 공유 저장소 장애', severity: 'critical' };
const PLACE_SEARCH: Partial<AdminAlert> = { category: 'place-search-failed', label: '장소 검색 실패', severity: 'degraded' };

function alert(overrides: Partial<AdminAlert> = {}): AdminAlert {
  return {
    atEpochMs: 1720000000000, key: 'safety-spot-fetch-failed:cctv', title: '시설 수집 실패', detail: 'CCTV 0건',
    category: 'safety-spot-fetch-failed', label: '시설 수집 실패', severity: 'degraded',
    ...overrides
  };
}

describe('OpsStatusPanel 3상태', () => {
  it('로딩 상태를 렌더한다', () => {
    const html: string = renderToString(
      <OpsStatusPanel status="loading" share={share(0)} alerts={[]} onRetry={noop} />,
    );
    expect(html).toContain('admin-ops-status-loading');
    expect(html).toContain('불러오는 중');
  });

  it('에러 상태에 재시도 버튼과 메시지를 렌더한다', () => {
    const html: string = renderToString(
      <OpsStatusPanel
        status="error"
        share={share(0)}
        alerts={[]}
        errorMessage="현황 실패"
        onRetry={noop}
      />,
    );
    expect(html).toContain('admin-ops-status-error');
    expect(html).toContain('admin-ops-status-retry');
    expect(html).toContain('현황 실패');
  });

  it('알림이 비었으면 "최근 장애 알림 없음" 정상 안내를 렌더한다(타임라인 아님)', () => {
    const html: string = renderToString(
      <OpsStatusPanel status="ready" share={share(3)} alerts={[]} onRetry={noop} />,
    );
    expect(html).toContain('admin-ops-status-panel');
    expect(html).toContain('admin-alerts-empty');
    expect(html).toContain('최근 장애 알림 없음');
    expect(html).not.toContain('admin-alerts-timeline');
  });
});

describe('OpsStatusPanel 세션 수 게이지', () => {
  it('활성 세션 수를 강조(emerald) 표기한다', () => {
    const html: string = renderToString(
      <OpsStatusPanel status="ready" share={share(1234)} alerts={[]} onRetry={noop} />,
    );
    expect(html).toContain('admin-share-active-sessions');
    expect(html).toContain('1,234');
    expect(html).toContain('text-emerald-300');
    expect(html).toContain('개 진행 중');
  });

  it('0이면 중립(회색)으로 "지금 공유 중 없음"을 안내한다', () => {
    const html: string = renderToString(
      <OpsStatusPanel status="ready" share={share(0)} alerts={[]} onRetry={noop} />,
    );
    expect(html).toContain('admin-share-active-sessions');
    expect(html).toContain('text-slate-300');
    expect(html).toContain('지금 공유 중 없음');
    expect(html).not.toContain('text-emerald-300');
  });
});

function activeSession(overrides: Partial<ActiveShareSession> = {}): ActiveShareSession {
  return {
    token: 'abcdef1234567890',
    shareUrl: 'https://ex/share/abcdef1234567890',
    lat: 37.5,
    lng: 127.0,
    updatedAtMs: Date.now(),
    ttlSeconds: 600,
    viewerActive: true,
    ...overrides,
  };
}

describe('OpsStatusPanel 이동 중 세션 목록', () => {
  it('세션이 없으면(기본) 활성 공유 빈 안내를 렌더한다', () => {
    const html: string = renderToString(
      <OpsStatusPanel status="ready" share={share(0)} alerts={[]} onRetry={noop} />,
    );
    expect(html).toContain('admin-active-shares');
    expect(html).toContain('admin-active-shares-empty');
    expect(html).toContain('지금 공유 중(이동 중)인 사용자가 없습니다.');
  });

  it('세션이 있으면 목록과 시청 배지를 렌더한다', () => {
    const html: string = renderToString(
      <OpsStatusPanel
        status="ready"
        share={share(1)}
        sessions={[activeSession()]}
        alerts={[]}
        onRetry={noop}
      />,
    );
    expect(html).toContain('admin-active-shares-list');
    expect(html).toContain('보호자 시청 중');
  });
});

describe('OpsStatusPanel 장애 알림', () => {
  it('알림 항목에 카테고리 라벨·제목·상세·원본 key를 렌더한다', () => {
    const html: string = renderToString(
      <OpsStatusPanel
        status="ready"
        share={share(2)}
        alerts={[alert({ key: 'api-500:IllegalStateException', ...SERVER_ERROR })]}
        onRetry={noop}
      />,
    );
    expect(html).toContain('admin-alerts-timeline');
    expect(html).toContain('서버 오류'); // api-500 카테고리 라벨
    expect(html).toContain('시설 수집 실패'); // title
    expect(html).toContain('CCTV 0건'); // detail
    expect(html).toContain('api-500:IllegalStateException'); // 원본 key 그대로 노출
  });

  it('카테고리별 발생 건수 분포(막대)를 집계해 렌더한다', () => {
    const alerts: AdminAlert[] = [
      alert({ key: 'api-500:A', ...SERVER_ERROR }),
      alert({ key: 'api-500:B', ...SERVER_ERROR }),
      alert({ key: 'place-search-failed', ...PLACE_SEARCH }),
    ];
    const html: string = renderToString(
      <OpsStatusPanel status="ready" share={share(0)} alerts={alerts} onRetry={noop} />,
    );
    expect(html).toContain('admin-alerts-section');
    expect(html).toContain('장애 유형별 발생 건수');
    expect(html).toContain('장소 검색 실패'); // place-search-failed 라벨
    expect(html).toContain('총 3건'); // 타임라인 총 건수
  });

  it('심각도 요약 스트립에 즉시 확인·부분 장애 건수를 한눈 표기한다(0건 버킷은 생략)', () => {
    const alerts: AdminAlert[] = [
      alert({ key: 'api-500:A', ...SERVER_ERROR }), // critical
      alert({ key: 'share-store-unavailable', ...SHARE_STORE }), // critical
      alert({ key: 'place-search-failed', ...PLACE_SEARCH }), // degraded
    ];
    const html: string = renderToString(
      <OpsStatusPanel status="ready" share={share(0)} alerts={alerts} onRetry={noop} />,
    );
    expect(html).toContain('admin-alerts-severity-summary');
    expect(html).toContain('즉시 확인 2'); // critical 2건 강조(red)
    expect(html).toContain('부분 장애 1'); // degraded 1건(blue)
    expect(html).not.toContain('기타'); // unknown 0건은 생략
  });

  it('가장 최근 알림(첫 항목)을 "최근"으로 강조한다', () => {
    const html: string = renderToString(
      <OpsStatusPanel status="ready" share={share(2)} alerts={[alert()]} onRetry={noop} />,
    );
    expect(html).toContain('최근');
  });
});
