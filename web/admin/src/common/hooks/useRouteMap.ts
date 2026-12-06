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

export type SelectedPoi = Pick<
  RouteMapPoi,
  'type' | 'name' | 'purpose' | 'cameraCount' | 'address' | 'phone'
> & { lat: number; lng: number };

export interface RouteMapHandle {
  panTo(point: LatLng): void;
}

export interface RouteMapParams {
  origin?: LatLng;
  destination?: LatLng;
  pois: RouteMapPoi[];
  showRoute: boolean;
  routeType: RouteMapRouteType;
  path?: LatLng[];
  livePosition?: LatLng;
  showControls: boolean;
  poiCardTopInset?: number;
  onPoiCardHeightChange?: (height: number) => void;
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
  webkitCompassHeading?: number;
}

function compassHeadingOf(event: CompassOrientationEvent): number | null {
  if (typeof event.webkitCompassHeading === 'number') {
    return event.webkitCompassHeading;
  }
  if (typeof event.alpha === 'number') {
    return 360 - event.alpha;
  }
  return null;
}

interface OrientationPermissionRequester {
  requestPermission: () => Promise<string>;
}

function canRequestOrientationPermission(value: unknown): value is OrientationPermissionRequester {
  return typeof value === 'function' && 'requestPermission' in value && typeof value.requestPermission === 'function';
}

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
  const [selectedPoi, setSelectedPoi] = useState<SelectedPoi | null>(null);
  const [following, setFollowing] = useState<boolean>(true);
  const [headingUp, setHeadingUp] = useState<boolean>(false);
  const [heading, setHeading] = useState<number>(0);

  const boundsInsetRef: React.MutableRefObject<number> = useRef<number>(boundsBottomInset);
  boundsInsetRef.current = boundsBottomInset;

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

  const applyBounds: (map: KakaoMap, bounds: KakaoMapsLatLngBounds) => void = useCallback((map: KakaoMap, bounds: KakaoMapsLatLngBounds) => {
    map.setBounds(
      bounds,
      BOUNDS_PADDING_PX,
      BOUNDS_PADDING_PX,
      BOUNDS_PADDING_PX + boundsInsetRef.current,
      BOUNDS_PADDING_PX,
    );
  }, []);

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

  useEffect(() => {
    let cancelled: boolean = false;
    let observer: ResizeObserver | null = null;
    async function initMap(): Promise<void> {
      const loaded: boolean = await loadKakaoMaps();
      if (cancelled) {
        return;
      }
      if (!loaded || !window.kakao?.maps || !containerRef.current) {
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
      info?: Pick<RouteMapPoi, 'name' | 'purpose' | 'cameraCount' | 'address' | 'phone'>,
    ): void => {
      const position: KakaoMapsLatLng = new kakao.maps.LatLng(lat, lng);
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

  useEffect(() => {
    const map: KakaoMap | null = mapRef.current;
    if (!ready || !map || !lastBoundsRef.current) {
      return;
    }
    applyBounds(map, lastBoundsRef.current);
  }, [ready, boundsBottomInset, applyBounds]);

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
