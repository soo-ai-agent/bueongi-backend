/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { configDefaults } from 'vitest/config';
import path from 'path';
import fs from 'fs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';
import { clientEnvBuildGuard } from './src/common/utils/clientEnvBuildGuard';
import { CLIENT_ENV_ALLOWLIST } from './src/common/utils/clientEnv';

function figmaAssetResolver() {
  return {
    name: 'figma-asset-resolver',
    resolveId(id: string) {
      if (id.startsWith('figma:asset/')) {
        const filename: string = id.replace('figma:asset/', '');
        return path.resolve(__dirname, 'src/assets', filename);
      }
    },
  };
}

/**
 * 로컬 CDN 서버 — 형제 디렉터리 `../cdn`(파이프라인 산출 정적 JSON: CCTV/파출소/안심집/조명/
 * 비상벨/안심길 + manifest)을 dev/preview 서버의 `/cdn` 경로로 서빙한다.
 *
 * 배경: 운영에서는 이 데이터가 실제 CDN(VITE_CDN_BASE_URL)에 배포되지만, 로컬에서는 배포본이
 * 없어 안심시설 점수/마커가 폴백으로만 떴다. 같은 dev 서버가 정적 산출물을 동일 출처(same-origin)로
 * 서빙하면 VITE_CDN_BASE_URL=http://localhost:3619/cdn 로 실제 데이터가 화면에 표시된다.
 * 경로 탈출(../) 차단으로 cdn 디렉터리 밖 파일 접근을 막는다.
 */
function localCdnServer() {
  const CDN_ROOT: string = path.resolve(__dirname, '..', 'cdn');
  const serve = (req: any, res: any, next: any) => {
    const urlPath: string = decodeURIComponent((req.url ?? '').split('?')[0]);
    const target: string = path.resolve(CDN_ROOT, '.' + urlPath);
    // 경로 탈출 방지: 반드시 CDN_ROOT 하위여야 함.
    if (target !== CDN_ROOT && !target.startsWith(CDN_ROOT + path.sep)) {
      res.statusCode = 403;
      res.end('Forbidden');
      return;
    }
    fs.stat(target, (err, stat) => {
      if (err || !stat.isFile()) {
        next();
        return;
      }
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'no-cache');
      fs.createReadStream(target).pipe(res);
    });
  };
  return {
    name: 'local-cdn-server',
    configureServer(server: any) {
      server.middlewares.use('/cdn', serve);
    },
    configurePreviewServer(server: any) {
      server.middlewares.use('/cdn', serve);
    },
  };
}

/**
 * 멀티 페이지(MPA) 라우팅 — 관리자 앱(admin.html)과 보호자 뷰어(guardian.html)를 경로로 가른다.
 * `/` → `/admin` 302, `/admin`·`/admin/*` → admin.html, `/share/{token}`(단일 세그먼트, create 제외) → guardian.html.
 * `/share/create`·`/share/{token}/{location,...}`(API)는 건드리지 않아 server.proxy 가 그대로 백엔드로 넘긴다.
 * dev/preview 서버에만 적용되며, 운영은 nginx(deploy/nginx.default.conf.template)가 같은 규칙으로 서빙한다.
 * configureServer 훅에서 함수를 반환하지 않으므로 vite 내부 미들웨어(html 변환·proxy)보다 **먼저** 재작성된다.
 */
