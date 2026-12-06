import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { ActiveSharesList } from './ActiveSharesList';
import { formatLatLng, formatTtl } from '../lib/activeShareFormat';
import type { ActiveShareSession } from '../types/shareStatus';

const NOW: number = 1_700_000_000_000;

/** 위치 좌표를 앱 내 상세로 잇는 Link가 라우터 컨텍스트를 요구하므로, 목록 렌더는 MemoryRouter로 감싼다. */
function renderList(sessions: ActiveShareSession[]): string {
  return renderToString(
    <MemoryRouter>
      <ActiveSharesList sessions={sessions} now={NOW} />
    </MemoryRouter>,
  );
}

function session(overrides: Partial<ActiveShareSession> = {}): ActiveShareSession {
  return {
    token: 'abcdef1234567890',
    shareUrl: 'https://bueongi.example/share/abcdef1234567890',
    lat: 37.51234,
    lng: 127.05678,
    updatedAtMs: NOW - 5000,
    ttlSeconds: 1800,
    viewerActive: true,
    ...overrides,
  };
}

describe('formatTtl', () => {
  it('60초 이상은 분으로 내림 표기한다', () => {
    expect(formatTtl(1800)).toBe('30분 남음');
    expect(formatTtl(120)).toBe('2분 남음');
    expect(formatTtl(119)).toBe('1분 남음');
  });

  it('60초 미만은 초로 표기하고 음수/0은 0초로 방어한다', () => {
    expect(formatTtl(45)).toBe('45초 남음');
    expect(formatTtl(0)).toBe('0초 남음');
    expect(formatTtl(-10)).toBe('0초 남음');
  });
});

describe('formatLatLng', () => {
  it('좌표를 소수 5자리로 표기한다', () => {
    expect(formatLatLng(37.51234, 127.05678)).toBe('37.51234, 127.05678');
  });

  it('둘 중 하나라도 null이면 "위치 수신 전"', () => {
    expect(formatLatLng(null, 127.0)).toBe('위치 수신 전');
    expect(formatLatLng(37.5, null)).toBe('위치 수신 전');
  });
});

describe('ActiveSharesList 빈 상태', () => {
  it('세션이 없으면 안내 문구를 렌더한다(목록 아님)', () => {
    const html: string = renderList([]);
    expect(html).toContain('admin-active-shares');
    expect(html).toContain('admin-active-shares-empty');
    expect(html).toContain('지금 공유 중(이동 중)인 사용자가 없습니다.');
    expect(html).not.toContain('admin-active-shares-list');
  });
});

describe('ActiveSharesList 세션 렌더', () => {
  /**
   * 회귀 가드: 보호자 URL(`/share/{token}`)을 여는 링크가 목록에 있으면 관리자 열람이
   * 시청자로 집계돼 사용자 앱에 "부엉이 동행 중"이 뜬다. 상세 동선은 관리자 경로 하나뿐이어야 한다.
   */
  it('보호자 URL로 나가는 링크를 두지 않는다(관리자 열람이 시청자로 집계되면 안 됨)', () => {
    const html: string = renderList([session()]);
    expect(html).toContain('admin-active-shares-list');
    expect(html).not.toContain('href="https://bueongi.example/share/abcdef1234567890"');
    expect(html).not.toContain('target="_blank"');
    expect(html).not.toContain('보호자 화면 열기');
  });

  it('토큰 앞 일부만 라벨로 노출한다(전체 노출 금지)', () => {
    const html: string = renderList([session()]);
    expect(html).toContain('#abcdef12');
    expect(html).not.toContain('>#abcdef1234567890<');
  });

  it('좌표를 소수 5자리로, 미수신이면 "위치 수신 전"으로 표기한다', () => {
    const withLoc: string = renderList([session()]);
    expect(withLoc).toContain('37.51234, 127.05678');

    const noLoc: string = renderList([session({ lat: null, lng: null })]);
    expect(noLoc).toContain('위치 수신 전');
  });

  it('위치를 받은 세션의 좌표를 앱 내 상세(/admin/share/sessions/{token})로 잇는다', () => {
    const html: string = renderList([session()]);
    expect(html).toContain('admin-active-share-location-link');
    expect(html).toContain('href="/admin/share/sessions/abcdef1234567890"');
  });

  it('위치 미수신 세션은 상세 링크 대신 "위치 수신 전"만 표기한다(링크 없음)', () => {
    const html: string = renderList([session({ lat: null, lng: null })]);
    expect(html).not.toContain('admin-active-share-location-link');
    expect(html).not.toContain('href="/admin/share/sessions/abcdef1234567890"');
    expect(html).toContain('위치 수신 전');
  });

  it('남은 TTL을 표기하고 5분 미만이면 강조(amber)한다', () => {
    const relaxed: string = renderList([session({ ttlSeconds: 1800 })]);
    expect(relaxed).toContain('30분 남음');
    expect(relaxed).not.toContain('text-amber-300');

    const imminent: string = renderList([session({ ttlSeconds: 120 })]);
    expect(imminent).toContain('2분 남음');
    expect(imminent).toContain('text-amber-300');
  });

  it('보호자 시청 중이면 emerald 배지를, 아니면 대기 배지를 렌더한다', () => {
    const watching: string = renderList([session({ viewerActive: true })]);
    expect(watching).toContain('보호자 시청 중');
    expect(watching).toContain('text-emerald-300');

    const waiting: string = renderList([session({ viewerActive: false })]);
    expect(waiting).toContain('보호자 대기');
    expect(waiting).not.toContain('보호자 시청 중');
  });

  it('최근 갱신은 상대시간으로, 오래되면 "(갱신 지연)"으로 구분한다', () => {
    const fresh: string = renderList([session({ updatedAtMs: NOW - 5000 })]);
    expect(fresh).toContain('방금 전');
    expect(fresh).not.toContain('(갱신 지연)');

    const stale: string = renderList([session({ updatedAtMs: NOW - 60000 })]);
    expect(stale).toContain('1분 전');
    expect(stale).toContain('(갱신 지연)');
  });
});
