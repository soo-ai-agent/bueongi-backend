/**
 * 경로 응답의 공용 와이어 타입. 백엔드 안심 라우팅 응답과 동형이라 필드 리네임 금지.
 * features/route 밖(utils/dataProvenance 등)에서도 쓰여 최하위 계층(types)에 둔다.
 */

/** 지도에 표시하는 POI 종류. 백엔드 markers 응답의 type 필드와 동형. */
export type RouteMapPoiType =
  | 'cctv'
  | 'bell'
  | 'store'
  | 'police'
  | 'safehouse'
  | 'lamp'
  | 'security_lamp'
  | 'pedestrian_signal'
  | 'start'
  | 'end';

/**
 * 경로 주변 POI(백엔드 markers 응답 동형). 서비스 파서(routeCompare 등)와 지도 컴포넌트가
 * 함께 쓰는 와이어 타입이라 여기(최하위 types)에 둔다 — 서비스가 UI 모듈을 참조하지 않게.
 */
export interface RouteMapPoi {
  type: RouteMapPoiType;
  /** MapMock 폴백용 화면 백분율 좌표 (0-100) */
  x: number;
  y: number;
  /** 실지도 투영용 실좌표. 둘 다 있을 때만 실제 지도에 마커로 표시된다. */
  lat?: number;
  lng?: number;
  /**
   * 아래 정보 필드는 백엔드 규격상 데이터 결측 시 null 로 직렬화된다(SafetySpotPoi).
   * `?` 는 프론트가 자체 생성하는 마커(출발/도착·MapMock)가 필드를 아예 안 싣는 경우다.
   */
  name?: string | null;
  /** CCTV 마커 표시용 설치목적구분(용도). 예: '생활방범'. */
  purpose?: string | null;
  /** CCTV 마커 표시용 카메라 대수. */
  cameraCount?: number | null;
  /** 소재지 주소(정보 카드 표시용). */
  address?: string | null;
  /** 전화번호(지구대·파출소 등 — 정보 카드에서 전화 연결). */
  phone?: string | null;
}

/** 안전 점수 근거(P0-4). 백엔드 SafetyBreakdown 동형 — "왜 이 점수인가"를 사용자에게 보여준다. */
export interface RouteScoreBreakdown {
  routeKm: number;
  cctvDensity: number;
  lampDensity: number;
  bellDensity: number;
  safehouseCount: number;
  policeCount: number;
  /** 안심귀갓길 겹침 비율(0~1). */
  safePathOverlap: number;
  /** 점수를 깎은 우범지역 수. */
  crimeProneAreaCount: number;
  /** 점수를 만든 축. 예: ['cctv','lamp','bell','safehouse','police']. */
  scoredAxes: SafetyAxisName[];
  /** 주변에 자료가 없어 계산에서 뺀 축. "조명 자료가 없어 …" 문장의 근거다. */
  unscoredAxes: SafetyAxisName[];
  /** scoredAxes 가 가진 가중치 합(0~1). 1.0 이면 모든 축으로 쟀다는 뜻이다. */
  axisCoverage: number;
}

/** 안전 점수를 이루는 축. 백엔드 SafetyAxis 의 와이어 값과 동형. */
export type SafetyAxisName =
  | 'cctv'
  | 'lamp'
  | 'bell'
  | 'safehouse'
  | 'police'
  | 'safePath';

/**
 * 데이터 출처/기준일(P0-1·P0-3). 실데이터(safe-compare) 응답에만 존재 —
 * 부재(=폴백/예시 경로)를 프론트가 '예시 데이터' 배지로 구분한다.
 */
export interface RouteProvenance {
  /** 'live' — 실 공공데이터 기반. */
  kind: string;
  /** 시설 데이터 기준일 "YYYY.MM". 백엔드 규격상 미상이면 null 로 직렬화된다. */
  basedOn: string | null;
  /** 원천 표기(예: "공공데이터포털·서울 열린데이터광장"). */
  origin: string;
}
