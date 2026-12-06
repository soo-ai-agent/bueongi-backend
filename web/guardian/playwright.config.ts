import { defineConfig, devices } from '@playwright/test';

// dev 서버는 https(자체서명, @vitejs/plugin-basic-ssl) → 기본 URL도 https + 인증서 오류 무시.
const defaultBaseURL = 'https://localhost:3620';
const baseURL = process.env.E2E_BASE_URL ?? defaultBaseURL;
const useExternalServer = process.env.E2E_USE_EXTERNAL_SERVER === '1';

/**
 * Playwright E2E 설정 — 안심귀가(bueongi) 프론트엔드.
 *
 * 단계 ②(맥 로컬): 풀플로우 1개 + 캡처. CI/게이트/대시보드는 별 단계(③④⑤).
 * - 단위 테스트(vitest, src/**)와 디렉터리(tests/e2e) 분리 → 충돌 없음.
 * - 모바일 앱 형태이므로 iPhone 13 viewport(390x844)로 에뮬레이션하되,
 *   이번엔 chromium만 설치 → browserName을 chromium으로 고정(webkit 미설치).
 */
export default defineConfig({
  testDir: 'tests/e2e',

  // 영상·trace 산출물 저장 경로(실행마다 정리됨 → stale 없음).
  outputDir: 'test-results',

  // 로컬은 재시도 0(flake를 숨기지 않음), CI는 ③단계에서 2회.
  retries: process.env.CI ? 2 : 0,
  fullyParallel: true,
  // CI에서 test.only 누락 방지(로컬 무영향).
  forbidOnly: !!process.env.CI,
  // ③: 시각회귀 baseline은 mac(-darwin)만 커밋됨. CI(ubuntu)는 linux baseline이 없어
  // toHaveScreenshot이 무조건 실패하므로, CI에선 스냅샷 비교를 건너뛴다(기능 플로우·가드는 그대로 게이트).
  // 로컬(mac)은 darwin baseline과 계속 비교. linux baseline 생성은 후속(④ 이후) 검토.
  ignoreSnapshots: !!process.env.CI,

  reporter: [
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['list'],
  ],

  use: {
    baseURL,
    // 자체서명 dev 인증서 허용(https dev 전환에 따른 필수 설정).
    ignoreHTTPSErrors: true,
    // 실패 시 자동 캡처(기본 정책). 통과 시엔 무동작 → 디스크 절약.
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'on-first-retry',
  },

  projects: [
    {
      name: 'chromium',
      // iPhone 13 모바일 viewport/터치/UA 유지 + 브라우저만 chromium으로 고정.
      use: { ...devices['iPhone 13'], browserName: 'chromium' },
    },
  ],

  // 기본은 Vite dev server를 직접 띄워 실제 브라우저 플로우를 검증한다.
  // 포트 listen이 금지된 샌드박스/원격 환경은 E2E_USE_EXTERNAL_SERVER=1로
  // 이미 떠 있는 서버(E2E_BASE_URL, 기본 :3620)에 붙거나 --list만 수행한다.
  ...(useExternalServer
    ? {}
    : {
        webServer: {
          command: 'npm run dev',
          // 사용자 웹 제거 후 `/` 는 404 다 — 살아 있는 번들로 준비 여부를 본다.
          url: `${defaultBaseURL}/guardian.html`,
          ignoreHTTPSErrors: true,
          reuseExistingServer: !process.env.CI,
          timeout: 60_000,
        },
      }),
});
