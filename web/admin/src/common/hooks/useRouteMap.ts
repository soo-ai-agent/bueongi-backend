import {
  useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type ForwardedRef, type RefObject
} from 'react';
import { loadKakaoMaps } from '../utils/kakaoMaps';
import { notify } from '../utils/notify';
import { MapResultMessages } from '../enums/map';
import type { LatLng } from '../types/geo';
import type { RouteMapPoi } from '../types/route';
import {
  BOUNDS_PADDING_PX, DEFAULT_MAP_CENTER, ROUTE_COLORS, hasLatLng, isSafetySpotType, livePositionMarkerHtml, poiMarkerHtml
} from '../lib/routeMapMarkers';
import type { RouteMapRouteType } from '../enums/route';
import { RouteMapPoiType } from '../enums/route';

/** 클릭한 마커의 정보(정보 카드 표시용). 정보 필드는 마커와 같은 규격이라 RouteMapPoi 에서 그대로 가져온다. */
export type SelectedPoi = Pick<
  RouteMapPoi,
  'type' | 'name' | 'purpose' | 'cameraCount' | 'address' | 'phone'
> & { lat: number; lng: number };

/** RouteMap이 부모에게 노출하는 명령형 핸들(ref). 내부 지도 인스턴스를 감싸 재사용한다. */
export interface RouteMapHandle {
  /** 지도를 지정 좌표로 부드럽게 이동(panTo). Kakao 미로드/좌표 무효 시 무시. */
  panTo(point: LatLng): void;
}

export interface RouteMapParams {
  origin?: LatLng; // 출발지를 아직 확인 못 한 화면에서는 없음
  destination?: LatLng; // 목적지를 아직 안 고른 화면에서는 없음
  pois: RouteMapPoi[];
  showRoute: boolean;
  routeType: RouteMapRouteType;
  path?: LatLng[]; // 상세 경로가 아직 없으면 없음
  livePosition?: LatLng; // 길안내 중이 아니면 없음
  showControls: boolean;
  poiCardTopInset?: number; // 안 넘기면 지도 상단에서 12px
  onPoiCardHeightChange?: (height: number) => void; // 카드 높이에 맞춰 다른 팝업을 밀 화면만 넘김
  boundsBottomInset: number;
  handleRef: ForwardedRef<RouteMapHandle>;
}

export interface RouteMapState {
  containerRef: RefObject<HTMLDivElement>;
  cardRef: RefObject<HTMLDivElement>;
  ready: boolean;
  selectedPoi: SelectedPoi | null;
  following: boolean;
  headingUp: boolean;
  heading: number;
  poiCardStyle: CSSProperties;
  placeQuery: string;
  recenter: () => void;
  toggleHeading: () => Promise<void>;
  closePoiCard: () => void;
}

interface CompassOrientationEvent extends DeviceOrientationEvent {
  webkitCompassHeading?: number; // iOS 사파리에만 있는 비표준 필드
}

function compassHeadingOf(event: CompassOrientationEvent): number | null {
  if (typeof event.webkitCompassHeading === 'number') {
    return event.webkitCompassHeading; // iOS: 0=북, 시계방향
  }
  if (typeof event.alpha === 'number') {
    return 360 - event.alpha; // 안드로이드/표준 alpha 보정
  }
  return null;
}

// iOS 13+ 에만 있는 권한 요청 함수.
interface OrientationPermissionRequester {
  requestPermission: () => Promise<string>;
}

function canRequestOrientationPermission(value: unknown): value is OrientationPermissionRequester {
  return typeof value === 'function' && 'requestPermission' in value && typeof value.requestPermission === 'function';
}

// 화면을 오갈 때마다 같은 토스트가 반복되지 않게 세션당 1회만 알린다 — 실지도 없이도 MapMock 과 나머지 기능은 계속 동작한다.
let mapLoadFailureNotified: boolean = false;

