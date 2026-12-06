import { afterEach, describe, expect, it, vi } from 'vitest';
import { getShareApiBaseUrl } from './env';

afterEach(() => vi.unstubAllGlobals());

describe('getShareApiBaseUrl (process.env 폴백)', () => {
  it('공유 서버 base URL 끝 슬래시를 정규화한다', () => {
    vi.stubGlobal('process', { env: { VITE_SHARE_API_BASE_URL: 'https://share.test///' } });
    expect(getShareApiBaseUrl()).toBe('https://share.test');
  });

  it('미설정은 undefined', () => {
    vi.stubGlobal('process', { env: {} });
    expect(getShareApiBaseUrl()).toBeUndefined();
  });
});
