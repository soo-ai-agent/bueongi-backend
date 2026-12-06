/** 경로선 색 구분. 백엔드 경로 유형의 와이어 값과 같다. */
export enum RouteMapRouteType {
  SAFE = 'safe',
  FAST = 'fast',
  MAIN = 'main',
}

/** 지도에 표시하는 POI 종류. 백엔드 markers 응답의 type 필드와 동형. */
export enum RouteMapPoiType {
  CCTV = 'cctv',
  BELL = 'bell',
  STORE = 'store',
  POLICE = 'police',
  SAFEHOUSE = 'safehouse',
  LAMP = 'lamp',
  SECURITY_LAMP = 'security_lamp',
  PEDESTRIAN_SIGNAL = 'pedestrian_signal',
  START = 'start',
  END = 'end',
}

/** 안전 점수를 이루는 축. 백엔드 SafetyAxis 의 와이어 값과 동형. */
export enum SafetyAxisName {
  CCTV = 'cctv',
  LAMP = 'lamp',
  BELL = 'bell',
  SAFEHOUSE = 'safehouse',
  POLICE = 'police',
  SAFE_PATH = 'safePath',
}
