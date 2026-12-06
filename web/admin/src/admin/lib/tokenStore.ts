import { isRecord } from '../../common/utils/isRecord';

export interface AdminTokenPair {
  accessToken: string;
  refreshToken: string;
}

const STORAGE_KEY: string = 'bueongi_admin_tokens';

function sessionStore(): Storage | null {
  try {
    if (typeof sessionStorage === 'undefined') {
      return null;
    }
    return sessionStorage;
  } catch {
    return null;
  }
}

function readStoredTokens(): AdminTokenPair | null {
  const store: Storage | null = sessionStore();
  if (store === null) {
    return null;
  }
  try {
    const raw: string | null = store.getItem(STORAGE_KEY);
    if (raw === null) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || typeof parsed.accessToken !== 'string' || typeof parsed.refreshToken !== 'string') {
      return null;
    }
    return { accessToken: parsed.accessToken, refreshToken: parsed.refreshToken };
  } catch {
    return null;
  }
}

function writeStoredTokens(pair: AdminTokenPair): void {
  const store: Storage | null = sessionStore();
  if (store === null) {
    return;
  }
  ignoreStorageFailure(() => store.setItem(STORAGE_KEY, JSON.stringify(pair)));
}

function removeStoredTokens(): void {
  const store: Storage | null = sessionStore();
  if (store === null) {
    return;
  }
  ignoreStorageFailure(() => store.removeItem(STORAGE_KEY));
}

function ignoreStorageFailure(useStorage: () => void): void {
  try {
    useStorage();
  } catch {
    return;
  }
}

let tokens: AdminTokenPair | null = readStoredTokens();
let expiredListener: (() => void) | null = null;

export interface TokenStore {
  getAccessToken(): string | null;
  getRefreshToken(): string | null;
  set(pair: AdminTokenPair): void;
  clear(): void;
  expire(): void;
  onExpired(listener: () => void): () => void;
  isAuthenticated(): boolean;
}

export const tokenStore: TokenStore = {
  getAccessToken(): string | null {
    return tokens?.accessToken ?? null;
  },
  getRefreshToken(): string | null {
    return tokens?.refreshToken ?? null;
  },
  set(pair: AdminTokenPair): void {
    tokens = { accessToken: pair.accessToken, refreshToken: pair.refreshToken };
    writeStoredTokens(tokens);
  },
  clear(): void {
    tokens = null;
    removeStoredTokens();
  },
  expire(): void {
    tokenStore.clear();
    expiredListener?.();
  },
  onExpired(listener: () => void): () => void {
    expiredListener = listener;
    return () => {
      if (expiredListener === listener) {
        expiredListener = null;
      }
    };
  },
  isAuthenticated(): boolean {
    return tokens !== null;
  },
};
