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
  /** 위치 미보고 상태가 실제 상태다(등록 직후·만료). 좌표가 없으면 지도는 마커를 그리지 않는다. */
  lat: number | null;
  lng: number | null;
  updatedAt: string | null;
  /** 목적지까지 남은 거리(m)/시간(s). 위치 응답에 실려 오며 없으면 null. */
  remainingMeters: number | null;
  remainingSeconds: number | null;
  /** 서버 판정 진행 상태(ShareLocationResponse.status). stale(위치 멈춤)과 함께 배너 종류를 가른다. */
  status: string;
}

export interface ShareTracking {
  view: ShareLocationView;
  now: number;
  /** 앱이 경로를 등록하기 전이면 없다 — 위치 마커만 표시한다. */
  route: ShareRouteContext | null;
  routeMapRef: React.RefObject<RouteMapHandle>;
  staleBannerRef: React.RefObject<HTMLDivElement>;
  staleBannerHeight: number;
  /** 좌표 미수신 상태가 실제 상태 — 지도 오버레이가 없음을 그대로 다룬다. */
  location: LatLng | null;
  framing: GuardianFraming;
  /** 경로 등록 전에는 목적지명을 알 수 없다. */
  destinationName: string | null;
  effectiveState: GuardianState;
  /** 갱신이 끊겼을 때(stale) 띄울 배너 종류. */
  staleBanner: StaleBannerKind;
  remainingIsStale: boolean;
  /** 잔여 정보를 계산할 근거가 없으면 표기 자체를 생략한다. */
  remainingText: string | null;
  pollOnce: () => Promise<void>;
}

/**
 * 공유 위치 추적 화면의 상태 — 5초 폴링(위치·경로), 1초 상대시간 틱, stale 배너 높이 측정을 소유한다.
 * 보호자 화면과 관리자 미리보기가 각자의 조회 함수를 넘겨 쓴다(관리자는 markViewed 하지 않는 조회라
 * 열람이 '보호자 시청'으로 집계되지 않는다).
 *
 * [onFetchError] 는 조회 실패를 화면이 가로챌 자리다. 이 훅은 실패를 "일시적 끊김"으로만 다루므로,
 * 세션 만료(401)처럼 재시도로 풀리지 않는 실패는 화면이 여기서 로그인 복귀 같은 자기 처리를 해야 한다.
 */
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
  // 앱이 등록한 경로(목적지·경로선·시설 마커). 등록 전이면 null → 위치 마커만 표시.
  const [route, setRoute] = useState<ShareRouteContext | null>(null);
  const routeRef: React.MutableRefObject<ShareRouteContext | null> = useRef<ShareRouteContext | null>(null);
  const stoppedRef: React.MutableRefObject<boolean> = useRef<boolean>(false);
  // 지도 리센터용 핸들 + stale 배너 높이(지도 상단 POI 정보 카드를 배너 아래로 내려 겹침 방지).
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
      // 네트워크 일시 오류: 마지막 위치를 지우지 않고 error 상태로 수동 새로고침 유도.
      setView((prev) => ({ ...prev, state: GuardianState.ERROR }));
    }
  }, [token, fetchLocation, onFetchError]);

  // 앱이 경로를 다시 찾으면 서버 경로가 바뀌므로 폴링 틱마다 다시 받는다.
  // 같은 경로를 새 객체로 넣으면 지도가 5초마다 경로에 다시 맞춰지므로, 내용이 바뀌었을 때만 넣는다.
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
      // 경로 조회 실패는 위치 폴링을 막지 않는다(다음 틱에 재시도).
      onFetchError?.(error);
    }
  }, [token, fetchRoute, onFetchError]);

  // 조회 함수는 화면이 고정된 참조로 넘긴다 — 바뀌는 것은 token 뿐이고, 바뀌면 새로 폴링한다.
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

  // 공유 위치: 좌표(lat/lng)가 실제로 바뀔 때만 새 객체를 만든다. 1초 상대시간 틱(now)으로 리렌더돼도
  // 좌표가 같으면 같은 참조를 유지해, 이 값을 쓰는 지도 오버레이/effect가 불필요하게 재실행되지 않는다.
  const location: LatLng | null = useMemo<LatLng | null>(
    (): LatLng | null =>
      view.lat !== null && view.lng !== null ? { lat: view.lat, lng: view.lng } : null,
    [view.lat, view.lng],
  );

  // 지도 fit-bounds 대상은 route로만 고정한다(위치 갱신에 재계산 금지) → 보호자가 옮긴 지도가 스냅백하지 않는다.
  const framing: GuardianFraming = useMemo<GuardianFraming>(
    (): GuardianFraming => resolveGuardianFraming(route),
    [route],
  );

  const destinationName: string | null =
    route?.destination.name?.trim() || (route ? '목적지' : null);

  // live지만 마지막 갱신이 오래됐으면 '실시간'을 내리고 stale로 표기한다(거짓 안내 차단).
  // now가 1초마다 틱하므로 신선도는 저장값이 아닌 렌더 시점에 계산한다.
  const effectiveState: GuardianState =
    view.state === GuardianState.LIVE && isLocationStale(view.updatedAt, now) ? GuardianState.STALE : view.state;
  // 위치가 멈췄을 때(stale) 서버 판정(status)으로 배너를 가른다 — 목적지 근처면 도착 추정 안내,
  // 멀면 '미도착 의심 + 연락 유도' 격상.
  const staleBanner: StaleBannerKind = staleBannerOf(effectiveState, view.status);

  // 잔여 표기(사용자 화면과 동일 형식·감각): 갱신 중이면 절대 도착 목표(updated_at+remaining_seconds) 기준 라이브 카운트다운으로
  // 사용자 화면처럼 실시간으로 줄고, 끊김(stale)이면 카운트다운을 멈춰 마지막 보고 잔여를 그대로 둔다(오정보 방지).
  // 거리는 재추정 불가(속도 미상)이므로 마지막 보고값을 쓴다. 위치 응답값 우선, 없으면 경로 총량으로 폴백.
  const remainingIsStale: boolean = effectiveState === GuardianState.STALE;
  const remainingText: string | null = formatRemaining(
    displayRemainingSeconds({
      stale: remainingIsStale, updatedAt: view.updatedAt, remainingSeconds: view.remainingSeconds,
      totalTimeS: route?.totalTimeS ?? null, now
    }),
    view.remainingMeters ?? route?.totalDistanceM ?? null,
  );

  // stale 배너가 뜨면 그 높이를 재서 지도 상단 POI 정보 카드를 배너 아래로 내린다(상단 겹침 방지).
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
