import type { RouteMapPoi } from '../../common/types/route';

import type { LatLng } from '../../common/types/geo';
import type { ShareLocationResponse, ShareRouteContext } from '../types/shareSession';
import { RouteMapRouteType } from '../../common/enums/route';
import { GuardianState, StaleBannerKind } from '../enums/guardian';

export const GUARDIAN_POLL_INTERVAL_MS: number = 5000;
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

export function isMissedArrivalStopped(displayState: GuardianState, status: string): boolean {
  return displayState === GuardianState.STALE && status === 'missed_arrival_suspect';
}

export function isArrivalLikelyStopped(displayState: GuardianState, status: string): boolean {
  return displayState === GuardianState.STALE && status === 'arrival_likely';
}

export function staleBannerOf(displayState: GuardianState, status: string): StaleBannerKind {
  if (isArrivalLikelyStopped(displayState, status)) {
    return StaleBannerKind.ARRIVAL_LIKELY;
  }
  if (isMissedArrivalStopped(displayState, status)) {
    return StaleBannerKind.MISSED_ARRIVAL;
  }
  return StaleBannerKind.STALE;
}

export const RECENTER_BUTTON_SHOWN: Record<GuardianState, boolean> = {
  [GuardianState.LOADING]: false,
  [GuardianState.LIVE]: true,
  [GuardianState.STALE]: true,
  [GuardianState.WAITING]: false,
  [GuardianState.EXPIRED]: false,
  [GuardianState.ERROR]: false,
};

export const TRIP_FOOTER_SHOWN: Record<GuardianState, boolean> = {
  [GuardianState.LOADING]: false,
  [GuardianState.LIVE]: true,
  [GuardianState.STALE]: true,
  [GuardianState.WAITING]: true,
  [GuardianState.EXPIRED]: false,
  [GuardianState.ERROR]: false,
};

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

export interface GuardianFraming {
  showRoute: boolean;
  origin: LatLng | null;
  destination: LatLng | null;
  path?: LatLng[];
  pois: RouteMapPoi[];
  routeType: RouteMapRouteType;
}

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

export interface GuardianMapConfig extends GuardianFraming {
  livePosition: LatLng | null;
}

export function resolveGuardianMapConfig(
  route: ShareRouteContext | null,
  location: LatLng | null,
): GuardianMapConfig {
  const framing: GuardianFraming = resolveGuardianFraming(route);
  return route
    ? { ...framing, livePosition: location }
    : { ...framing, destination: location, livePosition: null };
}
