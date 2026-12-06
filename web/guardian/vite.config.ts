import { defineConfig } from 'vite';
import { configDefaults } from 'vitest/config';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';
import { clientEnvBuildGuard } from './src/common/utils/clientEnvBuildGuard';
import { CLIENT_ENV_ALLOWLIST } from './src/common/utils/clientEnv';

/**
 * 보호자 뷰어 라우팅 - `/share/{token}`(단일 세그먼트, create 제외)을 guardian.html 로 보낸다.
 * `/share/create` 와 `/share/{token}/{location,...}`(API)는 건드리지 않아 server.proxy 가 백엔드로 넘긴다.
 * dev/preview 서버에만 적용되며, 운영은 nginx(deploy/nginx.default.conf.template)가 같은 규칙으로 서빙한다.
 * configureServer 훅에서 함수를 반환하지 않으므로 vite 내부 미들웨어(html 변환, proxy)보다 **먼저** 재작성된다.
 */
function guardianRouting() {
  const rewrite = (req: any, _res: any, next: any) => {
    const urlPath: string = (req.url ?? '').split('?')[0];
    const match: RegExpMatchArray | null = urlPath.match(/^\/share\/([^/]+)$/);
    if (match !== null && match[1] !== 'create') {
      req.url = '/guardian.html';
    }
    next();
  };
  return {
    name: 'guardian-routing',
    configureServer(server: any) {
      server.middlewares.use(rewrite);
    },
    configurePreviewServer(server: any) {
      server.middlewares.use(rewrite);
    },
  };
}

// 테스트 모드에서 .env.local 의 실제 키가 import.meta.env 로 인라인되어 분기 테스트를 깨뜨리는 것을 막는다.
const testEnvDefine = Object.fromEntries(
  CLIENT_ENV_ALLOWLIST.map((k) => [`import.meta.env.${k}`, '""']),
);

export default defineConfig(({ mode }) => ({
  // 클라이언트 번들에 노출될 수 있는 env 는 'VITE_' 접두만. 가드와 짝을 이룬다.
  envPrefix: 'VITE_',
  ...(mode === 'test' ? { define: testEnvDefine } : {}),
  plugins: [
    clientEnvBuildGuard(),
    ...(mode !== 'test' ? [guardianRouting()] : []),
    // https dev 서버(자체서명). 단위 테스트는 dev 서버를 띄우지 않으므로 test 모드에선 제외한다.
    ...(mode !== 'test' ? [basicSsl()] : []),
    react(),
    tailwindcss(),
  ],

  build: {
    rollupOptions: {
      input: 'guardian.html',
    },
  },

  // 관리자 dev 서버(3619)와 겹치지 않게 3620 을 쓴다.
  server: {
    port: 3620,
    strictPort: true,
    host: true,
    proxy: {
      '/api': 'http://localhost:8119',
      // 보호자 페이지 GET /share/{token}(하위 경로 없음)은 이 앱의 화면이라 프록시하지 않는다.
      '^/share/create': 'http://localhost:8119',
      '^/share/[^/]+/(location|end|watching|route)': 'http://localhost:8119',
    },
  },
  preview: {
    port: 3620,
    strictPort: true,
    host: true,
  },

  // 단위 테스트(vitest)는 src 의 *.test.ts 만 돈다. Playwright E2E(tests/e2e)는 별 러너다.
  test: {
    exclude: [...configDefaults.exclude, 'tests/e2e/**'],
  },
}));
