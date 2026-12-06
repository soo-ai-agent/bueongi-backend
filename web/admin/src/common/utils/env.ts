/**
 * 빌드 시 주입되는 환경변수 접근 단일 창구.
 *
 * import.meta.env가 없는 런타임(SSR/일부 테스트)에서는 process.env로 폴백한다.
 */

import type { ClientEnvKey } from './clientEnv';

// 클라이언트 번들 주입 허용 키의 단일 출처는 clientEnv.ts(CLIENT_ENV_ALLOWLIST).
// 여기서 별도 union을 두지 않고 거기서 파생해 드리프트를 막는다.
type EnvKey = ClientEnvKey;

function readEnv(key: EnvKey): string | undefined {
  // import.meta.env 우선(Vite 정적 주입), 없으면 process.env(테스트/Node).
  const metaEnv: Record<string, string | undefined> | undefined =
    typeof import.meta !== 'undefined'
      ? // 번들러 밖(노드 테스트)에서는 import.meta.env 가 없다.
        (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      : undefined;
  const fromMeta: string | undefined = metaEnv?.[key];
  if (typeof fromMeta === 'string' && fromMeta.length > 0) {
    return fromMeta;
  }

  const proc: Record<string, string | undefined> | undefined =
    // 브라우저에는 process.env 가 없다.
    typeof process !== 'undefined'
      ? (process as { env?: Record<string, string | undefined> }).env
      : undefined;
  const fromProc: string | undefined = proc?.[key];
  if (typeof fromProc === 'string' && fromProc.length > 0) {
    return fromProc;
  }

  return undefined;
}

/** 위치 공유 서버 base URL. 미설정이면 공유 조회는 정적 폴백으로 동작. */
export function getShareApiBaseUrl(): string | undefined {
  const raw: string | undefined = readEnv('VITE_SHARE_API_BASE_URL');
  if (!raw) {
    return undefined;
  }
  return raw.replace(/\/+$/, '');
}
