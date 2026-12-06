export interface HourlyBucket {
  /** 버킷 시작 시각(epoch ms). 오래된→최신 24개. */
  hourStartMs: number;
  count: number;
}

export interface AdStats {
  /** 창 내 총 광고 호출(노출) 수. */
  total: number;
  /** 오늘(Asia/Seoul 자정 이후) 광고 호출 수. */
  today: number;
  /** placement별 호출 수 — 전면광고(interstitial)·네이티브(native). */
  byPlacement: { interstitial: number; native: number };
  /** 최근 24시간 시간대별 호출 추이(트래픽/추천통계와 같은 버킷). */
  hourlyTrend: HourlyBucket[];
}
