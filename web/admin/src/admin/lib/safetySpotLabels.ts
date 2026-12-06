import type { SafetySpotType } from '../types/safetySpotStatus';

const FACILITY_LABELS: Record<SafetySpotType, string> = {
  cctv: 'CCTV',
  lamp: '가로등',
  security_lamp: '보안등',
  emergency_bell: '안전비상벨',
  safehouse: '안심지킴이집',
  police: '치안시설',
  pedestrian_signal: '보행신호등',
  crime_prone_area: '우범지역',
};

export const FACILITY_TYPES: SafetySpotType[] = Object.keys(FACILITY_LABELS) as SafetySpotType[];

/** 이름표에 없는 종류(백엔드가 먼저 늘어난 경우)는 와이어 값을 그대로 보여 준다. */
export function safetySpotLabel(type: string): string {
  return FACILITY_LABELS[type as SafetySpotType] ?? type;
}
