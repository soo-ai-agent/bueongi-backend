import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router';
import { GuardianShare } from './GuardianShare';
import {
  deriveState, headerSubtitle, isArrivalLikelyStopped, isMissedArrivalStopped, isSameRoute, resolveGuardianFraming,
  resolveGuardianMapConfig, staleBannerOf
} from '../lib/guardianShareModel';
import { formatRemaining } from '../../common/utils/tripEta';
import { formatUpdatedAt, isLocationStale } from '../lib/locationFreshness';
import type { ShareRouteContext } from '../types/shareSession';
import type { GuardianFraming, GuardianMapConfig } from '../lib/guardianShareModel';
import type { LatLng } from '../../common/types/geo';
import { RouteMapRouteType, RouteMapPoiType } from '../../common/enums/route';
import { GuardianState, StaleBannerKind } from '../enums/guardian';

describe('deriveState', () => {
  it('만료면 expired', () => {
    expect(deriveState({ lat: 37.5, lng: 127, updated_at: 'x', expired: true })).toBe('expired');
  });

  it('위치 없으면 waiting', () => {
    expect(deriveState({ lat: null, lng: null, updated_at: null, expired: false })).toBe('waiting');
  });

  it('좌표 있으면 live', () => {
    expect(deriveState({ lat: 37.5, lng: 127, updated_at: 'x', expired: false })).toBe('live');
  });
});

describe('isSameRoute', () => {
  const route: ShareRouteContext = {
    destination: { name: '집', lat: 37.56, lng: 126.97 },
    path: [{ lat: 37.5, lng: 127.03 }, { lat: 37.56, lng: 126.97 }],
    markers: [], totalDistanceM: 1200, totalTimeS: 900, type: RouteMapRouteType.SAFE
  };

  it('내용이 같으면 새 객체여도 같은 경로로 본다 — 지도를 다시 맞추지 않는다', () => {
    expect(isSameRoute(route, structuredClone(route))).toBe(true);
  });

  it('앱이 경로를 다시 찾아 경로선이 바뀌면 다른 경로로 본다', () => {
    const rerouted: ShareRouteContext = { ...route, path: [{ lat: 37.52, lng: 127.0 }, { lat: 37.56, lng: 126.97 }] };

    expect(isSameRoute(route, rerouted)).toBe(false);
  });

  it('아직 그린 경로가 없으면 받은 경로를 새 경로로 본다', () => {
    expect(isSameRoute(null, route)).toBe(false);
  });
});

describe('formatUpdatedAt', () => {
  const now: number = Date.parse('2026-06-19T09:00:00Z');

  it('위치 없으면 안내 문구', () => {
    expect(formatUpdatedAt(null, now)).toBe('아직 위치 없음');
  });

  it('10초 이내는 방금 전', () => {
    expect(formatUpdatedAt('2026-06-19T08:59:55Z', now)).toBe('방금 전');
  });

  it('10~60초는 초 단위 경과', () => {
    expect(formatUpdatedAt('2026-06-19T08:59:30Z', now)).toBe('30초 전');
  });

  it('분 단위 경과', () => {
    expect(formatUpdatedAt('2026-06-19T08:57:00Z', now)).toBe('3분 전');
  });

  it('시간 단위 경과', () => {
    expect(formatUpdatedAt('2026-06-19T07:00:00Z', now)).toBe('2시간 전');
  });

  it('미래 시각(기기 시계 차이)은 0으로 클램프 → 방금 전', () => {
    expect(formatUpdatedAt('2026-06-19T09:00:05Z', now)).toBe('방금 전');
  });

  it('파싱 불가 시각은 안전 폴백', () => {
    expect(formatUpdatedAt('not-a-date', now)).toBe('갱신 시각 미상');
  });
});

