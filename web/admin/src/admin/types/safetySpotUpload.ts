import type { SafetySpotType } from '../enums/safetySpot';

export interface SafetySpotUploadResult {
  type: SafetySpotType;
  /** 백엔드가 이 종류에 적용한 좌표계(wgs84·epsg5179·epsg5174 등). 표시용. */
  coordSystem: string;
  /** CSV에서 읽은 전체 행 수. */
  received: number;
  /** 실제 적재(저장)된 시설 수. */
  saved: number;
  /** 좌표 불량·주소전용(지오코딩 불가) 등으로 제외된 행 수. */
  skipped: number;
}
