import { useShareTracking, type ShareTrackingScreen } from '../hooks/useShareTracking';
import { getShareLocation, getShareRoute } from '../services/shareSession';
import { ShareTrackingView } from '../components/ShareTrackingView';
import type { ReactElement } from 'react';

/**
 * 보호자 위치 공유 지도 페이지.
 *
 * 설계 기준:
 * - 로그인 없이 공유 URL(/share/{token})만으로 접근.
 * - 5초마다 GET /share/{token}/location 폴링, 탭/페이지 종료(언마운트) 시 중단.
 * - 상태 머신: loading → live | waiting | expired | error. 위치 미수신/만료에도 깨진 지도 대신 안내.
 * - 보호자 등록/페어링/푸시 없음.
 *
 * 조회는 공유 서버(VITE_SHARE_API_BASE_URL)로 나가며 이 조회가 '보호자 시청'으로 집계된다.
 * 관리자 미리보기는 자기 훅으로 관리자 오리진을 부르고, 겉모습만 [ShareTrackingView] 를 함께 쓴다.
 */
export function GuardianShare(): ReactElement {
  const screen: ShareTrackingScreen = useShareTracking(getShareLocation, getShareRoute);
  return <ShareTrackingView screen={screen} />;
}
