import { defineConfig } from 'vite';
import path from 'path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';

/**
 * 아티팩트(단일 HTML 데모) 전용 빌드 — 사용자 앱(index.html)만, JS 1청크 + 자산(wasm 포함) 데이터 URI 인라인.
 * 로컬 개발/배포 빌드(vite.config.ts)와 무관하며 dist-artifact/ 로만 산출한다.
 */
export default defineConfig({
  plugins: [tailwindcss(), react()],
  build: {
    outDir: 'dist-artifact',
    assetsInlineLimit: 100_000_000,
    rollupOptions: {
      input: path.resolve(__dirname, 'index.html'),
      output: { inlineDynamicImports: true },
    },
  },
});
