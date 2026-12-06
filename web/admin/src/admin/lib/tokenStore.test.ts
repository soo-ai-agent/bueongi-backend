import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import type { TokenStore } from './tokenStore';

const STORAGE_KEY: string = 'bueongi_admin_tokens';

interface MemoryStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
  _map: Map<string, string>;
}

function memoryStorage(): MemoryStorage {
  const map: Map<string, string> = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
    _map: map,
  };
}

/** 새로고침 = 모듈이 다시 평가되는 것. 저장소는 그대로 두고 tokenStore 만 새로 읽어들인다. */
async function reloadPage(): Promise<TokenStore> {
  vi.resetModules();
  const module: typeof import('./tokenStore') = await import('./tokenStore');
  return module.tokenStore;
}

let storage: MemoryStorage;

beforeEach(() => {
  storage = memoryStorage();
  vi.stubGlobal('sessionStorage', storage);
});

afterEach(() => vi.unstubAllGlobals());

describe('tokenStore — 새로고침 세션 유지', () => {
  it('로그인 후 새로고침해도 토큰이 남아 있다', async () => {
    const before: TokenStore = await reloadPage();
    before.set({ accessToken: 'acc', refreshToken: 'ref' });

    const after: TokenStore = await reloadPage();
    expect(after.isAuthenticated()).toBe(true);
    expect(after.getAccessToken()).toBe('acc');
    expect(after.getRefreshToken()).toBe('ref');
  });

  it('재발급으로 갱신된 토큰쌍이 새로고침 뒤에도 유지된다', async () => {
    const before: TokenStore = await reloadPage();
    before.set({ accessToken: 'acc', refreshToken: 'ref' });
    before.set({ accessToken: 'acc2', refreshToken: 'ref2' });

    const after: TokenStore = await reloadPage();
    expect(after.getAccessToken()).toBe('acc2');
    expect(after.getRefreshToken()).toBe('ref2');
  });

  it('localStorage 에는 쓰지 않는다(탭을 닫으면 사라져야 한다)', async () => {
    const local: MemoryStorage = memoryStorage();
    vi.stubGlobal('localStorage', local);
    const store: TokenStore = await reloadPage();
    store.set({ accessToken: 'acc', refreshToken: 'ref' });

    expect(local._map.size).toBe(0);
    expect(storage.getItem(STORAGE_KEY)).not.toBeNull();
  });
});

describe('tokenStore — clear 는 저장소까지 비운다', () => {
  it('로그아웃·401 후에는 sessionStorage 가 비고 새로고침해도 미인증', async () => {
    const before: TokenStore = await reloadPage();
    before.set({ accessToken: 'acc', refreshToken: 'ref' });
    before.clear();

    expect(before.isAuthenticated()).toBe(false);
    expect(storage.getItem(STORAGE_KEY)).toBeNull();

    const after: TokenStore = await reloadPage();
    expect(after.isAuthenticated()).toBe(false);
    expect(after.getAccessToken()).toBeNull();
  });
});

describe('tokenStore — 세션 만료 알림', () => {
  it('expire 는 토큰을 비우고 구독자에게 알린다', async () => {
    const store: TokenStore = await reloadPage();
    store.set({ accessToken: 'acc', refreshToken: 'ref' });
    const listener: Mock = vi.fn();
    store.onExpired(listener);

    store.expire();

    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.isAuthenticated()).toBe(false);
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('clear(수동 로그아웃)는 구독자에게 알리지 않는다', async () => {
    const store: TokenStore = await reloadPage();
    const listener: Mock = vi.fn();
    store.onExpired(listener);

    store.clear();

    expect(listener).not.toHaveBeenCalled();
  });

  it('구독을 해제하면 더는 알림을 받지 않는다', async () => {
    const store: TokenStore = await reloadPage();
    const listener: Mock = vi.fn();
    const unsubscribe: () => void = store.onExpired(listener);

    unsubscribe();
    store.expire();

    expect(listener).not.toHaveBeenCalled();
  });
});

describe('tokenStore — 저장소 값이 온전하지 않을 때', () => {
  it('손상된 JSON 은 세션 없음으로 다룬다', async () => {
    storage.setItem(STORAGE_KEY, '{not json');
    const store: TokenStore = await reloadPage();
    expect(store.isAuthenticated()).toBe(false);
  });

  it('토큰 한쪽만 있는 값도 세션 없음', async () => {
    storage.setItem(STORAGE_KEY, JSON.stringify({ accessToken: 'acc' }));
    const store: TokenStore = await reloadPage();
    expect(store.isAuthenticated()).toBe(false);
  });

  it('sessionStorage 를 못 쓰면 메모리로만 동작한다', async () => {
    vi.stubGlobal('sessionStorage', undefined);
    const before: TokenStore = await reloadPage();
    before.set({ accessToken: 'acc', refreshToken: 'ref' });
    expect(before.getAccessToken()).toBe('acc');

    const after: TokenStore = await reloadPage();
    expect(after.isAuthenticated()).toBe(false);
  });
});
