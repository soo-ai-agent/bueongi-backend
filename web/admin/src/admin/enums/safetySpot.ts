/** 안심시설 종류 — 백엔드 SafetySpotType 의 와이어 값과 같다. */
export enum SafetySpotType {
  CCTV = 'cctv',
  /** 가로등 — 간선도로 조명. 보안등과 원천이 달라 따로 센다. */
  LAMP = 'lamp',
  /** 보안등 — 골목 방범 조명. */
  SECURITY_LAMP = 'security_lamp',
  EMERGENCY_BELL = 'emergency_bell',
  SAFEHOUSE = 'safehouse',
  POLICE = 'police',
  PEDESTRIAN_SIGNAL = 'pedestrian_signal',
  /** 우범지역 — 안심시설이 아니라 안전 점수를 깎는 값이다. */
  CRIME_PRONE_AREA = 'crime_prone_area',
}

/** 시설 1종의 데이터 건강도 — empty(0건, 위험) / stale(오래됨, 경고) / ok. */
export enum SafetySpotHealth {
  EMPTY = 'empty',
  STALE = 'stale',
  OK = 'ok',
}

export enum UploadStatus {
  IDLE = 'idle',
  UPLOADING = 'uploading',
  SUCCESS = 'success',
  ERROR = 'error',
}
