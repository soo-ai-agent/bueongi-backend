import type { LatLng } from '../../common/types/geo';
import type { RouteMapPoi } from '../../common/types/route';
import { getShareApiBaseUrl } from '../../common/utils/env';
import type {
  ShareLocationResponse, ShareRouteContext, ShareRouteContextResponse, ShareRouteMarkerResponse,
  ShareRouteResult
} from '../types/shareSession';
import { requestShareLocation, requestShareRoute, type ShareRequestOptions } from '../api/shareSession';
import type { AxiosResponse } from 'axios';
import type { ShareRouteResponse } from '../types/shareSession';
import { RouteMapPoiType } from '../../common/enums/route';

const ROUTE_MAP_POI_TYPES: readonly RouteMapPoiType[] = Object.values(RouteMapPoiType);

export interface ShareClientOptions extends ShareRequestOptions {
  baseUrl?: string;
}

function isOkStatus(status: number): boolean {
  return status >= 200 && status < 300;
}

function isRouteMapPoiType(type: string): type is RouteMapPoiType {
  return ROUTE_MAP_POI_TYPES.some((known) => known === type);
}

function toRouteMapPoi(marker: ShareRouteMarkerResponse): RouteMapPoi | null {
  const type: string = marker.type;
  if (!isRouteMapPoiType(type)) {
    return null;
  }
  const poi: RouteMapPoi = {
    type,
    x: marker.x,
    y: marker.y,
    lat: marker.lat,
    lng: marker.lng,
  };
  if (marker.name !== null) {
    poi.name = marker.name;
  }
  if (marker.purpose !== null) {
    poi.purpose = marker.purpose;
  }
  if (marker.camera_count !== null) {
    poi.cameraCount = marker.camera_count;
  }
  if (marker.address !== null) {
    poi.address = marker.address;
  }
  if (marker.phone !== null) {
    poi.phone = marker.phone;
  }
  return poi;
}

export function toShareRouteContext(route: ShareRouteContextResponse | null): ShareRouteContext | null {
  if (route === null) {
    return null;
  }
  const path: LatLng[] = route.path.map((point) => ({ lat: point.lat, lng: point.lng }));
  const markers: RouteMapPoi[] = route.markers
    .map(toRouteMapPoi)
    .filter((poi): poi is RouteMapPoi => poi !== null);
  return {
    destination: { name: route.destination.name, lat: route.destination.lat, lng: route.destination.lng },
    path,
    markers,
    totalDistanceM: route.total_distance_m,
    totalTimeS: route.total_time_s,
    type: route.type,
  };
}

export function isShareApiConfigured(baseUrl?: string): boolean {
  return Boolean(baseUrl ?? getShareApiBaseUrl());
}

function resolveBase(options: ShareClientOptions): string {
  const base: string | undefined = options.baseUrl ?? getShareApiBaseUrl();
  if (!base) {
    throw new Error('위치 공유 서버 base URL이 없습니다(VITE_SHARE_API_BASE_URL)');
  }
  return base.replace(/\/+$/, '');
}

function resolveToken(token: string): string {
  const trimmed: string = token.trim();
  if (!trimmed) {
    throw new Error('위치 공유 토큰이 없습니다');
  }
  return trimmed;
}

export async function getShareLocation(
  token: string,
  options: ShareClientOptions = {},
): Promise<ShareLocationResponse> {
  const shareToken: string = resolveToken(token);
  const base: string = resolveBase(options);
  const response: AxiosResponse<ShareLocationResponse> = await requestShareLocation(base, shareToken, options);
  if (response.status === 404) {
    return {
      lat: null, lng: null, updated_at: null, expired: true, remaining_meters: null,
      remaining_seconds: null, status: 'in_progress'
    };
  }
  if (!isOkStatus(response.status)) {
    throw new Error(`위치 조회 실패: ${response.status}`);
  }
  return response.data;
}

export async function getShareRoute(
  token: string,
  options: ShareClientOptions = {},
): Promise<ShareRouteResult> {
  const shareToken: string = resolveToken(token);
  const base: string = resolveBase(options);
  const response: AxiosResponse<ShareRouteResponse> = await requestShareRoute(base, shareToken, options);
  if (response.status === 404) {
    return { expired: true, route: null };
  }
  if (!isOkStatus(response.status)) {
    throw new Error(`경로 조회 실패: ${response.status}`);
  }
  return { expired: response.data.expired, route: toShareRouteContext(response.data.route) };
}
