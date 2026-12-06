export type SafetySpotType =
  | 'cctv'
  /** 가로등 — 간선도로 조명. 보안등과 원천이 달라 따로 센다. */
  | 'lamp'
  /** 보안등 — 골목 방범 조명. */
  | 'security_lamp'
  | 'emergency_bell'
  | 'safehouse'
  | 'police'
  | 'pedestrian_signal'
  /** 우범지역 — 안심시설이 아니라 안전 점수를 깎는 값이다. */
  | 'crime_prone_area';

export interface SafetySpotStatus {
  type: SafetySpotType;
  /** 현재 적재 건수(0이면 데이터 없음 신호). */
  loadedCount: number;
  /** 마지막 라이브 갱신 시각(epoch ms). 없으면 null("갱신 이력 없음"). */
  lastRefreshAtMs: number | null;
  /** 마지막 교체 건수. 갱신 이력이 없으면 lastRefreshAtMs 와 함께 null. */
  lastRefreshCount: number | null;
  /** loadedCount 중 파일(CDN·업로드) 출처의 수. */
  fileCount: number;
  /** loadedCount 중 외부 API 지역 수집 출처의 수. fileCount 와 더하면 loadedCount 다. */
  apiCount: number;
}
