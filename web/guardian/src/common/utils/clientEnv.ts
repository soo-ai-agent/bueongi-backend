export enum ClientEnvKey {
  KAKAO_JS_KEY = 'VITE_KAKAO_JS_KEY',
  SHARE_API_BASE_URL = 'VITE_SHARE_API_BASE_URL',
}

export const CLIENT_ENV_ALLOWLIST: string[] = Object.values(ClientEnvKey);

export const SERVER_ONLY_ENV_PATTERNS: readonly RegExp[] = [
  /REST_API_KEY$/i,
  /CLIENT_SECRET$/i,
  /(^|_)SECRET($|_)/i,
  /PRIVATE_KEY$/i,
  /SERVICE_ACCOUNT/i,
  /REFRESH_TOKEN$/i,
  /ADMIN_KEY$/i,
];

export function isServerOnlyEnvName(name: string): boolean {
  return SERVER_ONLY_ENV_PATTERNS.some((pattern) => pattern.test(name));
}

export function isClientEnvAllowed(name: string): name is ClientEnvKey {
  if (isServerOnlyEnvName(name)) {
    return false;
  }
  return CLIENT_ENV_ALLOWLIST.includes(name);
}

export function assertClientEnvSafe(names: readonly string[]): void {
  const serverOnly: string[] = names.filter(isServerOnlyEnvName);
  if (serverOnly.length > 0) {
    throw new Error(
      `server-side credential이 클라이언트 번들에 노출될 수 있습니다(금지): ${serverOnly.join(', ')}`,
    );
  }
  const notAllowed: string[] = names.filter((name) => !CLIENT_ENV_ALLOWLIST.includes(name));
  if (notAllowed.length > 0) {
    throw new Error(
      `허용 목록(CLIENT_ENV_ALLOWLIST)에 없는 클라이언트 env 키: ${notAllowed.join(', ')}`,
    );
  }
}
