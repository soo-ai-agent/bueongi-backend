import type { LatLng } from '../types/geo';
import { OWL_MARKER_DATA_URI } from './owlMarkerImage';
import { RouteMapPoiType, RouteMapRouteType } from '../enums/route';

/** setBounds 기본 여백(px) — Kakao 기본값과 동일한 감각의 가장자리 여백. */
export const BOUNDS_PADDING_PX: number = 32;

/** 지도 초기 중심 기본값 — 출발/목적지 좌표가 아직 없을 때 쓰는 서울 도심(시청 인근) 좌표. */
export const DEFAULT_MAP_CENTER: LatLng = { lat: 37.5665, lng: 126.978 };

export const ROUTE_COLORS: Record<RouteMapRouteType, string> = {
  [RouteMapRouteType.SAFE]: '#34d399',
  [RouteMapRouteType.FAST]: '#60a5fa',
  [RouteMapRouteType.MAIN]: '#fbbf24',
};

// MapMock의 POI 색 체계와 동일하게 맞춘 CustomOverlay 마커 HTML.
export const POI_BORDER: Record<RouteMapPoiType, string> = {
  [RouteMapPoiType.CCTV]: '#34d399',
  [RouteMapPoiType.BELL]: '#f87171',
  [RouteMapPoiType.STORE]: '#60a5fa',
  [RouteMapPoiType.POLICE]: '#3b82f6',
  [RouteMapPoiType.SAFEHOUSE]: '#a78bfa',
  [RouteMapPoiType.LAMP]: '#fbbf24',
  [RouteMapPoiType.SECURITY_LAMP]: '#f59e0b',
  [RouteMapPoiType.PEDESTRIAN_SIGNAL]: '#22d3ee',
  [RouteMapPoiType.START]: '#475569',
  [RouteMapPoiType.END]: '#3b82f6',
};

// 시설 유형별 구분 글리프(lucide 계열 stroke path). MapMock의 아이콘과 의미를 맞춰
// CCTV(카메라)·비상벨(종)·안심집(집)·편의점(상점)·지구대(방패)·가로등(전구)을 실지도에서도 한눈에 구분한다.
// start/end는 글리프 없이 점으로 둔다.
const POI_GLYPH: Partial<Record<RouteMapPoiType, string>> = {
  [RouteMapPoiType.CCTV]: '<path d="m22 8-6 4 6 4V8Z"/><rect width="14" height="12" x="2" y="6" rx="2"/>',
  [RouteMapPoiType.BELL]: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  [RouteMapPoiType.SAFEHOUSE]: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  [RouteMapPoiType.STORE]:
    '<path d="m2 7 1.5-3h17L22 7"/><path d="M4 7v13a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V7"/><path d="M2 7h20"/>',
  [RouteMapPoiType.POLICE]:
    '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  [RouteMapPoiType.LAMP]: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
  [RouteMapPoiType.SECURITY_LAMP]: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
  [RouteMapPoiType.PEDESTRIAN_SIGNAL]:
    '<rect x="7" y="2" width="10" height="16" rx="3"/><circle cx="12" cy="7" r="1.6"/><circle cx="12" cy="13" r="1.6"/><path d="M10 22h4"/>',
};

