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

function localCdnServer() {
  const CDN_ROOT: string = path.resolve(__dirname, '..', 'cdn');
  const serve = (req: any, res: any, next: any) => {
    const urlPath: string = decodeURIComponent((req.url ?? '').split('?')[0]);
    const target: string = path.resolve(CDN_ROOT, '.' + urlPath);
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

function adminRouting() {
  const rewrite = (req: any, res: any, next: any) => {
    const urlPath = (req.url ?? '').split('?')[0];
    if (urlPath === '/') {
      res.statusCode = 302;
      res.setHeader('Location', '/admin');
      res.end();
      return;
    }
    if (urlPath === '/admin' || urlPath.startsWith('/admin/')) {
      req.url = '/admin.html';
    }
    next();
  };
  return {
    name: 'admin-routing',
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
    figmaAssetResolver(),
    localCdnServer(),
    ...(mode !== 'test' ? [adminRouting()] : []),
    ...(mode !== 'test' ? [basicSsl()] : []),
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },

  assetsInclude: ['**/*.svg', '**/*.csv'],

  build: {
    rollupOptions: {
      input: {
        admin: path.resolve(__dirname, 'admin.html'),
      },
    },
  },

  server: {
    port: 3619,
    strictPort: true,
    host: true,
    proxy: {
      '/api': 'http://localhost:8119',
    },
  },
  preview: {
    port: 3619,
    strictPort: true,
    host: true,
  },

  test: {
    exclude: [...configDefaults.exclude, '.claude/worktrees/**'],
  },
}));