describe('isLocationStale', () => {
  const now: number = Date.parse('2026-06-19T09:00:00Z');

  it('좌표는 왔으나 갱신 시각이 없으면(=신선도 검증 불가) 보수적으로 stale', () => {
    // deriveState는 좌표만 있으면 updatedAt 없이도 live로 본다 → waiting이 아니다.
    // 타임스탬프가 없으면 위치가 최신인지 확인할 길이 없으므로, 멈췄을 수도 있는 위치를
    // 보호자에게 '실시간'으로 거짓 표기하지 않도록 stale로 내린다(파싱 불가와 동일한 보수 규칙).
    expect(isLocationStale(null, now)).toBe(true);
  });

  it('임계값 이내(최근 갱신)면 stale 아님 → live 유지', () => {
    // 10초 전: 5초 폴링 주기 안에서 정상.
    expect(isLocationStale('2026-06-19T08:59:50Z', now)).toBe(false);
  });

  it('임계값 초과(오래된 갱신)면 stale → live로 거짓표기 금지', () => {
    // 60초 전: 갱신이 끊긴 것으로 보고 실시간 표기를 내린다.
    expect(isLocationStale('2026-06-19T08:59:00Z', now)).toBe(true);
  });

  it('미래 시각(기기 시계 차이)은 stale 아님', () => {
    expect(isLocationStale('2026-06-19T09:00:10Z', now)).toBe(false);
  });

  it('파싱 불가 시각은 신선도 확인 불가 → 보수적으로 stale', () => {
    expect(isLocationStale('not-a-date', now)).toBe(true);
  });

  it('live 응답(좌표 있음)이라도 타임스탬프가 없으면 stale로 내려 거짓 실시간 금지', () => {
    // 거짓-실시간 회귀 가드: deriveState=live + updatedAt=null 조합은 보호자 지도에서
    // active 마커로 떠 '실시간'을 약속하지만, 신선도 근거가 전혀 없다 → stale로 강등돼야 한다.
    const live: string = deriveState({ lat: 37.5, lng: 127, updated_at: null, expired: false });
    expect(live).toBe('live');
    expect(isLocationStale(null, now)).toBe(true);
  });
});

describe('isMissedArrivalStopped', () => {
  it('stale + 서버 missed_arrival_suspect 면 격상(true)', () => {
    expect(isMissedArrivalStopped(GuardianState.STALE, 'missed_arrival_suspect')).toBe(true);
  });
  it('stale 여도 서버 판정이 다른 값이면 격상하지 않는다(false)', () => {
    expect(isMissedArrivalStopped(GuardianState.STALE, 'in_progress')).toBe(false);
    expect(isMissedArrivalStopped(GuardianState.STALE, 'arrival_likely')).toBe(false);
  });
  it('missed_arrival_suspect 여도 stale 이 아니면 격상하지 않는다(false)', () => {
    expect(isMissedArrivalStopped(GuardianState.LIVE, 'missed_arrival_suspect')).toBe(false);
    expect(isMissedArrivalStopped(GuardianState.WAITING, 'missed_arrival_suspect')).toBe(false);
  });
});

describe('isArrivalLikelyStopped', () => {
  it('stale + 서버 arrival_likely 면 도착 추정 안내로 낮춘다(true)', () => {
    expect(isArrivalLikelyStopped(GuardianState.STALE, 'arrival_likely')).toBe(true);
  });
  it('stale 여도 서버 판정이 arrival_likely 가 아니면 낮추지 않는다(false)', () => {
    expect(isArrivalLikelyStopped(GuardianState.STALE, 'in_progress')).toBe(false);
    expect(isArrivalLikelyStopped(GuardianState.STALE, 'missed_arrival_suspect')).toBe(false);
  });
  it('arrival_likely 여도 stale 이 아니면(아직 갱신 중) 안내하지 않는다(false)', () => {
    expect(isArrivalLikelyStopped(GuardianState.LIVE, 'arrival_likely')).toBe(false);
  });
});

