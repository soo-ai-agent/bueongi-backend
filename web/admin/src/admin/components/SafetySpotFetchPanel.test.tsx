import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { SafetySpotFetchPanel } from './SafetySpotFetchPanel';
import type { SafetySpotFetchStatus } from '../types/safetySpotFetch';

describe('SafetySpotFetchPanel', () => {
  it('종류별 성공·실패 횟수와 마지막 호출 정보를 표로 그린다', () => {
    const fetches: SafetySpotFetchStatus[] = [
      {
        type: 'security_lamp', successCount: 12, failureCount: 1,
        lastAtMs: 1720000000000, lastScope: '3860000', lastReceivedCount: 120,
      },
      {
        type: 'police', successCount: 1, failureCount: 0,
        lastAtMs: 1720000000000, lastScope: 'nationwide', lastReceivedCount: null,
      },
    ];

    const html: string = renderToString(<SafetySpotFetchPanel status="ready" fetches={fetches} />);

    expect(html).toContain('admin-fetch-security_lamp');
    expect(html).toContain('보안등');
    expect(html).toContain('전국');
    expect(html).toContain('—');
  });

  it('호출이 없으면 재시작 시 초기화 안내를 보여 준다', () => {
    const html: string = renderToString(<SafetySpotFetchPanel status="ready" fetches={[]} />);

    expect(html).toContain('admin-fetch-empty');
    expect(html).toContain('재시작');
  });
});
