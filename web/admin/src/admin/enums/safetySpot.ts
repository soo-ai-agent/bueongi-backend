export enum SafetySpotType {
  CCTV = 'cctv',
  LAMP = 'lamp',
  SECURITY_LAMP = 'security_lamp',
  EMERGENCY_BELL = 'emergency_bell',
  SAFEHOUSE = 'safehouse',
  POLICE = 'police',
  PEDESTRIAN_SIGNAL = 'pedestrian_signal',
  CRIME_PRONE_AREA = 'crime_prone_area',
}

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
