import type { LatLng } from '../types/geo';
import { OWL_MARKER_DATA_URI } from './owlMarkerImage';
import { RouteMapPoiType, RouteMapRouteType } from '../enums/route';

export const BOUNDS_PADDING_PX: number = 32;

export const DEFAULT_MAP_CENTER: LatLng = { lat: 37.5665, lng: 126.978 };

export const ROUTE_COLORS: Record<RouteMapRouteType, string> = {
  [RouteMapRouteType.SAFE]: '#34d399',
  [RouteMapRouteType.FAST]: '#60a5fa',
  [RouteMapRouteType.MAIN]: '#fbbf24',
};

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

export function hasLatLng<T extends { lat?: number | null; lng?: number | null }>(
  point: T,
): point is T & { lat: number; lng: number } {
  return isFiniteCoord(point.lat) && isFiniteCoord(point.lng);
}

export function poiMarkerHtml(type: RouteMapPoiType): string {
  const color: string = POI_BORDER[type];
  const glyph: string | undefined = POI_GLYPH[type];
  if (isRouteEndpointType(type)) {
    return labelPinHtml(type);
  }
  if (!glyph) {
    return `<div data-poi="${type}" style="width:18px;height:18px;border-radius:9999px;background:#e2e8f0;border:3px solid ${color};box-shadow:0 1px 4px rgba(0,0,0,.4);transform:translate(-50%,-50%)"></div>`;
  }
  const svg: string =
    `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="${color}"` +
    ` stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${glyph}</svg>`;
  return (
    `<div data-poi="${type}" title="${POI_TITLE[type] ?? ''}" style="display:flex;align-items:center;justify-content:center;` +
    `width:26px;height:26px;border-radius:9999px;background:#475569;border:2px solid ${color};` +
    `box-shadow:0 1px 4px rgba(0,0,0,.4);transform:translate(-50%,-50%)">${svg}</div>`
  );
}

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

export function livePositionMarkerHtml(): string {
  return (
    `<div class="owl-marker" style="transform:translate(-50%,-72%) rotate(var(--map-heading,0deg))">` +
    `<div class="owl-marker-shadow"></div>` +
    `<img class="owl-marker-body" src="${OWL_MARKER_DATA_URI}" alt="현재 위치" />` +
    `</div>`
  );
}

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

export const POI_HINT: Partial<Record<RouteMapPoiType, string>> = {
  [RouteMapPoiType.CCTV]: '방범용 CCTV로 사각지대를 줄여 줘요.',
  [RouteMapPoiType.BELL]: '누르면 인근 관제센터·경찰로 바로 연결돼요.',
  [RouteMapPoiType.STORE]: '야간에도 도움을 청할 수 있는 거점이에요.',
  [RouteMapPoiType.POLICE]: '긴급할 때 가장 가까운 도움처예요.',
  [RouteMapPoiType.LAMP]: '어두운 길을 밝혀 줘 야간 시야를 넓혀 줘요.',
  [RouteMapPoiType.SECURITY_LAMP]: '골목·이면도로를 비추는 방범 조명이에요.',
  [RouteMapPoiType.PEDESTRIAN_SIGNAL]: '신호가 있는 횡단보도예요. 무단횡단 없이 건널 수 있어요.',
};

export function isSafetySpotType(type: RouteMapPoiType): boolean {
  return !isRouteEndpointType(type);
}

function isRouteEndpointType(type: RouteMapPoiType): type is RouteMapPoiType.START | RouteMapPoiType.END {
  return type === RouteMapPoiType.START || type === RouteMapPoiType.END;
}
