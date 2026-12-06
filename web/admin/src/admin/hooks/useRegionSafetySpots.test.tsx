import { describe, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { useRegionSafetySpots, type RegionSafetySpotsState } from './useRegionSafetySpots';

interface LoaderCalls {
  reloadCalls: string[];
  count: number;
}

const loaders: LoaderCalls = vi.hoisted((): LoaderCalls => ({ reloadCalls: [], count: 0 }));

vi.mock('./useAdminResource', () => ({
  useAdminResource: (_load: unknown, initial: unknown) => {
    const index: number = loaders.count;
    loaders.count += 1;
    return {
      data: initial,
      status: 'ready',
      reload: () => loaders.reloadCalls.push(`loader-${index}`),
    };
  },
}));

function renderView(): RegionSafetySpotsState {
  let captured: RegionSafetySpotsState | null = null;
  function Probe(): null {
    captured = useRegionSafetySpots();
    return null;
  }
  renderToString(<Probe />);
  if (captured === null) {
    throw new Error('훅이 실행되지 않았다');
  }
  return captured;
}

describe('지역별 시설 화면 조립', () => {
  it('새로고침 한 번에 표와 지도(고른 지역 시설)를 함께 다시 부른다', () => {
    const view: RegionSafetySpotsState = renderView();

    view.reload();

    expect(loaders.reloadCalls).toEqual(['loader-0', 'loader-1']);
  });

  it('지도와 표가 같은 선택을 공유한다', () => {
    const view: RegionSafetySpotsState = renderView();

    expect(view.map.selectedCode).toBe('');
    expect(typeof view.map.selectRegion).toBe('function');
  });
});
