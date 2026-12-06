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
  /** 출발지(현재 위치). 없으면 출발 마커/경로선을 그리지 않는다. */
  origin?: LatLng; // 출발지를 아직 확인 못 한 화면에서는 없음
  /** 목적지를 아직 안 고른 화면(홈·위치 확인)에서는 없다. */
  destination?: LatLng; // 목적지를 아직 안 고른 화면(홈·위치 확인)에서는 없음
  /** 경로 주변 안심 시설 등 POI. lat/lng가 있으면 실지도에 투영된다. */
  pois?: RouteMapPoi[];
  /** 경로선(폴리라인) 표시 여부 — 위치만 보여주는 화면(홈·위치 확인)은 끈 채 쓴다. */
  showRoute?: boolean;
  /** 경로선 색 구분. 미전달 시 안심 경로 색. */
  routeType?: RouteMapRouteType;
  /** MapMock 폴백의 이동 중 표시(부엉이 마커) 여부. */
  active?: boolean;
  /** 호출부별 컨테이너 배치/크기 조정용 — 대부분 미전달. */
  className?: string;
  /** Tmap 보행자 경로 상세 좌표열. 있으면 직선 대신 실제 경로를 Polyline으로 그린다. */
  path?: LatLng[];
  /** 내비게이션 중 실시간 현재 위치. 부엉이(🦉) 마커로 표시된다. */
  livePosition?: LatLng; // 길안내 중이 아니면 없음
  /** 지도 컨트롤(현 위치 따라가기/재중심, 방향 회전 토글) 노출 여부. 길안내 화면에서만 켠다. */
  showControls?: boolean;
  /**
   * 시설 정보 카드(마커 클릭 팝업)를 지도 상단에서 얼마나 내릴지(px). 기본 12(top-3).
   */
  poiCardTopInset?: number;
  /**
   * 시설 정보 카드의 현재 높이(px)를 통지한다. 숨김이면 0.
   * 길안내 화면이 이 값을 받아 턴 안내 팝업을 시설 카드 아래로 배치하는 데 쓴다.
   * (안정적인 콜백을 넘겨라 — 예: state setter.)
   */
  onPoiCardHeightChange?: (height: number) => void;
  /**
   * 지도 하단을 덮는 오버레이(바텀시트 등)의 높이(px). bounds 피팅 시 이만큼 하단 여백을 줘
   * 경로·마커가 가려진 영역이 아니라 실제로 보이는 영역에 맞춰지게 한다.
   */
  boundsBottomInset?: number;
}

/**
 * 안심 귀가 경로 지도.
 * - 키(VITE_KAKAO_JS_KEY)가 있고 SDK 로드에 성공하면 실제 Kakao 지도에 출발/목적지 마커,
 *   안심 시설 마커, 경로 Polyline을 lat/lng 투영으로 그린다.
 * - SSR/키 미설정/로드 실패 시에는 MapMock으로 폴백해 화면은 유지하되, 실패를 사용자에게 알린다(조용한 실패 금지).
 */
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
      {/* 회전 레이어: heading-up이면 지도를 기기 방향(-heading)으로 회전하고, 모서리가 비지 않게 확대한다.
          컨트롤 버튼은 이 레이어 밖(아래)에 두어 항상 똑바로 보인다. */}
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
        {/* 실지도 컨테이너 — ready일 때만 보이고, 그 전/실패 시엔 아래 MapMock이 노출된다. */}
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

      {/* 시설 마커 클릭 정보 카드 — 지도 최상단(top: poiCardTopInset ?? 12)에 폭 전체로 표시한다.
          길안내 화면에선 이 카드 높이를 통지받아(onPoiCardHeightChange) 턴 안내 배너를 이 카드 아래로 내린다. */}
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
                      {/* 네이버·카카오 지도에서 해당 거점의 상세 정보(영업시간·리뷰 등)를 확인할 수 있게 검색 링크 연결. */}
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
