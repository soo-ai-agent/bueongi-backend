export enum GuardianState {
  LOADING = 'loading',
  LIVE = 'live',
  STALE = 'stale',
  WAITING = 'waiting',
  EXPIRED = 'expired',
  ERROR = 'error',
}

export enum StaleBannerKind {
  ARRIVAL_LIKELY = 'arrival-likely',
  MISSED_ARRIVAL = 'missed-arrival',
  STALE = 'stale',
}
