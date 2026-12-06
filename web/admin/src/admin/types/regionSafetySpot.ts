import type { LatLng } from '../../common/types/geo';

/** GET /api/admin/safety-spot-status/regions 응답 한 행 — 자치단체 하나의 종류별 적재 건수. */
export interface RegionSafetySpotRow {
  /** 자치단체 코드. 지역을 모르는 지점은 'unknown' 한 줄로 모인다. */
  code: string;
  /** 원천 기관명이 시도를 밝히지 않은 자치단체가 있어 빈 문자열이 온다. */
  sido: string;
  /** 이름표에 없는 코드는 코드 문자열이 그대로 온다. */
  name: string;
  /** 종류 키는 와이어 값(cctv·lamp·security_lamp…). 0인 종류는 키가 없다. */
  counts: Record<string, number>;
  total: number;
  /** total 중 파일(CDN·업로드) 출처의 수. */
  fileCount: number;
  /** total 중 외부 API 지역 수집 출처의 수. */
  apiCount: number;
  /** 쓸 수 있는 좌표가 한 점도 없는 지역은 서버가 null 을 보낸다(키는 항상 온다). */
  center: LatLng | null;
}

/** GET .../regions/{code}/spots 의 시설 한 점. */
export interface RegionSafetySpot {
  /** 와이어 값(cctv·lamp…) 그대로 — 백엔드가 종류를 늘려도 화면에서 조용히 사라지지 않게 한다. */
  type: string;
  lat: number;
  lng: number;
  /** 원천이 이름을 안 주는 시설(가로등·보안등)은 API 경계에서 빈 문자열로 정규화한다. */
  name: string;
}

/** 자치단체 한 곳의 시설 지점 목록. total > returned 면 서버가 잘라서 보낸 것이다. */
export interface RegionSafetySpots {
  code: string;
  name: string;
  sido: string;
  /** 자르기 전 전체 건수. */
  total: number;
  /** 실제로 받은 개수. */
  returned: number;
  spots: RegionSafetySpot[];
}
