import { afterEach, describe, expect, it, vi } from 'vitest';

/** 인메모리 localStorage 목(테스트 격리용). */
interface MemoryStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
  _map: Map<string, string>;
}

function memoryStorage(): MemoryStorage {
  const map: Map<string, string> = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k), _map: map
  };
}

/** 모듈 내부 memoize(cached)를 초기화한 새 getClientId를 얻는다. */
async function freshGetClientId(): Promise<() => string> {
  vi.resetModules();
  const mod: typeof import('./clientId') = await import('./clientId');
  return mod.getClientId;
}

describe('getClientId — 익명 사용자수 관측용(비PII)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('최초 1회 생성해 localStorage에 영속한다', async () => {
    const storage: MemoryStorage = memoryStorage();
    vi.stubGlobal('localStorage', storage);
    const getClientId: () => string = await freshGetClientId();
    const id: string = getClientId();
    expect(id).toBeTruthy();
    expect(storage._map.get('bueongi_client_id')).toBe(id);
  });

  it('재호출 시 같은 값을 돌려준다(메모이즈·영속)', async () => {
    vi.stubGlobal('localStorage', memoryStorage());
    const getClientId: () => string = await freshGetClientId();
    expect(getClientId()).toBe(getClientId());
  });

  it('저장된 값이 있으면 그대로 재사용한다', async () => {
    const storage: MemoryStorage = memoryStorage();
    storage.setItem('bueongi_client_id', 'existing-id');
    vi.stubGlobal('localStorage', storage);
    const getClientId: () => string = await freshGetClientId();
    expect(getClientId()).toBe('existing-id');
  });

  it('localStorage 불가(사생활 모드)면 크래시 없이 폴백값을 돌려준다', async () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => {},
    });
    const getClientId: () => string = await freshGetClientId();
    const id: string = getClientId();
    expect(id).toBeTruthy();
    // 폴백값도 세션(모듈 로드) 내에서는 안정적이다.
    expect(getClientId()).toBe(id);
  });
});
