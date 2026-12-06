import { defineConfig } from 'vite';
import { configDefaults } from 'vitest/config';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';
import { clientEnvBuildGuard } from './src/common/utils/clientEnvBuildGuard';
import { CLIENT_ENV_ALLOWLIST } from './src/common/utils/clientEnv';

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

const testEnvDefine = Object.fromEntries(
  CLIENT_ENV_ALLOWLIST.map((k) => [`import.meta.env.${k}`, '""']),
);

export default defineConfig(({ mode }) => ({
  envPrefix: 'VITE_',
  ...(mode === 'test' ? { define: testEnvDefine } : {}),
  plugins: [
    clientEnvBuildGuard(),
    ...(mode !== 'test' ? [guardianRouting()] : []),
    ...(mode !== 'test' ? [basicSsl()] : []),
    react(),
    tailwindcss(),
  ],

  build: {
    rollupOptions: {
      input: 'guardian.html',
    },
  },

  server: {
    port: 3620,
    strictPort: true,
    host: true,
    proxy: {
      '/api': 'http://localhost:8119',
      '^/share/create': 'http://localhost:8119',
      '^/share/[^/]+/(location|end|watching|route)': 'http://localhost:8119',
    },
  },
  preview: {
    port: 3620,
    strictPort: true,
    host: true,
  },

  test: {
    exclude: [...configDefaults.exclude, 'tests/e2e/**'],
  },
}));
