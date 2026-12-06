/** 보호자 위치 공유 화면의 상태·표기·지도 프레이밍 파생 — 렌더와 분리된 순수 함수 모음(테스트 대상). */
import type { RouteMapPoi } from '../../common/types/route';

import type { LatLng } from '../../common/types/geo';
import type { ShareLocationResponse, ShareRouteContext } from '../types/shareSession';
import { RouteMapRouteType } from '../../common/enums/route';
import { GuardianState, StaleBannerKind } from '../enums/guardian';

export const GUARDIAN_POLL_INTERVAL_MS: number = 5000;
/** '3초 전' 같은 상대 시간 표기를 다시 그리는 주기. */
export const RELATIVE_TIME_TICK_MS: number = 1000;

export function deriveState(
  res: Pick<ShareLocationResponse, 'expired' | 'lat' | 'lng' | 'updated_at'>,
): GuardianState {
  if (res.expired) {
    return GuardianState.EXPIRED;
  }
  if (res.lat === null || res.lng === null) {
    return GuardianState.WAITING;
  }
  return GuardianState.LIVE;
}

/**
 * 경고를 '끊김'에서 '미도착 의심 + 연락 유도'로 격상할지 판정한다 — 표시 상태가 stale(위치 멈춤)이고
 * 서버가 missed_arrival_suspect(예정 초과 + 정지 + 목적지에서 멂)로 판정했을 때만 true.
 * '늦지만 이동 중'(위치가 계속 갱신됨)은 서버 판정이 in_progress 라 격상하지 않는다(워치독 알림 기준과 동일).
 */
export function isMissedArrivalStopped(displayState: GuardianState, status: string): boolean {
  return displayState === GuardianState.STALE && status === 'missed_arrival_suspect';
}

/**
 * 경고 대신 '도착 추정' 안내로 낮출지 판정한다 — 표시 상태가 stale(위치 멈춤)이고
 * 서버가 arrival_likely(예정 초과 + 목적지 근처 정지 = 도착 후 공유 미종료 추정)로 판정했을 때만 true.
 */
export function isArrivalLikelyStopped(displayState: GuardianState, status: string): boolean {
  return displayState === GuardianState.STALE && status === 'arrival_likely';
}

/** 갱신이 끊겼을 때 띄울 배너를 고른다 — 안심 안내(도착 추정)가 경고를 덮는다. */
export function staleBannerOf(displayState: GuardianState, status: string): StaleBannerKind {
  if (isArrivalLikelyStopped(displayState, status)) {
    return StaleBannerKind.ARRIVAL_LIKELY;
  }
  if (isMissedArrivalStopped(displayState, status)) {
    return StaleBannerKind.MISSED_ARRIVAL;
  }
  return StaleBannerKind.STALE;
}

/** 리센터 버튼은 되돌아갈 위치가 있는 상태에서만 보인다. */
export const RECENTER_BUTTON_SHOWN: Record<GuardianState, boolean> = {
  [GuardianState.LOADING]: false,
  [GuardianState.LIVE]: true,
  [GuardianState.STALE]: true,
  [GuardianState.WAITING]: false,
  [GuardianState.EXPIRED]: false,
  [GuardianState.ERROR]: false,
};

/** 하단 요약(목적지·남은 시간)은 공유가 이어지는 상태에서만 보인다. */
export const TRIP_FOOTER_SHOWN: Record<GuardianState, boolean> = {
  [GuardianState.LOADING]: false,
  [GuardianState.LIVE]: true,
  [GuardianState.STALE]: true,
  [GuardianState.WAITING]: true,
  [GuardianState.EXPIRED]: false,
  [GuardianState.ERROR]: false,
};

/**
 * 헤더 부제 문구를 상태에 맞춰 돌려준다.
 * '5초마다 갱신'(실시간 약속)은 실제로 갱신이 흐르는 live에서만 노출한다.
 * stale(끊김)·expired(종료)·error·waiting·loading에서 같은 약속을 그대로 두면
 * 보호자에게 갱신이 멈췄거나 끝난 위치를 '5초마다 갱신'으로 거짓 표기하게 된다.
 */
