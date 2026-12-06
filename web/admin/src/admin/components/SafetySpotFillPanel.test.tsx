import { describe, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { SafetySpotFillPanel } from './SafetySpotFillPanel';
import type { SafetySpotFillsView } from '../hooks/useSafetySpotFills';
import type { SafetySpotFillStatus } from '../types/safetySpotFill';
import { AdminResourceStatus } from '../enums/resourceStatus';
import { SafetySpotType } from '../enums/safetySpot';

const POLICE: SafetySpotFillStatus = {
  type: SafetySpotType.POLICE, label: '치안시설', enabled: true, nationwideOnly: true,
  fills: [
    {
      scope: 'nationwide', nextPage: 2, totalPages: 3, callCount: 1, receivedCount: 1000,
      savedCount: 995, completed: false, updatedAt: '2026-11-28T04:17:38.923870Z',
    },
  ],
};
const SAFEHOUSE: SafetySpotFillStatus = {
  type: SafetySpotType.SAFEHOUSE, label: '아동안전지킴이집', enabled: false, nationwideOnly: false, fills: [],
};

function view(overrides: Partial<SafetySpotFillsView> = {}): SafetySpotFillsView {
  return {
    statuses: [POLICE, SAFEHOUSE], status: AdminResourceStatus.READY, reload: vi.fn(),
    selected: POLICE, selectType: vi.fn(), scopeInput: '', setScopeInput: vi.fn(),
    maxCalls: 1, setMaxCalls: vi.fn(), restart: false, setRestart: vi.fn(),
    running: false, result: null, startFill: vi.fn(),
    ...overrides,
  };
}

describe('SafetySpotFillPanel', () => {
  it('종류와 범위마다 어디까지 받았는지 표로 그린다', () => {
    const html: string = renderToString(<SafetySpotFillPanel view={view()} />);

    expect(html).toContain('admin-fill-police-nationwide');
    expect(html).toContain('전국');
    expect(html).toContain('1 / 3쪽');
    expect(html).toContain('995');
    expect(html).toContain('받는 중');
    expect(html).toContain('admin-fill-safehouse-none');
    expect(html).toContain('인증키 없음');
  });

  it('인증키가 없는 종류를 고르면 안내를 띄우고 받기 버튼을 잠근다', () => {
    const html: string = renderToString(<SafetySpotFillPanel view={view({ selected: SAFEHOUSE })} />);

    expect(html).toContain('admin-fill-disabled');
    expect(html).toMatch(/data-testid="admin-fill-submit"[^>]*disabled/);
  });

  it('실행 결과와 실패 문구를 보여 준다', () => {
    const done: string = renderToString(
      <SafetySpotFillPanel
        view={view({
          result: {
            type: SafetySpotType.POLICE, scope: 'nationwide', calls: 2, received: 2000, saved: 1553,
            duplicated: 447, nextPage: 3, totalPages: 10, completed: false,
          },
        })}
      />,
    );
    expect(done).toContain('admin-fill-result');
    expect(done).toContain('1,553');
    expect(done).toContain('447');

    const failed: string = renderToString(<SafetySpotFillPanel view={view({ runError: '받지 못했어요' })} />);
    expect(failed).toContain('admin-fill-error');
    expect(failed).toContain('받지 못했어요');
  });

  it('목록이 오기 전에는 불러오는 중, 실패하면 실패 문구를 그린다', () => {
    const loading: string = renderToString(
      <SafetySpotFillPanel view={view({ statuses: [], status: AdminResourceStatus.LOADING, selected: null })} />,
    );
    expect(loading).toContain('admin-fill-loading');

    const failed: string = renderToString(
      <SafetySpotFillPanel view={view({ statuses: [], status: AdminResourceStatus.ERROR, selected: null, error: '현황 실패' })} />,
    );
    expect(failed).toContain('admin-fill-load-error');
    expect(failed).toContain('현황 실패');
  });
});
