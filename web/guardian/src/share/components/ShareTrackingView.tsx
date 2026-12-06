import { Loader2, Clock, ShieldAlert, WifiOff, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { RouteMap } from '../../common/components/map/RouteMap';
import { StatusOverlay } from '../../common/components/banner/StatusOverlay';
import { formatUpdatedAt } from '../lib/locationFreshness';
import { GuardianShareHeader } from './GuardianShareHeader';
import { GuardianErrorBanner } from './GuardianErrorBanner';
import { GuardianRecenterButton } from './GuardianRecenterButton';
import { GuardianTripFooter } from './GuardianTripFooter';
import type { ShareTrackingScreen } from '../hooks/useShareTracking';
import type { ReactElement } from 'react';
import { StaleBannerKind, GuardianState } from '../enums/guardian';

/**
 * 공유 위치 추적 화면의 보이는 것 전부 — 헤더·지도·상태 오버레이·배너·리센터·하단 요약.
 *
 * 보호자 화면([GuardianShare])과 관리자 미리보기(AdminSharePreview)가 **각자의 훅**으로
 * 데이터를 가져와 이 컴포넌트에 넘긴다. 조회 경로·집계 정책은 화면마다 독립이지만 겉모습은
 * 여기 한 곳에서만 결정되므로 두 화면이 어긋날 수 없다(같은 데이터 → 같은 DOM).
 * 상태는 전부 훅이 소유한다 — 이 컴포넌트는 props 만 그린다.
 */
export function ShareTrackingView({ screen }: { screen: ShareTrackingScreen }): ReactElement {
  const {
    view, now, routeMapRef, staleBannerRef, staleBannerHeight, location, framing,
    destinationName, effectiveState, missedArrivalStopped, arrivalLikelyStopped, remainingIsStale, remainingText, pollOnce
  }: ShareTrackingScreen = screen;

  // stale 배너는 셋 중 하나다 — 안심 안내(도착 추정)가 경고를 덮는다. testid 와 렌더가 같은 값에서 나온다.
  let staleBanner: StaleBannerKind = StaleBannerKind.STALE;
  if (arrivalLikelyStopped) {
    staleBanner = StaleBannerKind.ARRIVAL_LIKELY;
  } else if (missedArrivalStopped) {
    staleBanner = StaleBannerKind.MISSED_ARRIVAL;
  }

  return (
    <div className="flex flex-col h-full bg-slate-800" data-testid="guardian-share">
      <GuardianShareHeader state={effectiveState} />

      <div className="relative flex-1 min-h-0">
        {/* live/stale/waiting/error는 지도(마지막 위치)를 유지하고, expired만 지도를 가린다.
            stale은 마지막 위치는 보여주되 active를 꺼 '실시간'으로 오인시키지 않는다.
            경로가 등록됐으면 앱 길안내와 동일하게 경로선·목적지·시설 마커를 그리고 공유 위치를 현재 위치(🦉)로 표시한다.
            경로 등록 전이면 기존처럼 공유 위치만 마커로 보여준다. */}
        {effectiveState !== GuardianState.EXPIRED && (
          <RouteMap
            ref={routeMapRef}
            showRoute={framing.showRoute}
            /* 경로 유형 색을 사용자 화면과 동일하게(값 없으면 framing에서 safe 폴백). */
            routeType={framing.routeType}
            origin={framing.origin ?? undefined}
            /* 경로가 있으면 fit 대상은 route의 목적지(안정 참조), 없으면 공유 위치를 목적지 마커로(폴백). */
            destination={(framing.showRoute ? framing.destination : location) ?? undefined}
            path={framing.path}
            pois={framing.pois}
            /* 경로가 있을 때만 공유 위치를 현재 위치(🦉)로 표시 — livePosition 변경은 fit-bounds를 트리거하지 않는다. */
            livePosition={framing.showRoute ? (location ?? undefined) : undefined}
            active={effectiveState === GuardianState.LIVE}
            poiCardTopInset={
              effectiveState === GuardianState.STALE && staleBannerHeight > 0
                ? staleBannerHeight + 8
                : undefined
            }
          />
        )}

        {effectiveState === GuardianState.LOADING && (
          <StatusOverlay
            testid="guardian-loading"
            icon={<Loader2 className="w-8 h-8 text-blue-300 animate-spin" />}
            title="위치를 불러오는 중"
            desc="잠시만 기다려 주세요."
          />
        )}
        {effectiveState === GuardianState.WAITING && (
          <StatusOverlay
            testid="guardian-waiting"
            icon={<Clock className="w-8 h-8 text-amber-300" />}
            title="아직 위치를 받는 중"
            desc="공유자가 이동을 시작하면 위치가 표시됩니다."
          />
        )}
        {effectiveState === GuardianState.STALE && (
          <div
            ref={staleBannerRef}
            className="absolute inset-x-0 top-0 z-30 p-4"
            data-testid={`guardian-${staleBanner}`}
          >
            {staleBanner === StaleBannerKind.ARRIVAL_LIKELY && (
              <div className="bg-emerald-500/15 border border-emerald-500/40 rounded-2xl p-3 flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
                <p className="text-emerald-100 text-sm leading-snug">
                  목적지 근처에서 위치 공유가 멈췄어요. 도착 후 공유를 끝내지 않은 것으로 보여요.
                </p>
              </div>
            )}
            {staleBanner === StaleBannerKind.MISSED_ARRIVAL && (
              <div className="bg-rose-500/15 border border-rose-500/50 rounded-2xl p-3 flex items-center gap-2.5">
                <AlertTriangle className="w-5 h-5 text-rose-300 shrink-0" />
                <p className="text-rose-100 text-sm leading-snug">
                  예정 도착 시간을 넘겼는데 위치가 멈췄어요. 공유자에게 연락해 보세요.
                </p>
              </div>
            )}
            {staleBanner === StaleBannerKind.STALE && (
              <div className="bg-amber-500/15 border border-amber-500/40 rounded-2xl p-3 flex items-center gap-2.5">
                <WifiOff className="w-5 h-5 text-amber-300 shrink-0" />
                <p className="text-amber-100 text-sm leading-snug">
                  실시간 갱신이 끊겼어요. 아래는 마지막으로 받은 위치입니다.
                </p>
              </div>
            )}
          </div>
        )}
        {effectiveState === GuardianState.EXPIRED && (
          <StatusOverlay
            testid="guardian-expired"
            icon={<ShieldAlert className="w-8 h-8 text-rose-300" />}
            title="공유가 종료되었어요"
            desc="공유 시간이 만료되었거나 중단되었습니다."
          />
        )}
        {effectiveState === GuardianState.ERROR && <GuardianErrorBanner onRetry={() => void pollOnce()} />}

        {/* 공유 위치 리센터 — 보호자가 지도를 옮겨도 한 번의 탭으로 공유자의 최신 위치로 되돌린다.
            우하단 플로팅(상단 stale 배너·하단 error 배너와 겹치지 않는 자리).
            위치가 있는 live/stale에서만 노출한다(loading·waiting·expired·error엔 숨김 — 리센터 대상 없음). */}
        {(effectiveState === GuardianState.LIVE || effectiveState === GuardianState.STALE) && location && (
          <GuardianRecenterButton onClick={() => routeMapRef.current?.panTo(location)} />
        )}
      </div>

      {(effectiveState === GuardianState.LIVE ||
        effectiveState === GuardianState.STALE ||
        effectiveState === GuardianState.WAITING) && (
        <GuardianTripFooter
          destinationName={destinationName}
          remainingText={remainingText}
          remainingIsStale={remainingIsStale}
          updatedAtText={formatUpdatedAt(view.updatedAt, now)}
        />
      )}
    </div>
  );
}