export function useRouteMap({
  origin,
  destination,
  pois,
  showRoute,
  routeType,
  path,
  livePosition,
  showControls,
  poiCardTopInset,
  onPoiCardHeightChange,
  boundsBottomInset,
  handleRef,
}: RouteMapParams): RouteMapState {
  const containerRef: RefObject<HTMLDivElement> = useRef<HTMLDivElement>(null);
  const mapRef: React.MutableRefObject<KakaoMap | null> = useRef<KakaoMap | null>(null);
  const overlaysRef: React.MutableRefObject<KakaoMapOverlay[]> = useRef<KakaoMapOverlay[]>([]);
  const polylineRef: React.MutableRefObject<KakaoMapOverlay | null> = useRef<KakaoMapOverlay | null>(null);
  const liveMarkerRef: React.MutableRefObject<KakaoMapOverlay | null> = useRef<KakaoMapOverlay | null>(null);
  const lastBoundsRef: React.MutableRefObject<KakaoMapsLatLngBounds | null> = useRef<KakaoMapsLatLngBounds | null>(null);
  const initialCenterRef: React.MutableRefObject<LatLng> = useRef<LatLng>(destination ?? origin ?? DEFAULT_MAP_CENTER);
  const [ready, setReady] = useState<boolean>(false);
  // 사용자가 누른 시설 마커의 정보(클릭 정보 카드). 마커가 갱신되면 닫는다.
  const [selectedPoi, setSelectedPoi] = useState<SelectedPoi | null>(null);
  // 지도가 현재 위치를 따라가는지(자동 중심 이동). 사용자가 지도를 직접 드래그하면 꺼지고, '현 위치' 버튼으로 다시 켠다.
  const [following, setFollowing] = useState<boolean>(true);
  // heading-up: 기기 나침반 방향대로 지도를 회전(true). 기본은 북쪽 위(false).
  const [headingUp, setHeadingUp] = useState<boolean>(false);
  // 기기 나침반 방위각(도, 0=북). headingUp 일 때만 갱신한다.
  const [heading, setHeading] = useState<number>(0);

  // 바텀시트 등 하단 오버레이 높이(px). ref 로 두어 refreshMap 등 콜백이 항상 최신값을 읽는다.
  const boundsInsetRef: React.MutableRefObject<number> = useRef<number>(boundsBottomInset);
  boundsInsetRef.current = boundsBottomInset;

  // 부모(예: 보호자 공유 페이지)가 지도를 특정 좌표로 리센터할 수 있게 기존 panTo 패턴을 그대로 노출한다.
  useImperativeHandle(
    handleRef,
    () => ({
      panTo(point: LatLng) {
        const kakao: KakaoMapsGlobal | undefined = window.kakao;
        const map: KakaoMap | null = mapRef.current;
        if (kakao?.maps && map && hasLatLng(point)) {
          map.panTo(new kakao.maps.LatLng(point.lat, point.lng));
        }
      },
    }),
    [],
  );

  // bounds 적용 공통 경로 — 하단 오버레이(boundsBottomInset)만큼 아래 여백을 확보해
  // 경로/마커가 가려진 영역이 아닌 실제 보이는 영역에 맞춰지게 한다.
  const applyBounds: (map: KakaoMap, bounds: KakaoMapsLatLngBounds) => void = useCallback((map: KakaoMap, bounds: KakaoMapsLatLngBounds) => {
    map.setBounds(
      bounds,
      BOUNDS_PADDING_PX,
      BOUNDS_PADDING_PX,
      BOUNDS_PADDING_PX + boundsInsetRef.current,
      BOUNDS_PADDING_PX,
    );
  }, []);

  // 컨테이너 크기가 늦게 확정될 때 타일이 깨진 채 남는 것을 막는 relayout + bounds 재적용.
  const refreshMap: () => void = useCallback(() => {
    const map: KakaoMap | null = mapRef.current;
    if (!map) {
      return;
    }
    map.relayout();
    if (lastBoundsRef.current) {
      applyBounds(map, lastBoundsRef.current);
    }
  }, [applyBounds]);

  // 카드 높이를 측정해 호출부(길안내)가 다른 팝업(턴 안내)을 그 아래로 배치할 수 있게 통지한다.
  const [cardHeight, setCardHeight] = useState<number>(0);
  const cardRef: RefObject<HTMLDivElement> = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const card: HTMLDivElement | null = cardRef.current;
    if (!card) {
      setCardHeight(0);
      return;
    }
    const measure = (): void => setCardHeight(card.offsetHeight);
    measure();
    const resizeObserver: ResizeObserver | null =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    resizeObserver?.observe(card);
    return () => resizeObserver?.disconnect();
  }, [selectedPoi]);

  useEffect(() => {
    onPoiCardHeightChange?.(selectedPoi ? cardHeight : 0);
  }, [selectedPoi, cardHeight, onPoiCardHeightChange]);

  // 1) 지도 1회 초기화
  useEffect(() => {
    let cancelled: boolean = false;
    let observer: ResizeObserver | null = null;
    async function initMap(): Promise<void> {
      const loaded: boolean = await loadKakaoMaps();
      if (cancelled) {
        return;
      }
      if (!loaded || !window.kakao?.maps || !containerRef.current) {
        // 실지도를 못 띄우면 MapMock 폴백으로 화면은 유지하되, 실패를 숨기지 않고 사용자에게 알린다.
        if (!mapLoadFailureNotified) {
          mapLoadFailureNotified = true;
          notify.error(MapResultMessages.LOAD_FAILED);
        }
        return;
      }
      const kakao: KakaoMapsGlobal = window.kakao;
      const center: LatLng = initialCenterRef.current;
      const map: KakaoMap = new kakao.maps.Map(containerRef.current, {
        center: new kakao.maps.LatLng(center.lat, center.lng), level: 4, draggable: true,
        scrollwheel: true
      });
      mapRef.current = map;
      // 사용자가 지도를 직접 드래그하면 자동 따라가기를 끈다('현 위치' 버튼으로 다시 켤 수 있음).
      kakao.maps.event.addListener(map, 'dragstart', () => setFollowing(false));
      const zoomControl: KakaoMapControl = new kakao.maps.ZoomControl();
      map.addControl(zoomControl, kakao.maps.ControlPosition.RIGHT);
      setReady(true);
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(() => refreshMap());
        observer.observe(containerRef.current);
      }
    }
    void initMap();
    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, [refreshMap]);

  // 2) origin/destination/pois 변경 시 마커·Polyline 다시 그림
  useEffect(() => {
    const kakao: KakaoMapsGlobal | undefined = window.kakao;
    const map: KakaoMap | null = mapRef.current;
    if (!ready || !kakao?.maps || !map) {
      return;
    }

    overlaysRef.current.forEach((overlay) => overlay.setMap(null));
    overlaysRef.current = [];
    if (polylineRef.current) {
      polylineRef.current.setMap(null);
      polylineRef.current = null;
    }

    // 경로가 실제로 바뀌어 선택한 시설이 더는 목록에 없을 때만 정보 카드를 닫는다(stale 방지).
    // GPS 갱신 등 단순 리렌더로 pois 참조만 바뀐 경우엔 같은 시설이 그대로 있으므로 카드를 유지한다
    // (걷는 중에 팝업이 저절로 닫히던 문제 방지).
    setSelectedPoi((prev) =>
      prev &&
      pois.some(
        (poi) =>
          hasLatLng(poi) && poi.type === prev.type && poi.lat === prev.lat && poi.lng === prev.lng,
      )
        ? prev
        : null,
    );

    const bounds: KakaoMapsLatLngBounds = new kakao.maps.LatLngBounds();
    let hasPoint: boolean = false;

    const addMarker = (
      lat: number,
      lng: number,
      type: RouteMapPoiType,
      // 출발·도착 마커에는 시설 정보가 없다.
      info?: Pick<RouteMapPoi, 'name' | 'purpose' | 'cameraCount' | 'address' | 'phone'>,
    ): void => {
      const position: KakaoMapsLatLng = new kakao.maps.LatLng(lat, lng);
      // 시설 마커는 클릭 시 정보 카드를 띄운다(출발/도착은 정보 대상 아님). 클릭 가능하게 DOM 엘리먼트로 만든다.
      const safetySpot: boolean = isSafetySpotType(type);
      let content: string | HTMLElement = poiMarkerHtml(type);
      if (safetySpot && typeof document !== 'undefined') {
        const marker: HTMLDivElement = document.createElement('div');
        marker.innerHTML = poiMarkerHtml(type);
        marker.style.cursor = 'pointer';
        marker.addEventListener('click', () =>
          setSelectedPoi({
            type, name: info?.name, lat, lng, purpose: info?.purpose,
            cameraCount: info?.cameraCount, address: info?.address, phone: info?.phone
          }),
        );
        content = marker;
      }
      const overlay: KakaoMapOverlay = new kakao.maps.CustomOverlay({
        position, content, yAnchor: 0.5, xAnchor: 0.5, clickable: safetySpot
      });
      overlay.setMap(map);
      overlaysRef.current.push(overlay);
    };

    if (origin && hasLatLng(origin)) {
      addMarker(origin.lat, origin.lng, RouteMapPoiType.START);
    }
    if (destination && hasLatLng(destination)) {
      addMarker(destination.lat, destination.lng, RouteMapPoiType.END);
    }
    pois.filter(hasLatLng).forEach((poi) =>
      addMarker(poi.lat, poi.lng, poi.type, {
        name: poi.name, purpose: poi.purpose, cameraCount: poi.cameraCount, address: poi.address,
        phone: poi.phone
      }),
    );

    // 지도 프레이밍(fit-bounds)은 **경로 자체**(출발/도착/경로선)로만 잡는다 — 시설 마커(pois)가 나중에 붙거나
    // 배열 참조가 바뀌어도 bounds가 그대로라 재fit/줌 변경이 없다(안정 프레이밍; GuardianShare 스냅백 수정과 동일 원리).
    // 시설 마커는 표시만 하고 프레이밍에는 넣지 않는다(코스 밖 시설 때문에 경로가 줌아웃/축소되지 않게).
    const extendBounds = (lat: number, lng: number): void => {
      bounds.extend(new kakao.maps.LatLng(lat, lng));
      hasPoint = true;
    };
    if (origin && hasLatLng(origin)) {
      extendBounds(origin.lat, origin.lng);
    }
    if (destination && hasLatLng(destination)) {
      extendBounds(destination.lat, destination.lng);
    }
    if (path) {
      for (const point of path) {
        if (hasLatLng(point)) {
          extendBounds(point.lat, point.lng);
        }
      }
    }

    // 경로선: 상세 path가 있으면 그 좌표열만으로 그린다 — 출발지(origin)는 세션 전용이라
    // 길안내 새로고침 시 null이 되는데, 진행 중 경로선까지 사라지면 안 된다.
    // 상세 path가 없을 때만 출발→목적지 직선 폴백(이때는 origin이 필요).
    if (showRoute && destination && hasLatLng(destination)) {
      let polylinePath: KakaoMapsLatLng[] | null = null;
      if (path && path.length >= 2) {
        polylinePath = path.map((point) => new kakao.maps.LatLng(point.lat, point.lng));
      } else if (origin && hasLatLng(origin)) {
        polylinePath = [
          new kakao.maps.LatLng(origin.lat, origin.lng),
          new kakao.maps.LatLng(destination.lat, destination.lng),
        ];
      }
      if (polylinePath) {
        const polyline: KakaoMapOverlay = new kakao.maps.Polyline({
          path: polylinePath, strokeWeight: 5, strokeColor: ROUTE_COLORS[routeType],
          strokeOpacity: 0.9, strokeStyle: 'solid'
        });
        polyline.setMap(map);
        polylineRef.current = polyline;
      }
    }

    if (hasPoint) {
      lastBoundsRef.current = bounds;
      applyBounds(map, bounds);
    }
  }, [ready, origin, destination, pois, showRoute, routeType, path, applyBounds]);

  // 하단 오버레이 높이가 바뀌면(시트 드래그 스냅 등) 마커 재생성 없이 bounds 만 다시 맞춘다.
  useEffect(() => {
    const map: KakaoMap | null = mapRef.current;
    if (!ready || !map || !lastBoundsRef.current) {
      return;
    }
    applyBounds(map, lastBoundsRef.current);
  }, [ready, boundsBottomInset, applyBounds]);

  // 3) 실시간 현재 위치 마커(별도 관리 — bounds 재조정 없이 위치만 갱신).
  useEffect(() => {
    const kakao: KakaoMapsGlobal | undefined = window.kakao;
    const map: KakaoMap | null = mapRef.current;
    if (!ready || !kakao?.maps || !map) {
      return;
    }

    if (liveMarkerRef.current) {
      liveMarkerRef.current.setMap(null);
      liveMarkerRef.current = null;
    }
    if (livePosition && hasLatLng(livePosition)) {
      const overlay: KakaoMapOverlay = new kakao.maps.CustomOverlay({
        position: new kakao.maps.LatLng(livePosition.lat, livePosition.lng),
        content: livePositionMarkerHtml(), yAnchor: 0.5, xAnchor: 0.5, zIndex: 100
      });
      overlay.setMap(map);
      liveMarkerRef.current = overlay;
    }
  }, [ready, livePosition]);

  // 4) 따라가기: 현재 위치가 갱신되거나 '현 위치'로 다시 켜지면 지도를 그 위치로 부드럽게 이동한다.
  useEffect(() => {
    if (!ready || !showControls || !following) {
      return;
    }
    const kakao: KakaoMapsGlobal | undefined = window.kakao;
    const map: KakaoMap | null = mapRef.current;
    if (!kakao?.maps || !map || !livePosition || !hasLatLng(livePosition)) {
      return;
    }
    map.panTo(new kakao.maps.LatLng(livePosition.lat, livePosition.lng));
  }, [ready, showControls, following, livePosition]);

  // 5) heading-up: 기기 나침반(deviceorientation)으로 방위각을 받아 지도 회전(--map-heading)에 사용한다.
  useEffect(() => {
    if (!showControls || !headingUp) {
      return;
    }
    const onOrient = (event: Event): void => {
      const compass: number | null = compassHeadingOf(event as CompassOrientationEvent);
      if (compass != null && Number.isFinite(compass)) {
        setHeading(((compass % 360) + 360) % 360);
      }
    };
    window.addEventListener('deviceorientationabsolute', onOrient, true);
    window.addEventListener('deviceorientation', onOrient, true);
    return () => {
      window.removeEventListener('deviceorientationabsolute', onOrient, true);
      window.removeEventListener('deviceorientation', onOrient, true);
    };
  }, [showControls, headingUp]);

  // '현 위치' 버튼: 따라가기를 다시 켜고 현재 위치로 중심 이동한다.
  const recenter: () => void = useCallback(
    function recenterOnLivePosition(): void {
      setFollowing(true);
      const kakao: KakaoMapsGlobal | undefined = window.kakao;
      const map: KakaoMap | null = mapRef.current;
      if (kakao?.maps && map && livePosition && hasLatLng(livePosition)) {
        map.panTo(new kakao.maps.LatLng(livePosition.lat, livePosition.lng));
      }
    },
    [livePosition],
  );

  // '방향' 토글: 끄면 북쪽 위, 켜면 기기 나침반 방향대로 지도 회전. iOS 13+ 는 센서 권한을 먼저 요청한다.
  const toggleHeading: () => Promise<void> = useCallback(
    async function toggleHeadingUp(): Promise<void> {
      if (headingUp) {
        setHeadingUp(false);
        setHeading(0);
        return;
      }
      const orientationEvent: unknown = window.DeviceOrientationEvent;
      if (canRequestOrientationPermission(orientationEvent)) {
        try {
          if ((await orientationEvent.requestPermission()) !== 'granted') {
            // 버튼이 아무 반응 없이 끝나면 실패가 숨는다 — 거부 사실과 해제 방법을 알린다.
            notify.error(MapResultMessages.HEADING_PERMISSION_DENIED);
            return;
          }
        } catch {
          notify.error(MapResultMessages.HEADING_PERMISSION_DENIED);
          return;
        }
      }
      setHeadingUp(true);
    },
    [headingUp],
  );

  const closePoiCard: () => void = useCallback(function clearSelection(): void {
    setSelectedPoi(null);
  }, []);

  const poiCardStyle: CSSProperties = { left: 12, right: 12, top: poiCardTopInset ?? 12 };

  // 외부 지도(네이버/카카오) 검색어 — 업소명 + 주소(여성안심지킴이집 정보 링크용).
  const placeQuery: string = selectedPoi
    ? [selectedPoi.name, selectedPoi.address]
        .map((part) => part?.trim())
        .filter(Boolean)
        .join(' ')
    : '';

  return {
    containerRef, cardRef, ready, selectedPoi, following, headingUp, heading, poiCardStyle,
    placeQuery, recenter, toggleHeading, closePoiCard
  };
}