function mpaRouting() {
  // `/share/{token}` 단일 세그먼트인지(guardian 뷰어) — create 는 백엔드 API 라 제외한다.
  const isGuardianTokenPath = (urlPath: string): boolean => {
    const match: RegExpMatchArray | null = urlPath.match(/^\/share\/([^/]+)$/);
    return match !== null && match[1] !== 'create';
  };
  const rewrite = (req: any, res: any, next: any) => {
    const urlPath = (req.url ?? '').split('?')[0];
    if (urlPath === '/') {
      // 운영 nginx 와 같은 규칙 — 사용자 웹이 사라져 루트는 관리자 입구로 보낸다.
      res.statusCode = 302;
      res.setHeader('Location', '/admin');
      res.end();
      return;
    }
    if (urlPath === '/admin' || urlPath.startsWith('/admin/')) {
      req.url = '/admin.html';
    } else if (isGuardianTokenPath(urlPath)) {
      req.url = '/guardian.html';
    }
    next();
  };
  return {
    name: 'mpa-routing',
    configureServer(server: any) {
      server.middlewares.use(rewrite);
    },
    configurePreviewServer(server: any) {
      server.middlewares.use(rewrite);
    },
  };
}

// 테스트 모드에서 .env.local 의 실제 키가 import.meta.env 로 인라인되어 분기 테스트를 깨뜨리는 것을 막는다.
// 인라인과 같은 레이어(define)에서 클라이언트 키를 빈 문자열로 덮어 테스트 러너를 hermetic 하게 만든다
// (각 테스트가 stub 으로 주입). 목록은 clientEnv.ts 의 허용 목록과 같다.
const testEnvDefine = Object.fromEntries(
  CLIENT_ENV_ALLOWLIST.map((k) => [`import.meta.env.${k}`, '""']),
);

export default defineConfig(({ mode }) => ({
  // 클라이언트 번들에 노출될 수 있는 env는 'VITE_' 접두만(명시 고정). 가드와 짝을 이룬다.
  envPrefix: 'VITE_',
  ...(mode === 'test' ? { define: testEnvDefine } : {}),
  plugins: [
    clientEnvBuildGuard(),
    figmaAssetResolver(),
    localCdnServer(),
    // 관리자 앱을 별도 번들로 가르는 dev/preview 경로 라우팅(운영은 nginx가 동일 규칙).
    ...(mode !== 'test' ? [mpaRouting()] : []),
    // https dev 서버(자체서명). Kakao Local(dapi) 등 https 전용 API가 dev에서도 동작하게 한다.
    // 단위 테스트(vitest)는 dev 서버를 띄우지 않으므로 test 모드에선 제외한다.
    ...(mode !== 'test' ? [basicSsl()] : []),
    // The React and Tailwind plugins are both required for Make, even if
    // Tailwind is not being actively used – do not remove them
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      // Alias @ to the src directory
      '@': path.resolve(__dirname, './src'),
    },
  },

  // File types to support raw imports. Never add .css, .tsx, or .ts files to this.
  assetsInclude: ['**/*.svg', '**/*.csv'],

  // 멀티 엔트리 빌드 — 관리자 앱(admin.html)·보호자 뷰어(guardian.html)를 각각 독립 번들로 산출한다.
  build: {
    rollupOptions: {
      input: {
        admin: path.resolve(__dirname, 'admin.html'),
        guardian: path.resolve(__dirname, 'guardian.html'),
      },
    },
  },

  // 격리 포트 고정(3619). strictPort로 점유 시 임의 폴백 방지, host로 LAN/컨테이너 노출 허용.
  server: {
    port: 3619,
    strictPort: true,
    host: true,
    proxy: {
      '/api': 'http://localhost:8119',
      // 위치공유 API는 백엔드(8119)로 프록시한다 → https 페이지에서 same-origin 호출이라 mixed-content 없음.
      // 보호자 페이지 GET /share/{token} (하위 경로 없음)은 프론트 SPA 라우트이므로 프록시하지 않는다(정규식으로 API 경로만 매칭).
      '^/share/create': 'http://localhost:8119',
      '^/share/[^/]+/(location|end|watching|route)': 'http://localhost:8119',
    },
  },
  preview: {
    port: 3619,
    strictPort: true,
    host: true,
  },

  // 단위 테스트(vitest)는 src의 *.test.ts만 — Playwright E2E(tests/e2e)는 별 러너이므로 제외.
  test: {
    exclude: [...configDefaults.exclude, 'tests/e2e/**', '.claude/worktrees/**'],
  },
}));
