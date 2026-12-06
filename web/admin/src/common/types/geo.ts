/**
 * 앱 전역 공용 지오 타입. utils·components·features 어디서든 의존할 수 있는
 * 최하위 계층(types)에 둔다 — 상위 계층(features)이 이 타입을 소유하면
 * utils/components가 features를 역참조하게 되므로 여기로 승격했다.
 */

/** WGS84 좌표. 필드명은 백엔드/외부 API 와이어 계약과 동형이라 리네임 금지. */
export interface LatLng {
  lat: number;
  lng: number;
}
