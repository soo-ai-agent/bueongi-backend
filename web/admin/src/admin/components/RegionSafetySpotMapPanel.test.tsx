import { describe, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { RegionSafetySpotMapPanel } from './RegionSafetySpotMapPanel';
import { RegionMapMessages, RegionMapStatus } from '../enums/regionMap';
import { regionMapLevel, type DrawnDistrict, type DrawnSido } from '../lib/regionSafetySpotMap';
import type { RegionSafetySpotMapView } from '../hooks/useRegionSafetySpotMap';
import type { RegionSafetySpot } from '../types/regionSafetySpot';
import { AdminResourceStatus } from '../enums/resourceStatus';

function district(code: string, name: string, count: number): DrawnDistrict {
  return { code, name, sido: '서울특별시', path: 'M0,0L1,0L1,1Z', count, hasData: count > 0, selected: false };
}

function drawnSido(sido: string, count: number): DrawnSido {
  return { sido, path: 'M0,0L1,0L1,1Z', count, hasData: count > 0 };
}

function view(over: Partial<RegionSafetySpotMapView> = {}): RegionSafetySpotMapView {
  const sido: string = over.sido ?? '';
  const selectedCode: string = over.selectedCode ?? '';
  return {
    status: RegionMapStatus.READY,
    level: regionMapLevel(sido, selectedCode),
    sido,
    sidos: [drawnSido('서울특별시', 120), drawnSido('경기도', 0)],
    districts: [district('11440', '마포구', 120), district('11110', '종로구', 0)],
    viewBox: { x: 126, y: -40, width: 2, height: 2 },
    type: '',
    setType: vi.fn(),
    typeOptions: ['cctv', 'lamp'],
    emptyNames: ['종로구'],
    unmapped: '',
    selectedCode,
    selectedName: '',
    selectedRegionCodes: [],
    selectedMissingFromTable: false,
    notOnMap: false,
    selectSido: vi.fn(),
    selectDistrict: vi.fn(),
    selectRegion: vi.fn(),
    clearSelection: vi.fn(),
    clearSido: vi.fn(),
    spots: { code: '', name: '', sido: '', total: 0, returned: 0, spots: [] },
    spotMarks: [],
    spotRadius: 0.01,
    spotsStatus: AdminResourceStatus.READY,
    legend: [],
    truncation: '',
    reloadSpots: vi.fn(),
    ...over,
  };
}

function spot(type: string): RegionSafetySpot {
  return { type, lat: 37.5, lng: 127.0, name: '○○사거리' };
}

describe('지역 지도 패널 3상태', () => {
  it('경계 자료를 못 받으면 깨진 지도 대신 이유를 말한다', () => {
    const html: string = renderToString(<RegionSafetySpotMapPanel map={view({ status: RegionMapStatus.UNAVAILABLE })} />);

    expect(html).toContain('admin-region-map-unavailable');
    expect(html).toContain(RegionMapMessages.SHAPES_FAILED_TITLE);
  });

  it('지도를 준비하는 동안 로딩을 보여준다', () => {
    const html: string = renderToString(<RegionSafetySpotMapPanel map={view({ status: RegionMapStatus.LOADING })} />);

    expect(html).toContain('admin-region-map-loading');
  });
});

describe('데이터 유무', () => {
  it('전국에서는 시도 단위로 데이터 유무를 표시해 그린다', () => {
    const html: string = renderToString(<RegionSafetySpotMapPanel map={view()} />);

    expect(html).toMatch(/admin-region-map-sido-서울특별시"[^>]*data-has-data="true"/);
    expect(html).toMatch(/admin-region-map-sido-경기도"[^>]*data-has-data="false"/);
    expect(html).not.toContain('admin-region-map-district-11440');
  });

  it('시도 안에서는 시군구마다 데이터 유무를 표시해 그린다', () => {
    const html: string = renderToString(<RegionSafetySpotMapPanel map={view({ sido: '서울특별시' })} />);

    expect(html).toMatch(/admin-region-map-district-11440"[^>]*data-has-data="true"/);
    expect(html).toMatch(/admin-region-map-district-11110"[^>]*data-has-data="false"/);
  });

  it('있는 곳·없는 곳 수와 없는 지역 이름을 적는다', () => {
    const html: string = renderToString(<RegionSafetySpotMapPanel map={view({ emptyNames: ['경기도'] })} />);

    expect(html).toContain('admin-region-map-coverage');
    expect(html).toContain('admin-region-map-empty-list');
    // SSR 이 JSX 식 사이에 주석을 끼워 넣어 문장을 통째로 비교할 수 없다.
    expect(html).toMatch(/데이터 없는.*시도.*경기도/);
  });

  it('지도에 못 그린 지역이 있으면 표에만 있다고 알린다', () => {
    const html: string = renderToString(
      <RegionSafetySpotMapPanel map={view({ unmapped: '지도 경계에 없는 지역 4곳은 아래 표에만 있어요.' })} />,
    );

    expect(html).toContain('admin-region-map-unmapped');
  });

  it('표에서 고른 지역이 지도에 없으면 그 사실을 알린다', () => {
    const html: string = renderToString(<RegionSafetySpotMapPanel map={view({ notOnMap: true })} />);

    expect(html).toContain('admin-region-map-not-on-map');
  });

  it('시설 종류를 고를 수 있다', () => {
    const html: string = renderToString(<RegionSafetySpotMapPanel map={view()} />);

    expect(html).toContain('admin-region-map-type');
    expect(html).toContain('가로등');
  });
});

describe('고른 지역 상세', () => {
  it('상세를 불러오는 중이면 로딩을 덮는다', () => {
    const html: string = renderToString(
      <RegionSafetySpotMapPanel map={view({ selectedCode: '11440', spotsStatus: AdminResourceStatus.LOADING })} />,
    );

    expect(html).toContain('admin-region-map-spots-loading');
  });

  it('상세가 실패하면 사유와 재시도 버튼을 준다', () => {
    const html: string = renderToString(
      <RegionSafetySpotMapPanel
        map={view({ selectedCode: '11440', spotsStatus: AdminResourceStatus.ERROR, spotsError: '서버가 아파요' })}
      />,
    );

    expect(html).toContain('admin-region-map-spots-error');
    expect(html).toContain('admin-region-map-spots-retry');
    expect(html).toContain('서버가 아파요');
  });

  it('시설이 0건인 지역은 빈 상태로 알린다', () => {
    const html: string = renderToString(
      <RegionSafetySpotMapPanel map={view({ selectedCode: '11440' })} />,
    );

    expect(html).toContain('admin-region-map-spots-empty');
  });

  it('자른 응답이면 몇 개 중 몇 개인지 화면에 적는다', () => {
    const html: string = renderToString(
      <RegionSafetySpotMapPanel
        map={view({
          selectedCode: '11440',
          spots: { code: '11440', name: '마포구', sido: '서울특별시', total: 5231, returned: 2000,
            spots: [spot('cctv')] },
          truncation: '5,231개 중 2,000개만 지도에 표시했어요.',
        })}
      />,
    );

    expect(html).toContain('admin-region-map-truncated');
    expect(html).toContain('5,231개 중 2,000개');
  });

  it('종류 범례와 선택 해제를 노출한다', () => {
    const html: string = renderToString(
      <RegionSafetySpotMapPanel
        map={view({
          selectedCode: '11440',
          selectedName: '마포구',
          spots: { code: '11440', name: '마포구', sido: '서울특별시', total: 1, returned: 1,
            spots: [spot('cctv')] },
          legend: [{ type: 'cctv', label: 'CCTV', color: '#34d399', count: 1 }],
        })}
      />,
    );

    expect(html).toContain('admin-region-map-legend');
    expect(html).toContain('CCTV');
    expect(html).toContain('admin-region-map-clear');
    expect(html).toContain('마포구');
  });

  it('고른 지역이 필터에 걸려 표에 없으면 그 사실을 알린다', () => {
    const html: string = renderToString(
      <RegionSafetySpotMapPanel
        map={view({ selectedCode: '11440', selectedMissingFromTable: true })} />,
    );

    expect(html).toContain('admin-region-map-out-of-filter');
  });
});

describe('돌아가는 길(전국 → 시도 → 시설 점)', () => {
  it('전국에서는 시도 안내를 하고 올라갈 곳이 없다', () => {
    const html: string = renderToString(<RegionSafetySpotMapPanel map={view()} />);

    expect(html).toContain(RegionMapMessages.SIDO_HINT);
    expect(html).not.toContain('admin-region-map-up-nation');
    expect(html).not.toContain('admin-region-map-up-sido');
  });

  it('시도 안에서는 시군구 안내와 전국으로 돌아갈 길을 준다', () => {
    const html: string = renderToString(<RegionSafetySpotMapPanel map={view({ sido: '서울특별시' })} />);

    expect(html).toContain(RegionMapMessages.DISTRICT_HINT);
    expect(html).toContain('admin-region-map-up-nation');
    expect(html).toContain('서울특별시');
    // 아직 시군구를 안 골랐으니 시도는 현재 위치라 누를 곳이 아니다.
    expect(html).not.toContain('admin-region-map-up-sido');
  });

  it('시설 점 단계에서는 시도로도 전국으로도 돌아갈 수 있다', () => {
    const html: string = renderToString(
      <RegionSafetySpotMapPanel
        map={view({ sido: '서울특별시', selectedCode: '11440', selectedName: '마포구' })} />,
    );

    expect(html).toContain('admin-region-map-breadcrumb');
    expect(html).toContain('admin-region-map-up-nation');
    expect(html).toContain('admin-region-map-up-sido');
    expect(html).toContain('마포구');
  });
});
