import { Video, Bell, Store, Shield, Home, Lightbulb, PersonStanding } from 'lucide-react';
import { motion } from 'motion/react';
import type { ReactElement } from 'react';
import { RouteMapPoiType } from '../../enums/route';

interface POI {
  type: RouteMapPoiType;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
}

interface MapMockProps {
  pois: POI[];
  active: boolean;
}

export function MapMock({ pois, active }: MapMockProps): ReactElement {
  const getPOIIcon = (type: RouteMapPoiType): ReactElement => {
    switch (type) {
      case RouteMapPoiType.CCTV:
        return (
          <div className="bg-slate-600 p-1.5 rounded-full border-2 border-emerald-400 shadow-md">
            <Video className="w-4 h-4 text-emerald-400" />
          </div>
        );
      case RouteMapPoiType.BELL:
        return (
          <div className="bg-slate-600 p-1.5 rounded-full border-2 border-red-400 shadow-md">
            <Bell className="w-4 h-4 text-red-400" />
          </div>
        );
      case RouteMapPoiType.STORE:
        return (
          <div className="bg-slate-600 p-1.5 rounded-full border-2 border-blue-400 shadow-md">
            <Store className="w-4 h-4 text-blue-400" />
          </div>
        );
      case RouteMapPoiType.POLICE:
        return (
          <div className="bg-slate-600 p-1.5 rounded-full border-2 border-blue-500 shadow-md">
            <Shield className="w-4 h-4 text-blue-400" />
          </div>
        );
      case RouteMapPoiType.SAFEHOUSE:
        return (
          <div className="bg-slate-600 p-1.5 rounded-full border-2 border-violet-400 shadow-md">
            <Home className="w-4 h-4 text-violet-400" />
          </div>
        );
      case RouteMapPoiType.LAMP:
        return (
          <div className="bg-slate-600 p-1.5 rounded-full border-2 border-amber-400 shadow-md">
            <Lightbulb className="w-4 h-4 text-amber-400" />
          </div>
        );
      case RouteMapPoiType.PEDESTRIAN_SIGNAL:
        return (
          <div className="bg-slate-600 p-1.5 rounded-full border-2 border-cyan-400 shadow-md">
            <PersonStanding className="w-4 h-4 text-cyan-400" />
          </div>
        );
      case RouteMapPoiType.START:
        return (
          <div className="bg-slate-200 p-2 rounded-full border-4 border-slate-600 shadow-md">
            <div className="w-3 h-3 bg-slate-800 rounded-full" />
          </div>
        );
      case RouteMapPoiType.END:
        return (
          <div className="bg-blue-500 p-2 rounded-full border-4 border-slate-600 shadow-md">
            <div className="w-3 h-3 bg-slate-100 rounded-full" />
          </div>
        );
      case RouteMapPoiType.SECURITY_LAMP:
        return (
          <div className="bg-slate-600 p-1.5 rounded-full border-2 border-amber-500 shadow-md">
            <Lightbulb className="w-4 h-4 text-amber-500" />
          </div>
        );
    }
  };

  return (
    <div data-testid="map-mock" className="relative w-full h-full bg-slate-700 overflow-hidden">
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'linear-gradient(#64748b 2px, transparent 2px), linear-gradient(90deg, #64748b 2px, transparent 2px)',
          backgroundSize: '40px 40px',
        }}
      />

      <div className="absolute top-10 left-10 w-32 h-40 bg-emerald-800/20 rounded-2xl border border-emerald-700/30" />
      <div className="absolute bottom-20 right-10 w-48 h-32 bg-slate-600/40 rounded-2xl border border-slate-500/30" />
      <div className="absolute top-40 right-20 w-24 h-24 bg-blue-800/30 rounded-full blur-2xl" />

      {/* 지도 SDK 미가용 안내 — 실 지도를 못 불러왔음을 정직하게 알린다.
          가짜(실 좌표 아님) 경로선은 그리지 않는다 — 실 경로선은 Kakao 실지도(RouteMap)에서만 실 좌표로 그린다. */}
      <div className="absolute inset-x-0 top-3 z-20 flex justify-center px-4 pointer-events-none">
        <span className="rounded-full border border-slate-600 bg-slate-800/85 px-3 py-1 text-[11px] font-medium text-slate-300 backdrop-blur-sm">
          지도를 불러올 수 없어요
        </span>
      </div>

      {active && (
        <motion.div
          className="absolute top-[47%] left-[42%] -translate-x-1/2 -translate-y-1/2 z-20"
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ repeat: Infinity, duration: 2 }}
        >
          <div className="relative flex items-center justify-center">
            <div className="absolute w-10 h-10 bg-emerald-400 rounded-full animate-ping opacity-30" />
            <div className="relative w-8 h-8 rounded-full bg-slate-900 border-2 border-emerald-400 shadow-md flex items-center justify-center text-lg leading-none">
              🦉
            </div>
          </div>
        </motion.div>
      )}

      {/* POIs — x/y(퍼센트 좌표)가 있는 항목만 그린다. 실지도용 lat/lng 마커(x/y 없음)는 여기서 위치를 못 잡으므로
          가짜 위치(0%)로 찍지 않고 생략한다(지도 SDK 미가용 시 시설을 억지로 그리지 않음). */}
      {pois
        .filter((poi) => Number.isFinite(poi.x) && Number.isFinite(poi.y))
        .map((poi, idx) => (
          <motion.div
            key={`${poi.type}-${poi.x}-${poi.y}-${idx}`}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: idx * 0.1, type: 'spring' }}
            className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
            style={{ left: `${poi.x}%`, top: `${poi.y}%` }}
          >
            {getPOIIcon(poi.type)}
          </motion.div>
        ))}

      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-800 to-transparent pointer-events-none" />
    </div>
  );
}