function isFiniteCoord(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

// 좌표가 아직 안 붙은 POI 를 걸러내려는 판정이라 없을 수 있는 채로 받는다.
export function hasLatLng<T extends { lat?: number | null; lng?: number | null }>(
  point: T,
): point is T & { lat: number; lng: number } {
  return isFiniteCoord(point.lat) && isFiniteCoord(point.lng);
}

/**
 * 실지도 CustomOverlay 마커 HTML. 시설 유형은 테두리 색 + 내부 글리프로 구분하고,
 * start/end는 글리프 없는 점으로 둔다. (테스트에서 유형별 구분을 검증하므로 export.)
 */
export function poiMarkerHtml(type: RouteMapPoiType): string {
  const color: string = POI_BORDER[type];
  const glyph: string | undefined = POI_GLYPH[type];
  if (isRouteEndpointType(type)) {
    return labelPinHtml(type);
  }
  if (!glyph) {
    return `<div data-poi="${type}" style="width:18px;height:18px;border-radius:9999px;background:#e2e8f0;border:3px solid ${color};box-shadow:0 1px 4px rgba(0,0,0,.4);transform:translate(-50%,-50%)"></div>`;
  }
  // 시설: slate 배지 + 유형색 테두리 + 유형색 글리프(MapMock과 동일 색 체계).
  const svg: string =
    `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="${color}"` +
    ` stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${glyph}</svg>`;
  return (
    `<div data-poi="${type}" title="${POI_TITLE[type] ?? ''}" style="display:flex;align-items:center;justify-content:center;` +
    `width:26px;height:26px;border-radius:9999px;background:#475569;border:2px solid ${color};` +
    `box-shadow:0 1px 4px rgba(0,0,0,.4);transform:translate(-50%,-50%)">${svg}</div>`
  );
}

/**
 * 출발·도착 마커 HTML — 글자 배지 + 꼬리선 + 지점 점(모바일 앱과 같은 모양).
 * 점 중심이 좌표에 오도록 아래 기준으로 앵커한다.
 */
export function labelPinHtml(type: RouteMapPoiType.START | RouteMapPoiType.END): string {
  const text: string = type === RouteMapPoiType.START ? '출발' : '도착';
  const background: string = type === RouteMapPoiType.START ? '#10b981' : '#3b82f6';
  return (
    `<div data-poi="${type}" style="transform:translate(-50%,calc(-100% + 6px));display:flex;` +
    `flex-direction:column;align-items:center;filter:drop-shadow(0 2px 4px rgba(0,0,0,.45))">` +
    `<div style="background:${background};color:#fff;font-size:12px;font-weight:800;letter-spacing:.04em;` +
    `padding:4px 11px;border-radius:9999px;white-space:nowrap">${text}</div>` +
    `<div style="width:2px;height:7px;background:${background}"></div>` +
    `<div style="width:8px;height:8px;border-radius:9999px;background:#fff;border:2.5px solid ${background}"></div>` +
    `</div>`
  );
}

/**
 * 실시간 위치 마커 HTML — 모바일 앱과 같은 부엉이 애니메이션(Noto Animated Emoji)에
 * 부유 + 그림자 호흡을 얹는다. 이 마커는 사용자 앱과 보호자 공유 화면이 함께 쓴다.
 * 지도가 회전해도 부엉이는 똑바로 보이도록 회전(CSS 변수 --map-heading)을 상쇄한다.
 */
export function livePositionMarkerHtml(): string {
  return (
    `<div class="owl-marker" style="transform:translate(-50%,-72%) rotate(var(--map-heading,0deg))">` +
    `<div class="owl-marker-shadow"></div>` +
    `<img class="owl-marker-body" src="${OWL_MARKER_DATA_URI}" alt="현재 위치" />` +
    `</div>`
  );
}

// 마커 hover 라벨. 안심집(B-2)은 "지정 상태"일 뿐 영업시간 보장이 아님을 명시한다.
const POI_TITLE: Partial<Record<RouteMapPoiType, string>> = {
  [RouteMapPoiType.CCTV]: 'CCTV',
  [RouteMapPoiType.BELL]: '비상벨',
  [RouteMapPoiType.STORE]: '편의점',
  [RouteMapPoiType.POLICE]: '지구대·파출소',
  [RouteMapPoiType.SAFEHOUSE]: '여성안심지킴이집(지정 상태·영업시간 정보 없음)',
  [RouteMapPoiType.LAMP]: '가로등',
  [RouteMapPoiType.SECURITY_LAMP]: '보안등',
  [RouteMapPoiType.PEDESTRIAN_SIGNAL]: '보행신호등(조명 아님)',
};

/** 마커 클릭 정보 카드용 시설 유형 라벨(간결). start/end는 클릭 정보 대상이 아니다. */
export const POI_LABEL: Partial<Record<RouteMapPoiType, string>> = {
  [RouteMapPoiType.CCTV]: 'CCTV',
  [RouteMapPoiType.BELL]: '안전 비상벨',
  [RouteMapPoiType.STORE]: '편의점',
  [RouteMapPoiType.POLICE]: '지구대·파출소',
  [RouteMapPoiType.SAFEHOUSE]: '여성안심지킴이집',
  [RouteMapPoiType.LAMP]: '가로등',
  [RouteMapPoiType.SECURITY_LAMP]: '보안등',
  [RouteMapPoiType.PEDESTRIAN_SIGNAL]: '보행신호등',
};

/** 시설 유형별 한 줄 안내(정보 카드). 무엇인지·어떻게 도움이 되는지 간결히. safehouse는 아래 별도 주의 문구 사용. */
export const POI_HINT: Partial<Record<RouteMapPoiType, string>> = {
  [RouteMapPoiType.CCTV]: '방범용 CCTV로 사각지대를 줄여 줘요.',
  [RouteMapPoiType.BELL]: '누르면 인근 관제센터·경찰로 바로 연결돼요.',
  [RouteMapPoiType.STORE]: '야간에도 도움을 청할 수 있는 거점이에요.',
  [RouteMapPoiType.POLICE]: '긴급할 때 가장 가까운 도움처예요.',
  [RouteMapPoiType.LAMP]: '어두운 길을 밝혀 줘 야간 시야를 넓혀 줘요.',
  [RouteMapPoiType.SECURITY_LAMP]: '골목·이면도로를 비추는 방범 조명이에요.',
  [RouteMapPoiType.PEDESTRIAN_SIGNAL]: '신호가 있는 횡단보도예요. 무단횡단 없이 건널 수 있어요.',
};

/** 시설 마커(클릭 시 정보 제공 대상)인지 — 출발/도착은 제외. */
export function isSafetySpotType(type: RouteMapPoiType): boolean {
  return !isRouteEndpointType(type);
}

function isRouteEndpointType(type: RouteMapPoiType): type is RouteMapPoiType.START | RouteMapPoiType.END {
  return type === RouteMapPoiType.START || type === RouteMapPoiType.END;
}
