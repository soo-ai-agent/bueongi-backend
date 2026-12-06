export interface ShareStatus {
  /** 현재 활성 위치공유 세션 수(0이면 활성 없음). */
  activeSessions: number;
}

/**
 * 현재 이동 중(활성)인 위치공유 세션 1건 — 서버 ActiveShareView 와 1:1(관리자 응답은 camelCase 계약).
 * lat/lng·updatedAtMs는 아직 위치를 못 받았을 수 있어 null 허용.
 */
export interface ActiveShareSession {
  /** 보호자 화면 조회용 읽기 토큰(공유 링크 식별자). */
  token: string;
  /** 보호자 화면 링크(절대 URL). */
  shareUrl: string;
  /** 마지막 수신 위도(미수신이면 null). */
  lat: number | null;
  /** 마지막 수신 경도(미수신이면 null). */
  lng: number | null;
  /** 마지막 위치 갱신 시각(epoch ms, 미수신이면 null). */
  updatedAtMs: number | null;
  ttlSeconds: number;
  viewerActive: boolean;
}

/** GET /api/admin/share-sessions 응답 — 서버 ShareSessionsResponse 와 1:1. */
export interface ShareSessionsResponse {
  sessions: ActiveShareSession[];
}
