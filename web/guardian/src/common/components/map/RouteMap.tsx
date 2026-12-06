import { forwardRef, type CSSProperties, type ForwardedRef } from 'react';
import { LocateFixed, Compass, MapPin, PhoneCall, ExternalLink } from 'lucide-react';
import { cn } from '../ui/utils';
import { MapMock } from './MapMock';
import { POI_BORDER, POI_HINT, POI_LABEL } from '../../lib/routeMapMarkers';
import { useRouteMap, type RouteMapHandle, type RouteMapState } from '../../hooks/useRouteMap';
import type { LatLng } from '../../types/geo';
import type { RouteMapPoi } from '../../types/route';
import { RouteMapRouteType, RouteMapPoiType } from '../../enums/route';

interface RouteMapProps {
  origin?: LatLng;
  destination?: LatLng;
  pois?: RouteMapPoi[];
  showRoute?: boolean;
  routeType?: RouteMapRouteType;
  active?: boolean;
  className?: string;
  path?: LatLng[];
  livePosition?: LatLng;
  showControls?: boolean;
  poiCardTopInset?: number;
  onPoiCardHeightChange?: (height: number) => void;
  boundsBottomInset?: number;
}

export const RouteMap: React.ForwardRefExoticComponent<RouteMapProps & React.RefAttributes<RouteMapHandle>> = forwardRef<RouteMapHandle, RouteMapProps>(function RouteMap(
  {
    origin,
    destination,
    livePosition,
    pois = [],
    showRoute = false,
    routeType = RouteMapRouteType.SAFE,
    active = false,
    className,
    path,
    showControls = false,
    poiCardTopInset,
    onPoiCardHeightChange,
    boundsBottomInset = 0,
  }: RouteMapProps,
  ref: ForwardedRef<RouteMapHandle>,
) {
  const {
    containerRef,
    cardRef,
    ready,
    selectedPoi,
    following,
    headingUp,
    heading,
    poiCardStyle,
    placeQuery,
    recenter,
    toggleHeading,
    closePoiCard,
  }: RouteMapState = useRouteMap({
    origin, destination, pois, showRoute, routeType, path, livePosition, showControls,
    poiCardTopInset, onPoiCardHeightChange, boundsBottomInset, handleRef: ref
  });

  return (
    <div
      data-testid="route-map"
      className={cn('relative w-full h-full overflow-hidden', className)}
      style={{ '--map-heading': `${heading}deg` } as CSSProperties}
    >
      <div
        className="absolute inset-0"
        style={
          headingUp
            ? {
                transform: `rotate(${-heading}deg) scale(1.4)`,
                transformOrigin: 'center',
                transition: 'transform 0.15s linear',
              }
            : undefined
        }
      >
        <div
          ref={containerRef}
          className="absolute inset-0 z-10 bg-slate-700"
          style={{ display: ready ? 'block' : 'none' }}
        />
        {!ready && <MapMock pois={pois} active={active} />}
      </div>

      {showControls && (
        <div className="absolute left-3 bottom-[210px] z-30 flex flex-col gap-2">
          <button
            type="button"
            data-testid="map-recenter-btn"
            onClick={recenter}
            aria-label="현 위치로 이동"
            aria-pressed={following}
            className={cn(
              'w-12 h-12 rounded-full flex items-center justify-center shadow-lg border backdrop-blur-md transition-colors active:scale-95',
              following
                ? 'bg-emerald-500/90 border-emerald-300/40 text-emerald-950'
                : 'bg-slate-800/90 border-slate-600 text-slate-100 hover:bg-slate-700',
            )}
          >
            <LocateFixed className="w-6 h-6" />
          </button>
          <button
            type="button"
            data-testid="map-heading-btn"
            onClick={() => void toggleHeading()}
            aria-label="휴대폰 방향으로 지도 회전"
            aria-pressed={headingUp}
            className={cn(
              'w-12 h-12 rounded-full flex items-center justify-center shadow-lg border backdrop-blur-md transition-colors active:scale-95',
              headingUp
                ? 'bg-emerald-500/90 border-emerald-300/40 text-emerald-950'
                : 'bg-slate-800/90 border-slate-600 text-slate-100 hover:bg-slate-700',
            )}
          >
            <Compass className="w-6 h-6" />
          </button>
        </div>
      )}

      {ready && selectedPoi && (
        <div
          ref={cardRef}
          data-testid="poi-info-card"
          className="absolute z-30"
          style={poiCardStyle}
        >
          <div className="bg-slate-800/95 backdrop-blur-md border border-slate-600 rounded-2xl shadow-xl px-4 py-3.5 flex items-start gap-3">
            <span
              className="mt-1 w-3 h-3 rounded-full shrink-0"
              style={{ backgroundColor: POI_BORDER[selectedPoi.type] }}
            />
            <div className="flex-1 min-w-0">
              <div
                className="text-[11px] font-bold tracking-wide"
                style={{ color: POI_BORDER[selectedPoi.type] }}
              >
                {POI_LABEL[selectedPoi.type] ?? selectedPoi.type}
              </div>
              <div className="text-slate-50 font-bold text-[15px] truncate mt-0.5">
                {selectedPoi.name?.trim() || '관리기관 정보 없음'}
              </div>
              {selectedPoi.address && (
                <div className="text-slate-300 text-xs mt-1 flex items-start gap-1">
                  <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400" />
                  <span className="leading-snug">{selectedPoi.address}</span>
                </div>
              )}
              {(selectedPoi.purpose || selectedPoi.cameraCount != null) && (
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  {selectedPoi.purpose && (
                    <span
                      className="inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-semibold"
                      style={{
                        color: POI_BORDER[selectedPoi.type],
                        backgroundColor: `${POI_BORDER[selectedPoi.type]}22`,
                      }}
                    >
                      용도 · {selectedPoi.purpose}
                    </span>
                  )}
                  {selectedPoi.cameraCount != null && (
                    <span className="inline-flex items-center rounded-md bg-slate-700/70 px-1.5 py-0.5 text-[11px] font-medium text-slate-100">
                      카메라 {selectedPoi.cameraCount}대
                    </span>
                  )}
                </div>
              )}
              {POI_HINT[selectedPoi.type] && (
                <div className="text-slate-400 text-[11px] mt-1.5 leading-relaxed">
                  {POI_HINT[selectedPoi.type]}
                </div>
              )}
              {selectedPoi.phone && (
                <a
                  href={`tel:${selectedPoi.phone.replace(/[^0-9+]/g, '')}`}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-blue-500/15 border border-blue-500/30 px-2.5 py-1 text-blue-300 text-xs font-bold active:scale-95"
                >
                  <PhoneCall className="w-3.5 h-3.5" /> {selectedPoi.phone}
                </a>
              )}
              {selectedPoi.type === RouteMapPoiType.SAFEHOUSE && (
                <>
                  <div className="text-slate-500 text-[11px] mt-1.5 leading-relaxed">
                    지정된 거점일 뿐 영업시간 정보가 없어요. 방문 전 운영 여부를 확인해 주세요.
                  </div>
                  {placeQuery && (
                    <div className="mt-2 flex items-center gap-1.5">
                      <a
                        href={`https://map.naver.com/p/search/${encodeURIComponent(placeQuery)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-[#03C75A]/15 border border-[#03C75A]/40 px-2.5 py-1 text-[#34d97f] text-[11px] font-bold active:scale-95"
                      >
                        네이버지도 <ExternalLink className="w-3 h-3" />
                      </a>
                      <a
                        href={`https://map.kakao.com/?q=${encodeURIComponent(placeQuery)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-[#FEE500]/15 border border-[#FEE500]/40 px-2.5 py-1 text-[#FEE500] text-[11px] font-bold active:scale-95"
                      >
                        카카오지도 <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                </>
              )}
            </div>
            <button
              type="button"
              onClick={closePoiCard}
              aria-label="정보 닫기"
              className="shrink-0 w-7 h-7 -mt-0.5 -mr-1 flex items-center justify-center rounded-full text-slate-400 hover:text-slate-100 hover:bg-slate-700 transition-colors text-lg leading-none"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  );
});
