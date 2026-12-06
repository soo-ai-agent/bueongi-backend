import { type APIRequestContext, type Page } from '@playwright/test';

export const ORIGIN_GANGNAM = { latitude: 37.501, longitude: 127.039 };

export interface ShareLocationWire {
  lat?: number | null;
  lng?: number | null;
  updated_at?: string | null;
  expired?: boolean;
  remaining_meters?: number | null;
  remaining_seconds?: number | null;
}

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

export async function mockShareRoute(page: Page, body: unknown = { expired: false, route: null }): Promise<void> {
  await page.route('**/share/*/route', (route) => {
    if (route.request().method() !== 'GET') {
      return route.continue();
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
}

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
