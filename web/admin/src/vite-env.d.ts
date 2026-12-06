/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_KAKAO_JS_KEY?: string;
  readonly VITE_SHARE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface KakaoMapsLatLng {}

interface KakaoMapsLatLngBounds {
  extend(position: KakaoMapsLatLng): void;
}

interface KakaoMap {
  relayout(): void;
  setBounds(
    bounds: KakaoMapsLatLngBounds,
    paddingTop?: number,
    paddingRight?: number,
    paddingBottom?: number,
    paddingLeft?: number,
  ): void;
  addControl(control: KakaoMapControl, position: KakaoControlPosition): void;
  panTo(latlng: KakaoMapsLatLng): void;
  setCenter(latlng: KakaoMapsLatLng): void;
  setLevel(level: number): void;
  getProjection(): KakaoMapProjection;
}

interface KakaoPoint {
  x: number;
  y: number;
}

interface KakaoMapProjection {
  containerPointFromCoords(latlng: KakaoMapsLatLng): KakaoPoint;
}

interface KakaoMapsEvent {
  addListener(target: unknown, type: string, handler: () => void): void;
  removeListener(target: unknown, type: string, handler: () => void): void;
}

interface KakaoMapControl {}
type KakaoControlPosition = string;

interface KakaoMapOverlay {
  setMap(map: KakaoMap | null): void;
}

type KakaoServicesStatus = 'OK' | 'ZERO_RESULT' | 'ERROR';

interface KakaoRegionCodeResult {
  region_type: string;
  code: string;
  address_name?: string;
}

interface KakaoGeocoder {
  coord2RegionCode(
    x: number,
    y: number,
    callback: (result: KakaoRegionCodeResult[], status: KakaoServicesStatus) => void,
  ): void;
}

interface KakaoPlace {
  place_name: string;
  address_name?: string;
  road_address_name?: string;
  x: string;
  y: string;
}

interface KakaoPlaces {
  keywordSearch(
    keyword: string,
    callback: (result: KakaoPlace[], status: KakaoServicesStatus) => void,
    options?: { size?: number },
  ): void;
}

interface KakaoMapsServices {
  Geocoder: new () => KakaoGeocoder;
  Places: new () => KakaoPlaces;
  Status: { OK: KakaoServicesStatus; ZERO_RESULT: KakaoServicesStatus; ERROR: KakaoServicesStatus };
}

interface KakaoMapsApi {
  load(callback: () => void): void;
  services?: KakaoMapsServices;
  Map: new (
    container: HTMLElement,
    options: {
      center: KakaoMapsLatLng;
      level: number;
      draggable?: boolean;
      scrollwheel?: boolean;
    },
  ) => KakaoMap;
  LatLng: new (lat: number, lng: number) => KakaoMapsLatLng;
  LatLngBounds: new () => KakaoMapsLatLngBounds;
  CustomOverlay: new (options: {
    position: KakaoMapsLatLng;
    content: string | HTMLElement;
    yAnchor?: number;
    xAnchor?: number;
    zIndex?: number;
    clickable?: boolean;
  }) => KakaoMapOverlay;
  Polyline: new (options: {
    path: KakaoMapsLatLng[];
    strokeWeight: number;
    strokeColor: string;
    strokeOpacity: number;
    strokeStyle: string;
  }) => KakaoMapOverlay;
  Circle: new (options: {
    center: KakaoMapsLatLng;
    radius: number;
    strokeWeight: number;
    strokeColor: string;
    strokeOpacity: number;
    strokeStyle: string;
    fillColor: string;
    fillOpacity: number;
    zIndex?: number;
  }) => KakaoMapOverlay;
  ZoomControl: new () => KakaoMapControl;
  ControlPosition: Record<string, KakaoControlPosition>;
  event: KakaoMapsEvent;
}

interface KakaoMapsGlobal {
  maps: KakaoMapsApi;
}

interface Window {
  kakao?: KakaoMapsGlobal;
}
