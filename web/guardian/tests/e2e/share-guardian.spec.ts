import { test, expect } from '@playwright/test';
import {
  createRealShare,
  mockShareLocationPolling,
  mockShareRoute,
  postRealShareLocation,
  ORIGIN_GANGNAM,
} from './support/helpers';

const GLAT = ORIGIN_GANGNAM.latitude;
const GLNG = ORIGIN_GANGNAM.longitude;

test.describe('GuardianShare — F22 상태 전이(loading→waiting→live→stale→expired)', () => {
  test('F22: 폴링 목으로 waiting→live→stale→expired 전이', async ({ page }) => {
    test.setTimeout(60_000);
    await mockShareRoute(page, { expired: false, route: null });
    await mockShareLocationPolling(page, (i) => {
      if (i === 0) {
        return { lat: null, lng: null, updated_at: null, expired: false };
      }
      if (i === 1) {
        return {
          lat: GLAT,
          lng: GLNG,
          updated_at: new Date().toISOString(),
          expired: false,
          remaining_meters: 500,
          remaining_seconds: 300,
        };
      }
      if (i === 2) {
        return {
          lat: GLAT,
          lng: GLNG,
          updated_at: new Date(Date.now() - 40_000).toISOString(),
          expired: false,
          remaining_meters: 500,
          remaining_seconds: 300,
        };
      }
      return { lat: null, lng: null, updated_at: null, expired: true };
    });
    await page.goto('/share/f22token');

    await expect(page.getByTestId('guardian-waiting')).toBeVisible({ timeout: 8000 });
    await expect(page.getByTestId('guardian-recenter')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('guardian-stale')).toHaveCount(0);
    await expect(page.getByTestId('guardian-stale')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('guardian-expired')).toBeVisible({ timeout: 10_000 });
  });
});

test.describe('GuardianShare — F23 stale 남은시간 정지', () => {
  test('F23: stale에서 guardian-remaining에 "마지막 갱신 기준" 병기', async ({ page }) => {
    test.setTimeout(45_000);
    await mockShareRoute(page, { expired: false, route: null });
    await mockShareLocationPolling(page, (i) => {
      if (i === 0) {
        return {
          lat: GLAT,
          lng: GLNG,
          updated_at: new Date().toISOString(),
          expired: false,
          remaining_meters: 500,
          remaining_seconds: 300,
        };
      }
      return {
        lat: GLAT,
        lng: GLNG,
        updated_at: new Date(Date.now() - 40_000).toISOString(),
        expired: false,
        remaining_meters: 500,
        remaining_seconds: 300,
      };
    });
    await page.goto('/share/f23token');
    await expect(page.getByTestId('guardian-stale')).toBeVisible({ timeout: 12_000 });
    await expect(page.getByTestId('guardian-remaining')).toContainText('마지막 갱신 기준');
  });
});

test.describe('GuardianShare — F24 리센터', () => {
  test('F24: live 상태에서 guardian-recenter 노출·클릭(스냅백 계측은 실 SDK 필요→여기선 기능 스모크)', async ({
    page,
  }) => {
    test.setTimeout(45_000);
    await mockShareRoute(page, { expired: false, route: null });
    await mockShareLocationPolling(page, () => ({
      lat: GLAT,
      lng: GLNG,
      updated_at: new Date().toISOString(),
      expired: false,
      remaining_meters: 500,
      remaining_seconds: 300,
    }));
    await page.goto('/share/f24token');
    const recenter = page.getByTestId('guardian-recenter');
    await expect(recenter).toBeVisible({ timeout: 10_000 });
    await recenter.click();
    await expect(page.getByTestId('guardian-share')).toBeVisible();
  });
});

test.describe('GuardianShare — F25 시설 마커 패리티(조건부)', () => {
  test('F25: 실 Kakao SDK 필요 — MapMock 폴백이면 skip(사유)', async ({ page, request }) => {
    test.setTimeout(60_000);
    const share = await createRealShare(request);
    await postRealShareLocation(request, share.token, share.ownerSecret, { lat: GLAT, lng: GLNG });
    await page.goto(`/share/${share.token}`);
    await expect(page.getByTestId('guardian-share')).toBeVisible();
    const mockMap = await page.getByTestId('map-mock').count();
    test.skip(
      mockMap > 0,
      'MapMock 폴백(VITE_KAKAO_JS_KEY 미주입/도메인 미등록) → data-poi 마커·poi-info-card 패리티 계측 불가. 사용자측 팝업은 map-marker-popup.spec.ts가 실 SDK 환경에서 커버.',
    );
    const marker = page.locator('[data-poi="cctv"], [data-poi="bell"]').first();
    await expect(marker).toBeVisible({ timeout: 15_000 });
    await marker.click();
    await expect(page.getByTestId('poi-info-card')).toBeVisible();
  });
});
