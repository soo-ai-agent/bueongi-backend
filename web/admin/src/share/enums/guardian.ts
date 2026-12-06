export enum GuardianState {
  LOADING = 'loading',
  LIVE = 'live',
  STALE = 'stale',
  WAITING = 'waiting',
  EXPIRED = 'expired',
  ERROR = 'error',
}

/** 갱신이 끊겼을 때 띄울 배너 — 셋 중 하나만 보인다. */
export enum StaleBannerKind {
  ARRIVAL_LIKELY = 'arrival-likely',
  MISSED_ARRIVAL = 'missed-arrival',
  STALE = 'stale',
}