export function headerSubtitle(state: GuardianState): string {
  switch (state) {
    case GuardianState.LIVE:
      return '보호자에게 공유된 안심귀가 위치입니다 · 5초마다 갱신';
    case GuardianState.STALE:
      return '실시간 갱신이 끊겼습니다 · 마지막으로 받은 위치 표시 중';
    case GuardianState.EXPIRED:
      return '공유가 종료되어 더 이상 갱신되지 않습니다';
    case GuardianState.ERROR:
      return '연결이 일시적으로 끊겼습니다 · 다시 연결을 시도하는 중';
    case GuardianState.WAITING:
      return '공유자의 위치를 기다리는 중입니다';
    case GuardianState.LOADING:
      return '공유된 안심귀가 위치를 불러오는 중입니다';
  }
}

/**
 * 지도 fit-bounds 대상(목적지·경로선·시설·출발지) — **route로만** 결정되며 공유 위치와 무관하다.
 * 이 값들이 위치 폴링 틱(5초)·상대시간 갱신(1초)마다 바뀌지 않으므로, 보호자가 드래그/리센터로 옮긴 지도를
 * 위치 갱신이 되돌리지(refit) 않는다. 컴포넌트는 이를 useMemo([route])로 고정해 참조 안정성을 보장한다.
 */
export interface GuardianFraming {
  showRoute: boolean;
  origin: LatLng | null;
  destination: LatLng | null;
  // 경로를 안 실은 공유(목적지만 공유)가 있다.
  path?: LatLng[];
  pois: RouteMapPoi[];
  /** 경로선 색용 유형 — 사용자 화면과 동일 색. 경로가 없으면 'safe'. */
  routeType: RouteMapRouteType;
}

/** 폴링마다 새로 받은 경로가 지금 그린 경로와 내용까지 같은지 — 서버는 같은 경로도 매번 새 객체로 준다. */
export function isSameRoute(current: ShareRouteContext | null, next: ShareRouteContext): boolean {
  return JSON.stringify(current) === JSON.stringify(next);
}

export function resolveGuardianFraming(route: ShareRouteContext | null): GuardianFraming {
  if (route) {
    return {
      showRoute: true, origin: route.path[0] ?? null,
      destination: { lat: route.destination.lat, lng: route.destination.lng }, path: route.path,
      pois: route.markers, routeType: route.type
    };
  }
  return {
    showRoute: false, origin: null, destination: null, path: undefined, pois: [], routeType: RouteMapRouteType.SAFE
  };
}

/** 보호자 지도(RouteMap)에 넘길 설정. 경로가 오기 전/후로 렌더가 달라지는 지점을 순수 함수로 분리(테스트 용이). */
export interface GuardianMapConfig extends GuardianFraming {
  /** 경로가 있으면 공유 위치를 현재 위치(🦉)로, 없으면 목적지 마커로만 표시하므로 null. */
  livePosition: LatLng | null;
}

/**
 * 앱이 등록한 경로가 있으면 앱 길안내와 동일하게 경로선·목적지·시설 마커를 그리고 공유 위치를
 * 현재 위치(🦉)로 표시한다. 경로 등록 전이면 공유 위치를 목적지 마커로만 보여준다(기존 동작).
 * fit-bounds 대상은 resolveGuardianFraming(route)에서 route로만 결정하고, 위치는 livePosition(또는 폴백 목적지)로만 얹는다.
 */
export function resolveGuardianMapConfig(
  route: ShareRouteContext | null,
  location: LatLng | null,
): GuardianMapConfig {
  const framing: GuardianFraming = resolveGuardianFraming(route);
  // 경로 등록 전(폴백)에는 프레이밍 대상이 없으므로 공유 위치를 목적지 마커로 얹는다(기존 동작).
  return route
    ? { ...framing, livePosition: location }
    : { ...framing, destination: location, livePosition: null };
}
