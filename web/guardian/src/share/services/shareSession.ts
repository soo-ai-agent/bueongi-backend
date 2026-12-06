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

/**
 * 위치 공유 조회 클라이언트(보호자 웹·관리자 미리보기).
 * - GET /share/{token}/location -> 현재 위치(5초 폴링)
 * - GET /share/{token}/route    -> 앱이 등록한 경로(등록 전이면 route:null → 폴링 재시도)
 * 생성·위치 전송·종료는 앱(모바일)만 한다 — 이 웹에는 조회만 있다.
 */

const ROUTE_MAP_POI_TYPES: readonly RouteMapPoiType[] = [
  RouteMapPoiType.CCTV,
  RouteMapPoiType.BELL,
  RouteMapPoiType.STORE,
  RouteMapPoiType.POLICE,
  RouteMapPoiType.SAFEHOUSE,
  RouteMapPoiType.LAMP,
  RouteMapPoiType.PEDESTRIAN_SIGNAL,
  RouteMapPoiType.START,
  RouteMapPoiType.END,
];

export interface ShareClientOptions extends ShareRequestOptions {
  // 주입점 — 생략하면 env 의 공유 API 주소를 쓴다.
  baseUrl?: string;
}

/**
 * 공유 API는 200 계약이 아니라 404를 값으로 돌려주므로(만료) 요청마다 validateStatus:()=>true로
 * 상태를 직접 분기한다. 2xx 판정 헬퍼(fetch의 response.ok 대체).
 */
function isOkStatus(status: number): boolean {
  return status >= 200 && status < 300;
}

function isRouteMapPoiType(type: string): type is RouteMapPoiType {
  return ROUTE_MAP_POI_TYPES.some((known) => known === type);
}

/** 와이어 마커 → 지도 마커. 이 빌드가 모르는 새 시설 종류는 그리지 않는다(null → 스킵). */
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

/** 와이어 경로(route) → 화면 모델. 경로 유형은 아는 값(safe/fast/main)만 통과시킨다(아니면 safe 폴백용 null). */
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

// 인자 없이 부르면 env 설정만 보고 판정한다.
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

/** GET /share/{token}/location — 보호자 웹 5초 폴링. 만료/미수신을 정직하게 표면화. */
export async function getShareLocation(
  token: string,
  options: ShareClientOptions = {},
): Promise<ShareLocationResponse> {
  const shareToken: string = resolveToken(token);
  const base: string = resolveBase(options);
  const response: AxiosResponse<ShareLocationResponse> = await requestShareLocation(base, shareToken, options);
  // 설계상 만료도 200+expired:true가 기본이나, 404는 만료로 간주.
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

/** GET /share/{token}/route — 보호자가 앱이 등록한 경로를 조회. 404(만료/없는 토큰)는 expired:true 로 표면화. */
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
