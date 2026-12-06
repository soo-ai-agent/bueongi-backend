/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_KAKAO_JS_KEY?: string;
  /** 위치 공유 서버 base URL(GET /share/{token}/location·route). */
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
  /** bounds 로 뷰 맞춤. padding(px)을 주면 해당 방향 여백을 확보한다(바텀시트에 가리지 않게). */
  setBounds(
    bounds: KakaoMapsLatLngBounds,
    paddingTop?: number, // 안 넘기면 위쪽 패딩 0
    paddingRight?: number, // 안 넘기면 오른쪽 패딩 0
    paddingBottom?: number, // 안 넘기면 아래쪽 패딩 0
    paddingLeft?: number, // 안 넘기면 왼쪽 패딩 0
  ): void;
  addControl(control: KakaoMapControl, position: KakaoControlPosition): void;
  /** 부드럽게 중심 이동(현 위치 따라가기/재중심용). */
  panTo(latlng: KakaoMapsLatLng): void;
  setCenter(latlng: KakaoMapsLatLng): void;
  /** 축척(작을수록 확대). 지역을 골랐을 때 그 지역 크기로 확대하는 데 쓴다. */
  setLevel(level: number): void;
  /** 좌표↔픽셀 투영. 시설 정보 카드를 마커 위치에 앵커링할 때 사용. */
  getProjection(): KakaoMapProjection;
}

/** 지도 컨테이너 기준 픽셀 좌표(좌상단 원점). */
interface KakaoPoint {
  x: number;
  y: number;
}

/** 좌표→컨테이너 픽셀 투영. */
interface KakaoMapProjection {
  containerPointFromCoords(latlng: KakaoMapsLatLng): KakaoPoint;
}

/** 지도 이벤트 바인딩(드래그 시작 시 자동 따라가기 해제 등). */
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

/** coord2RegionCode 결과 행(법정동 B / 행정동 H). code는 10자리 지역코드. */
interface KakaoRegionCodeResult {
  region_type: string;
  code: string;
  // 카카오 응답 — 행정동 이름이 붙지 않는 좌표가 있다.
  address_name?: string;
}

interface KakaoGeocoder {
  coord2RegionCode(
    x: number,
    y: number,
    callback: (result: KakaoRegionCodeResult[], status: KakaoServicesStatus) => void,
  ): void;
}

/** 키워드 장소검색 결과 1건(Kakao Local). x=경도(lng), y=위도(lat) 문자열. */
interface KakaoPlace {
  place_name: string;
  address_name?: string; // 도로명만 등록된 장소에는 지번 주소가 없음
  road_address_name?: string; // 지번만 등록된 장소에는 도로명 주소가 없음
  x: string;
  y: string;
}

interface KakaoPlaces {
  keywordSearch(
    keyword: string,
    callback: (result: KakaoPlace[], status: KakaoServicesStatus) => void,
    // 카카오 SDK 규격 — 생략하면 SDK 기본 결과 개수.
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
  // services 라이브러리는 따로 로드돼서, 로드 전에는 없다.
  services?: KakaoMapsServices;
  Map: new (
    container: HTMLElement,
    options: {
      center: KakaoMapsLatLng;
      level: number;
      draggable?: boolean; // 안 넘기면 드래그가 켜진 SDK 기본값
      scrollwheel?: boolean; // 안 넘기면 휠 확대가 켜진 SDK 기본값
    },
  ) => KakaoMap;
  LatLng: new (lat: number, lng: number) => KakaoMapsLatLng;
  LatLngBounds: new () => KakaoMapsLatLngBounds;
  CustomOverlay: new (options: {
    position: KakaoMapsLatLng;
    content: string | HTMLElement;
    yAnchor?: number; // 안 넘기면 세로 정렬은 SDK 기본값
    xAnchor?: number; // 안 넘기면 가로 정렬은 SDK 기본값
    zIndex?: number; // 안 넘기면 겹침 순서는 SDK 기본값
    clickable?: boolean; // 안 넘기면 클릭이 꺼진 SDK 기본값
  }) => KakaoMapOverlay;
  Polyline: new (options: {
    path: KakaoMapsLatLng[];
    strokeWeight: number;
    strokeColor: string;
    strokeOpacity: number;
    strokeStyle: string;
  }) => KakaoMapOverlay;
  /**
   * 원형 도형. CustomOverlay 와 달리 SDK 가 클릭 이벤트를 지원해
   * 지역 표시처럼 "누를 수 있는 도형"에 쓴다(반지름 단위는 미터).
   */
  Circle: new (options: {
    center: KakaoMapsLatLng;
    radius: number;
    strokeWeight: number;
    strokeColor: string;
    strokeOpacity: number;
    strokeStyle: string;
    fillColor: string;
    fillOpacity: number;
    zIndex?: number; // 안 넘기면 겹침 순서는 SDK 기본값
  }) => KakaoMapOverlay;
  ZoomControl: new () => KakaoMapControl;
  ControlPosition: Record<string, KakaoControlPosition>;
  event: KakaoMapsEvent;
}

interface KakaoMapsGlobal {
  maps: KakaoMapsApi;
}

interface Window {
  // 카카오 스크립트를 읽기 전에는 window 에 없다.
  kakao?: KakaoMapsGlobal;
}
