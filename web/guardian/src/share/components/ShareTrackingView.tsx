import { Loader2, Clock, ShieldAlert, WifiOff, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { RouteMap } from '../../common/components/map/RouteMap';
import { StatusOverlay } from '../../common/components/banner/StatusOverlay';
import { formatUpdatedAt } from '../lib/locationFreshness';
import { RECENTER_BUTTON_SHOWN, TRIP_FOOTER_SHOWN } from '../lib/guardianShareModel';
import { GuardianShareHeader } from './GuardianShareHeader';
import { GuardianErrorBanner } from './GuardianErrorBanner';
import { GuardianRecenterButton } from './GuardianRecenterButton';
import { GuardianTripFooter } from './GuardianTripFooter';
import type { ShareTracking } from '../hooks/useShareTracking';
import type { ReactElement } from 'react';
import { StaleBannerKind, GuardianState } from '../enums/guardian';

export function ShareTrackingView({ screen }: { screen: ShareTracking }): ReactElement {
  const {
    view, now, routeMapRef, staleBannerRef, staleBannerHeight, location, framing,
    destinationName, effectiveState, staleBanner, remainingIsStale, remainingText, pollOnce
  }: ShareTracking = screen;

  return (
    <div className="flex flex-col h-full bg-slate-800" data-testid="guardian-share">
      <GuardianShareHeader state={effectiveState} />

      <div className="relative flex-1 min-h-0">
        {effectiveState !== GuardianState.EXPIRED && (
          <RouteMap
            ref={routeMapRef}
            showRoute={framing.showRoute}
            routeType={framing.routeType}
            origin={framing.origin ?? undefined}
            destination={(framing.showRoute ? framing.destination : location) ?? undefined}
            path={framing.path}
            pois={framing.pois}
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

        {RECENTER_BUTTON_SHOWN[effectiveState] && location && (
          <GuardianRecenterButton onClick={() => routeMapRef.current?.panTo(location)} />
        )}
      </div>

      {TRIP_FOOTER_SHOWN[effectiveState] && (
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