describe('staleBannerOf', () => {
  it('서버 판정에 따라 배너 하나를 고른다', () => {
    expect(staleBannerOf(GuardianState.STALE, 'arrival_likely')).toBe(StaleBannerKind.ARRIVAL_LIKELY);
    expect(staleBannerOf(GuardianState.STALE, 'missed_arrival_suspect')).toBe(StaleBannerKind.MISSED_ARRIVAL);
    expect(staleBannerOf(GuardianState.STALE, 'in_progress')).toBe(StaleBannerKind.STALE);
  });
});

describe('headerSubtitle', () => {
  it('live일 때만 "5초마다 갱신"을 약속한다', () => {
    expect(headerSubtitle(GuardianState.LIVE)).toContain('5초마다 갱신');
  });

  it('stale(갱신 끊김)에는 "5초마다 갱신" 거짓 약속을 하지 않는다', () => {
    const sub: string = headerSubtitle(GuardianState.STALE);
    expect(sub).not.toContain('5초마다 갱신');
    expect(sub).toContain('마지막');
  });

  it('expired(종료)에는 갱신 약속 대신 종료를 알린다', () => {
    const sub: string = headerSubtitle(GuardianState.EXPIRED);
    expect(sub).not.toContain('5초마다 갱신');
    expect(sub).toContain('종료');
  });

  it('error(끊김)에는 "5초마다 갱신" 단정 대신 재시도 안내를 한다', () => {
    const sub: string = headerSubtitle(GuardianState.ERROR);
    expect(sub).not.toContain('5초마다 갱신');
  });

  it('waiting/loading에도 아직 받지 못한 갱신을 단정하지 않는다', () => {
    expect(headerSubtitle(GuardianState.WAITING)).not.toContain('5초마다 갱신');
    expect(headerSubtitle(GuardianState.LOADING)).not.toContain('5초마다 갱신');
  });
});

describe('formatRemaining', () => {
  it('시간·거리 둘 다 있으면 "N분 · X km 남음"', () => {
    expect(formatRemaining(600, 1234)).toBe('10분 · 1.2km 남음');
  });

  it('1km 미만은 m 단위', () => {
    expect(formatRemaining(120, 800)).toBe('2분 · 800m 남음');
  });

  it('시간만 있으면 분만 표시', () => {
    expect(formatRemaining(300, null)).toBe('5분 남음');
  });

  it('거리만 있으면 거리만 표시', () => {
    expect(formatRemaining(null, 500)).toBe('500m 남음');
  });

  it('둘 다 없으면 null(미표시)', () => {
    expect(formatRemaining(null, null)).toBeNull();
  });

  it('60초 미만도 최소 1분으로 올림(0분 오표기 방지)', () => {
    expect(formatRemaining(20, null)).toBe('1분 남음');
  });
});

