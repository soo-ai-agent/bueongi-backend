import { isRecord } from '../../common/utils/isRecord';

/**
 * 관리자 인증 토큰 저장소 — 메모리 보관 + **sessionStorage 미러**(localStorage 금지).
 *
 * 새로고침(F5)에도 관리자 세션이 유지돼야 하므로 브라우저 저장소에 둔다. localStorage 는 탭을 닫아도
 * 남아 XSS 로 탈취될 때 노출 창이 무한정 길어진다. sessionStorage 는 탭 단위이고 탭을 닫으면 사라져
 * "새로고침 유지"를 만족하면서 노출을 그 탭의 수명으로 가둔다.
 * 로그아웃·401(재발급까지 실패)에서 호출되는 clear() 가 메모리와 저장소를 함께 비운다.
 * 저장소를 못 쓰는 브라우저(사생활 보호 모드 등)에서는 메모리만으로 동작한다(새로고침 시 재로그인).
 */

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
    // 일부 브라우저는 접근 자체가 SecurityError 를 던진다.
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
    // 손상된 값은 세션 없음으로 다룬다(로그인 화면으로 보내는 편이 안전).
    return null;
  }
}

function writeStoredTokens(pair: AdminTokenPair): void {
  const store: Storage | null = sessionStore();
  if (store === null) {
    return;
  }
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(pair));
  } catch {
    // 저장 실패는 메모리 세션을 막지 않는다(새로고침 시 재로그인).
  }
}

function removeStoredTokens(): void {
  const store: Storage | null = sessionStore();
  if (store === null) {
    return;
  }
  try {
    store.removeItem(STORAGE_KEY);
  } catch {
    // 삭제 실패해도 메모리는 비워졌다.
  }
}

let tokens: AdminTokenPair | null = readStoredTokens();
/** 세션 만료 구독자 — 관리자 프레임(자동 로그아웃) 하나만 구독한다. */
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
  /** 세션 만료(401 + 재발급 실패)로 비울 때 — 로그아웃과 달리 구독자에게 알려 자동 로그아웃시킨다. */
  expire(): void {
    tokenStore.clear();
    expiredListener?.();
  },
  /** 만료 알림 구독. 해제 함수를 돌려준다(useEffect cleanup 용). */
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
