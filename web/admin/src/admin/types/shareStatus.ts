export interface ShareStatus {
  activeSessions: number;
}

export interface ActiveShareSession {
  token: string;
  shareUrl: string;
  lat: number | null;
  lng: number | null;
  updatedAtMs: number | null;
  ttlSeconds: number;
  viewerActive: boolean;
}

export interface ShareSessionsResponse {
  sessions: ActiveShareSession[];
}