describe('resolveGuardianMapConfig', () => {
  const route: ShareRouteContext = {
    destination: { name: '집', lat: 37.53, lng: 127.03 },
    path: [
      { lat: 37.5, lng: 127.0 },
      { lat: 37.53, lng: 127.03 },
    ],
    markers: [{ type: RouteMapPoiType.CCTV, x: 50, y: 50, lat: 37.51, lng: 127.01 }],
    totalDistanceM: 1234,
    totalTimeS: 900,
    type: RouteMapRouteType.SAFE,
  };

  it('경로가 있으면 경로선·목적지·시설 마커를 그리고 공유 위치를 현재 위치(🦉)로 표시', () => {
    const loc: LatLng = { lat: 37.52, lng: 127.02 };
    const cfg: GuardianMapConfig = resolveGuardianMapConfig(route, loc);
    expect(cfg.showRoute).toBe(true);
    expect(cfg.path).toHaveLength(2);
    expect(cfg.origin).toEqual({ lat: 37.5, lng: 127.0 });
    expect(cfg.destination).toEqual({ lat: 37.53, lng: 127.03 });
    expect(cfg.pois).toHaveLength(1);
    expect(cfg.livePosition).toEqual(loc); // 공유 위치 = 현재 위치 마커
  });

  it('경로 등록 전이면 공유 위치만 목적지 마커로 표시(기존 폴백)', () => {
    const loc: LatLng = { lat: 37.52, lng: 127.02 };
    const cfg: GuardianMapConfig = resolveGuardianMapConfig(null, loc);
    expect(cfg.showRoute).toBe(false);
    expect(cfg.destination).toEqual(loc);
    expect(cfg.pois).toHaveLength(0);
    expect(cfg.path).toBeUndefined();
    expect(cfg.livePosition).toBeNull();
  });

  it('경로 path가 비면 origin은 null(경로선 없이 목적지만)', () => {
    const cfg: GuardianMapConfig = resolveGuardianMapConfig({ ...route, path: [] }, null);
    expect(cfg.origin).toBeNull();
    expect(cfg.destination).toEqual({ lat: 37.53, lng: 127.03 });
  });

  // 회귀 가드(지도 재중심): 공유 위치가 폴링 틱마다 갱신돼도 RouteMap fit-bounds를 트리거하는
  // 입력(목적지·경로선·시설·출발지)이 그대로여야, 보호자가 드래그/리센터로 옮긴 지도가 스냅백하지 않는다.
  describe('resolveGuardianFraming — fit-bounds 입력은 route로만 결정(위치 무관)', () => {
    it('경로가 있으면 목적지·경로·시설·출발을 route에서 뽑고 위치는 포함하지 않는다', () => {
      const f: GuardianFraming = resolveGuardianFraming(route);
      expect(f.showRoute).toBe(true);
      expect(f.destination).toEqual({ lat: 37.53, lng: 127.03 });
      expect(f.origin).toEqual({ lat: 37.5, lng: 127.0 });
      expect(f.path).toHaveLength(2);
      expect(f.pois).toHaveLength(1);
    });

    it('공유 위치가 달라져도 fit-bounds 입력(목적지·경로·시설·출발)은 동일 → 폴링 틱에 지도가 스냅백하지 않는다', () => {
      const cfgA: GuardianMapConfig = resolveGuardianMapConfig(route, { lat: 37.52, lng: 127.02 });
      const cfgB: GuardianMapConfig = resolveGuardianMapConfig(route, { lat: 37.58, lng: 127.09 });
      // 위치(livePosition)만 달라지고, fit-bounds를 트리거하는 목적지/경로/시설/출발은 그대로다.
      expect(cfgB.destination).toEqual(cfgA.destination);
      expect(cfgB.origin).toEqual(cfgA.origin);
      expect(cfgB.path).toEqual(cfgA.path);
      expect(cfgB.pois).toEqual(cfgA.pois);
      expect(cfgB.livePosition).not.toEqual(cfgA.livePosition);
    });

    it('경로가 없으면 fit 대상 없음(showRoute=false, 목적지·경로·시설 비움)', () => {
      const f: GuardianFraming = resolveGuardianFraming(null);
      expect(f.showRoute).toBe(false);
      expect(f.destination).toBeNull();
      expect(f.path).toBeUndefined();
      expect(f.pois).toHaveLength(0);
    });

    it('route.type가 있으면 그 유형으로 경로선 색을 맞추고, 없으면 safe로 폴백(하위호환)', () => {
      expect(resolveGuardianFraming({ ...route, type: RouteMapRouteType.FAST }).routeType).toBe('fast');
      expect(resolveGuardianFraming({ ...route, type: RouteMapRouteType.MAIN }).routeType).toBe('main');
      // type 미전송(구 백엔드/미등록): 기존 동작대로 safe.
      expect(resolveGuardianFraming(route).routeType).toBe('safe');
      expect(resolveGuardianFraming(null).routeType).toBe('safe');
    });
  });
});

describe('GuardianShare SSR', () => {
  it('로그인 없이 초기 렌더는 로딩 상태(깨진 지도 대신 안내)', () => {
    const html: string = renderToString(
      <MemoryRouter initialEntries={['/share/abc123']}>
        <Routes>
          <Route path="/share/:token" element={<GuardianShare />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(html).toContain('guardian-share');
    expect(html).toContain('guardian-loading');
    expect(html).toContain('실시간 위치 공유');
  });
});
