import { type APIRequestContext, type Page } from '@playwright/test';

/**
 * 보호자 뷰어 E2E 공용 헬퍼.
 *
 * 실행 전제(오케스트레이터 소유 dev 서버 재사용):
 *   E2E_USE_EXTERNAL_SERVER=1 E2E_BASE_URL=https://localhost:3620 npx playwright test
 *   백엔드 http://localhost:8119 (공유 세션 실데이터).
 */

/** 강남 회랑 기준 좌표. */
export const ORIGIN_GANGNAM = { latitude: 37.501, longitude: 127.039 };

export interface ShareLocationWire {
  lat?: number | null;
  lng?: number | null;
  updated_at?: string | null;
  expired?: boolean;
  remaining_meters?: number | null;
  remaining_seconds?: number | null;
}

/**
 * GET /share/{token}/location 을 콜백으로 목 주입한다(폴링마다 상태 전이 구동).
 * 콜백은 호출 회차(0-based)를 받아 응답 wire를 반환한다.
 */
export async function mockShareLocationPolling(
  page: Page,
  responder: (callIndex: number) => ShareLocationWire,
): Promise<() => number> {
  let calls = 0;
  await page.route('**/share/*/location', (route) => {
    if (route.request().method() !== 'GET') {
      return route.continue();
    }
    const body = responder(calls);
    calls += 1;
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  return () => calls;
}

/** GET /share/{token}/route 를 고정 응답으로 목 주입(경로 등록 전=route:null). */
export async function mockShareRoute(page: Page, body: unknown = { expired: false, route: null }): Promise<void> {
  await page.route('**/share/*/route', (route) => {
    if (route.request().method() !== 'GET') {
      return route.continue();
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
}

/** 실백엔드 공유 세션을 생성해 {token, ownerSecret, shareUrl} 반환(J3 실경로). */
export async function createRealShare(
  request: APIRequestContext,
  base = 'http://localhost:8119',
): Promise<{ token: string; ownerSecret: string; shareUrl: string; expiresAt: string }> {
  const res = await request.post(`${base}/share/create`, {
    headers: { 'Content-Type': 'application/json' },
    data: { expires_in_hours: 1 },
  });
  if (!res.ok()) {
    throw new Error(`share/create 실패: ${res.status()}`);
  }
  const p = (await res.json()) as Record<string, string>;
  return { token: p.token, ownerSecret: p.owner_secret, shareUrl: p.share_url, expiresAt: p.expires_at };
}

/** 실백엔드에 공유 위치를 POST 한다(보호자 폴링이 실좌표를 받도록). */
export async function postRealShareLocation(
  request: APIRequestContext,
  token: string,
  ownerSecret: string,
  loc: { lat: number; lng: number },
  base = 'http://localhost:8119',
): Promise<void> {
  const res = await request.post(`${base}/share/${token}/location`, {
    headers: { 'Content-Type': 'application/json' },
    data: { lat: loc.lat, lng: loc.lng, owner_secret: ownerSecret },
  });
  if (!res.ok()) {
    throw new Error(`share location POST 실패: ${res.status()}`);
  }
}
