import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router';
import type { RouteMapHandle } from '../../common/hooks/useRouteMap';
import { getShareLocation, getShareRoute } from '../services/shareSession';
import { isLocationStale } from '../lib/locationFreshness';
import {
  GUARDIAN_POLL_INTERVAL_MS, RELATIVE_TIME_TICK_MS, deriveState, isSameRoute, resolveGuardianFraming, staleBannerOf,
  type GuardianFraming
} from '../lib/guardianShareModel';
import { displayRemainingSeconds, formatRemaining } from '../../common/utils/tripEta';
import type { ShareLocationResponse, ShareRouteContext, ShareRouteResult } from '../types/shareSession';
import type { LatLng } from '../../common/types/geo';
import { GuardianState, StaleBannerKind } from '../enums/guardian';

export interface ShareLocationView {
  state: GuardianState;
  lat: number | null;
  lng: number | null;
  updatedAt: string | null;
  remainingMeters: number | null;
  remainingSeconds: number | null;
  status: string;
}

export interface ShareTracking {
  view: ShareLocationView;
  now: number;
  route: ShareRouteContext | null;
  routeMapRef: React.RefObject<RouteMapHandle>;
  staleBannerRef: React.RefObject<HTMLDivElement>;
  staleBannerHeight: number;
  location: LatLng | null;
  framing: GuardianFraming;
  destinationName: string | null;
  effectiveState: GuardianState;
  staleBanner: StaleBannerKind;
  remainingIsStale: boolean;
  remainingText: string | null;
  pollOnce: () => Promise<void>;
}

export function useShareTracking(
  fetchLocation: (token: string) => Promise<ShareLocationResponse> = getShareLocation,
  fetchRoute: (token: string) => Promise<ShareRouteResult> = getShareRoute,
  onFetchError?: (error: unknown) => void,
): ShareTracking {
  const token: string | undefined = useParams<{ token: string }>().token;
  const [view, setView] = useState<ShareLocationView>({
    state: GuardianState.LOADING,
    lat: null,
    lng: null,
    updatedAt: null,
    remainingMeters: null,
    remainingSeconds: null,
    status: 'in_progress',
  });
  const [now, setNow] = useState<number>(() => Date.now());
  const [route, setRoute] = useState<ShareRouteContext | null>(null);
  const routeRef: React.MutableRefObject<ShareRouteContext | null> = useRef<ShareRouteContext | null>(null);
  const stoppedRef: React.MutableRefObject<boolean> = useRef<boolean>(false);
  const routeMapRef: React.RefObject<RouteMapHandle> = useRef<RouteMapHandle>(null);
  const staleBannerRef: React.RefObject<HTMLDivElement> = useRef<HTMLDivElement>(null);
  const [staleBannerHeight, setStaleBannerHeight] = useState<number>(0);

  const pollOnce: () => Promise<void> = useCallback(async (): Promise<void> => {
    if (!token) {
      setView({
        state: GuardianState.ERROR, lat: null, lng: null, updatedAt: null, remainingMeters: null,
        remainingSeconds: null, status: 'in_progress'
      });
      return;
    }
    try {
      const res: ShareLocationResponse = await fetchLocation(token);
      if (stoppedRef.current) {
        return;
      }
      setView({
        state: deriveState(res), lat: res.lat, lng: res.lng, updatedAt: res.updated_at,
        remainingMeters: res.remaining_meters, remainingSeconds: res.remaining_seconds,
        status: res.status
      });
    } catch (error) {
      if (stoppedRef.current) {
        return;
      }
      onFetchError?.(error);
      setView((prev) => ({ ...prev, state: GuardianState.ERROR }));
    }
  }, [token, fetchLocation, onFetchError]);

  const refreshRoute: () => Promise<void> = useCallback(async (): Promise<void> => {
    if (!token) {
      return;
    }
    try {
      const res: ShareRouteResult = await fetchRoute(token);
      if (stoppedRef.current || !res.route || isSameRoute(routeRef.current, res.route)) {
        return;
      }
      routeRef.current = res.route;
      setRoute(res.route);
    } catch (error) {
      onFetchError?.(error);
    }
  }, [token, fetchRoute, onFetchError]);

  useEffect(() => {
    stoppedRef.current = false;
    void pollOnce();
    void refreshRoute();
    const poll: NodeJS.Timeout = setInterval(() => {
      void pollOnce();
      void refreshRoute();
    }, GUARDIAN_POLL_INTERVAL_MS);
    const tick: NodeJS.Timeout = setInterval(() => setNow(Date.now()), RELATIVE_TIME_TICK_MS);
    return () => {
      stoppedRef.current = true;
      clearInterval(poll);
      clearInterval(tick);
    };
  }, [pollOnce, refreshRoute]);

  const location: LatLng | null = useMemo<LatLng | null>(
    (): LatLng | null =>
      view.lat !== null && view.lng !== null ? { lat: view.lat, lng: view.lng } : null,
    [view.lat, view.lng],
  );

  const framing: GuardianFraming = useMemo<GuardianFraming>(
    (): GuardianFraming => resolveGuardianFraming(route),
    [route],
  );

  const destinationName: string | null =
    route?.destination.name?.trim() || (route ? '목적지' : null);

  const effectiveState: GuardianState =
    view.state === GuardianState.LIVE && isLocationStale(view.updatedAt, now) ? GuardianState.STALE : view.state;
  const staleBanner: StaleBannerKind = staleBannerOf(effectiveState, view.status);

  const remainingIsStale: boolean = effectiveState === GuardianState.STALE;
  const remainingText: string | null = formatRemaining(
    displayRemainingSeconds({
      stale: remainingIsStale, updatedAt: view.updatedAt, remainingSeconds: view.remainingSeconds,
      totalTimeS: route?.totalTimeS ?? null, now
    }),
    view.remainingMeters ?? route?.totalDistanceM ?? null,
  );

  useLayoutEffect(() => {
    const banner: HTMLDivElement | null = staleBannerRef.current;
    if (!banner) {
      setStaleBannerHeight(0);
      return;
    }
    const measure = (): void => setStaleBannerHeight(banner.offsetHeight);
    measure();
    const resizeObserver: ResizeObserver | null =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    resizeObserver?.observe(banner);
    return () => resizeObserver?.disconnect();
  }, [effectiveState]);

  return {
    view, now, route, routeMapRef, staleBannerRef, staleBannerHeight, location, framing,
    destinationName, effectiveState, staleBanner, remainingIsStale, remainingText, pollOnce
  };
}
