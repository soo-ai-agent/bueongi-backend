import { useShareTracking, type ShareTracking } from '../hooks/useShareTracking';
import { getShareLocation, getShareRoute } from '../services/shareSession';
import { ShareTrackingView } from '../components/ShareTrackingView';
import type { ReactElement } from 'react';

export function GuardianShare(): ReactElement {
  const screen: ShareTracking = useShareTracking(getShareLocation, getShareRoute);
  return <ShareTrackingView screen={screen} />;
}
