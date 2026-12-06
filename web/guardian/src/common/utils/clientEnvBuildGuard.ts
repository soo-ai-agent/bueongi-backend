import { loadEnv, type Plugin } from 'vite';
import { assertClientEnvSafe } from './clientEnv';
import type { ConfigEnv, UserConfig } from 'vite';

export function clientEnvBuildGuard(cwd: string = process.cwd()): Plugin {
  return {
    name: 'client-env-build-guard',
    config(_config: UserConfig, { mode }: ConfigEnv) {
      const injected: string[] = Object.keys(loadEnv(mode, cwd, 'VITE_'));
      if (injected.length === 0) {
        return;
      }
      assertClientEnvSafe(injected);
    },
  };
}
