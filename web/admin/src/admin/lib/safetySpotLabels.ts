import { SafetySpotType } from '../enums/safetySpot';

const FACILITY_LABELS: Record<SafetySpotType, string> = {
  [SafetySpotType.CCTV]: 'CCTV',
  [SafetySpotType.LAMP]: '가로등',
  [SafetySpotType.SECURITY_LAMP]: '보안등',
  [SafetySpotType.EMERGENCY_BELL]: '안전비상벨',
  [SafetySpotType.SAFEHOUSE]: '안심지킴이집',
  [SafetySpotType.POLICE]: '치안시설',
  [SafetySpotType.PEDESTRIAN_SIGNAL]: '보행신호등',
  [SafetySpotType.CRIME_PRONE_AREA]: '우범지역',
};

export const FACILITY_TYPES: SafetySpotType[] = Object.values(SafetySpotType);

export function isKnownSafetySpotType(type: string): type is SafetySpotType {
  return FACILITY_TYPES.some((known) => known === type);
}

/** 이름표에 없는 종류(백엔드가 먼저 늘어난 경우)는 와이어 값을 그대로 보여 준다. */
export function safetySpotLabel(type: string): string {
  return isKnownSafetySpotType(type) ? FACILITY_LABELS[type] : type;
}
