import type { LatLng } from '../../common/types/geo';
import type { RouteMapPoi } from '../../common/types/route';

/**
 * GET /share/{token}/location 응답 — 서버 LocationView 와 1:1(필드명 그대로).
 * 좌표·시각·잔여는 아직 위치를 못 받았거나 길안내 중이 아니면 null 로 온다(와이어 계약).
 */
export interface ShareLocationResponse {
  lat: number | null;
  lng: number | null;
  updated_at: string | null;
  expired: boolean;
  /** 목적지까지 남은 거리(m). 길안내 중이 아니면 null. */
  remaining_meters: number | null;
  /** 목적지까지 남은 시간(s). 길안내 중이 아니면 null. */
  remaining_seconds: number | null;
  /**
   * 진행 상태 — 서버 ShareProgressStatus(in_progress | arrival_likely | missed_arrival_suspect).
   * arrival_likely 는 예정 초과 + 위치 정지인데 마지막 위치가 목적지 근처 — 도착 후 공유만 안 끝낸 것으로 본다.
   * missed_arrival_suspect 는 예정 초과 + 위치 정지 + 목적지에서 멂 — 미도착 의심.
   * 이 빌드가 모르는 새 값이 올 수 있어 열린 string 이다(화면은 아는 값만 특별 취급).
   */
  status: string;
}

/** GET /share/{token}/route 응답의 마커 — 서버 RouteMarker 와 1:1. 부가 정보는 종류에 따라 null. */
export interface ShareRouteMarkerResponse {
  /** 시설 종류 문자열. 이 빌드가 모르는 새 종류가 올 수 있어 열린 string 이다(화면 모델 변환에서 거른다). */
  type: string;
  lat: number;
  lng: number;
  x: number;
  y: number;
  name: string | null;
  purpose: string | null;
  camera_count: number | null;
  address: string | null;
  phone: string | null;
}

/** GET /share/{token}/route 응답의 route — 서버 RouteContext 와 1:1. */
export interface ShareRouteContextResponse {
  destination: {
    // 목적지 이름은 앱이 안 실었을 수 있다.
    name: string | null;
    lat: number;
    lng: number;
  };
  path: { lat: number; lng: number }[];
  markers: ShareRouteMarkerResponse[];
  total_distance_m: number;
  total_time_s: number;
  type: ShareRouteType;
}

/** GET /share/{token}/route 응답 — 서버 RouteView 와 1:1. route null = 아직 미등록. */
export interface ShareRouteResponse {
  expired: boolean;
  route: ShareRouteContextResponse | null;
}

/** 경로 유형 — 보호자 경로선 색을 사용자 화면과 맞춘다(RouteMap routeType과 동일 값 집합). */
export type ShareRouteType = 'safe' | 'fast' | 'main';

/** 앱 길안내 지도를 보호자에게 재현하기 위한 화면 모델 — 와이어 마커를 RouteMapPoi 로 바꾼 것. */
export interface ShareRouteContext {
  /** 목적지(이름은 없을 수 있음). */
  destination: { name: string | null; lat: number; lng: number };
  /** Tmap 보행자 경로 상세 좌표열(폴리라인용). */
  path: LatLng[];
  /** 경로변 안심 시설 마커(출발/도착 제외). */
  markers: RouteMapPoi[];
  totalDistanceM: number;
  totalTimeS: number;
  /** 경로 유형(안심/빠름/주요). 보호자 경로선 색 = 사용자 화면 색. */
  type: ShareRouteType;
}

/** 경로 조회 결과 화면 모델. route null = 아직 미등록(폴링 재시도 대상). */
export interface ShareRouteResult {
  expired: boolean;
  route: ShareRouteContext | null;
}
