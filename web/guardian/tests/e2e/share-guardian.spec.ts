import { test, expect } from '@playwright/test';
import {
  createRealShare,
  mockShareLocationPolling,
  mockShareRoute,
  postRealShareLocation,
  ORIGIN_GANGNAM,
} from './support/helpers';

/**
 * GuardianShare 보호자 뷰어(F22·F23·F24·F25) 상태 머신 검증.
 * 보호자 상태 머신은 location 폴링 목(page.route)으로 결정론 구동, 세션 생성은 실백엔드.
 * (발신 측 공유는 길안내 바텀시트로 통합됨 — 옛 /share 페이지·미리보기 스펙 F20·F21은 제거.)
 */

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

    // waiting(좌표 없음)
    await expect(page.getByTestId('guardian-waiting')).toBeVisible({ timeout: 8000 });
    // live(좌표 신선) — 오버레이 없이 리센터 노출 + stale 아님
    await expect(page.getByTestId('guardian-recenter')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId('guardian-stale')).toHaveCount(0);
    // stale(30s 초과)
    await expect(page.getByTestId('guardian-stale')).toBeVisible({ timeout: 10_000 });
    // expired
    await expect(page.getByTestId('guardian-expired')).toBeVisible({ timeout: 10_000 });
  });
});

test.describe('GuardianShare — F23 stale 남은시간 정지', () => {
  test('F23: stale에서 guardian-remaining에 "마지막 갱신 기준" 병기', async ({ page }) => {
    test.setTimeout(45_000);
    await mockShareRoute(page, { expired: false, route: null });
    await mockShareLocationPolling(page, (i) => {
      // 첫 응답부터 40초 지난 위치 → 곧 stale로 강등.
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
    // 클릭 후에도 보호자 화면이 살아있다(크래시 없음). 카메라 불변 계측은 실 Kakao SDK 필요(X3).
    await expect(page.getByTestId('guardian-share')).toBeVisible();
  });
});

test.describe('GuardianShare — F25 시설 마커 패리티(조건부)', () => {
  test('F25: 실 Kakao SDK 필요 — MapMock 폴백이면 skip(사유)', async ({ page, request }) => {
    test.setTimeout(60_000);
    // 실 경로(마커 포함) 등록 후 보호자에서 마커 팝업 패리티를 보려면 실 Kakao 지도가 필요하다.
    const share = await createRealShare(request);
    await postRealShareLocation(request, share.token, share.ownerSecret, { lat: GLAT, lng: GLNG });
    await page.goto(`/share/${share.token}`);
    await expect(page.getByTestId('guardian-share')).toBeVisible();
    const mockMap = await page.getByTestId('map-mock').count();
    test.skip(
      mockMap > 0,
      'MapMock 폴백(VITE_KAKAO_JS_KEY 미주입/도메인 미등록) → data-poi 마커·poi-info-card 패리티 계측 불가. 사용자측 팝업은 map-marker-popup.spec.ts가 실 SDK 환경에서 커버.',
    );
    // 실 지도면 시설 마커 클릭 → poi-info-card 패리티(등록 경로에 마커가 있을 때).
    const marker = page.locator('[data-poi="cctv"], [data-poi="bell"]').first();
    await expect(marker).toBeVisible({ timeout: 15_000 });
    await marker.click();
    await expect(page.getByTestId('poi-info-card')).toBeVisible();
  });
});
