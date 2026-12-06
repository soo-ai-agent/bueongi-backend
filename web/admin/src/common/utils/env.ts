import { ClientEnvKey } from './clientEnv';

function readEnv(key: ClientEnvKey): string | undefined {
  const fromMeta: string | undefined = import.meta.env[key];
  if (typeof fromMeta === 'string' && fromMeta.length > 0) {
    return fromMeta;
  }

  const fromProc: string | undefined = typeof process !== 'undefined' ? process.env[key] : undefined;
  if (typeof fromProc === 'string' && fromProc.length > 0) {
    return fromProc;
  }

  return undefined;
}

export function getShareApiBaseUrl(): string | undefined {
  const raw: string | undefined = readEnv(ClientEnvKey.SHARE_API_BASE_URL);
  if (!raw) {
    return undefined;
  }
  return raw.replace(/\/+$/, '');
}
