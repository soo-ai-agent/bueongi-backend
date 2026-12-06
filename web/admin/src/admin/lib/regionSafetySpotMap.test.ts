import { describe, expect, it } from 'vitest';
import {
  districtCodeOf, districtPath, drawDistricts, drawSidos, emptyDistrictNames, emptySidoNames,
  groupRegionsByDistrict, mergeRegionSpots, projectedY, regionMapLevel, spotLegend, spotMarks,
  truncationNotice, unmappedNotice, viewBoxOf
} from './regionSafetySpotMap';
import { RegionMapLevel } from '../enums/regionMap';
import type { KoreaDistrict, KoreaDistrictMap } from '../types/koreaDistrict';
import type { RegionSafetySpot, RegionSafetySpotRow, RegionSafetySpots } from '../types/regionSafetySpot';
import type { DrawDistrictOptions, DrawnDistrict, DrawnSido, MapViewBox, RegionMapLegendItem, SpotMark } from './regionSafetySpotMap';

function row(over: Partial<RegionSafetySpotRow>): RegionSafetySpotRow {
  return {
    code: '3130000', sido: '서울특별시', name: '마포구', counts: { cctv: 100 }, total: 100,
    fileCount: 100, apiCount: 0, center: { lat: 37.56, lng: 126.9 }, ...over
  };
}

function spot(over: Partial<RegionSafetySpot>): RegionSafetySpot {
  return { type: 'cctv', lat: 37.5, lng: 127.0, name: '○○사거리', ...over };
}

/** 경도·위도 한 칸짜리 네모 시군구. */
function square(code: string, sido: string, name: string, lng: number, lat: number): KoreaDistrict {
  const ring: number[][] = [[lng, lat], [lng + 1, lat], [lng + 1, lat + 1], [lng, lat + 1], [lng, lat]];
  return { code, sido, name, polygons: [[ring]] };
}

const MAPO: KoreaDistrict = square('11440', '서울특별시', '마포구', 126, 37);
const JONGNO: KoreaDistrict = square('11110', '서울특별시', '종로구', 127, 37);
const SUWON: KoreaDistrict = square('41110', '경기도', '수원시', 127, 36);
const DISTRICT_MAP: KoreaDistrictMap = {
  districts: [MAPO, JONGNO, SUWON],
  aliases: { '3130000': '11440', '41111': '41110' },
};
const DISTRICT_CODES: Set<string> = new Set(['11440', '11110', '41110']);
const NO_PATHS: Map<string, string> = new Map();

describe('서버 지역 코드 → 지도 시군구', () => {
  it('7자리 개방자치단체코드는 대응표로 잇는다', () => {
    expect(districtCodeOf(DISTRICT_MAP, DISTRICT_CODES, '3130000')).toBe('11440');
  });

  it('구 단위 코드는 대응표로 시 하나에 잇는다', () => {
    expect(districtCodeOf(DISTRICT_MAP, DISTRICT_CODES, '41111')).toBe('41110');
  });

  it('지도 코드와 같은 5자리 코드는 그대로 쓴다', () => {
    expect(districtCodeOf(DISTRICT_MAP, DISTRICT_CODES, '11110')).toBe('11110');
  });

  it('지도에 없는 코드(지역 미상 등)는 빈 문자열이다', () => {
    expect(districtCodeOf(DISTRICT_MAP, DISTRICT_CODES, 'unknown')).toBe('');
  });
});

describe('시군구별로 모으기', () => {
  it('7자리·5자리 두 행이 같은 시군구로 모인다', () => {
    const grouped: Map<string, RegionSafetySpotRow[]> = groupRegionsByDistrict(DISTRICT_MAP, [row({ code: '3130000' }), row({ code: '11440' })]);

    expect(grouped.get('11440')?.length).toBe(2);
  });

  it('지도에 없는 행은 빈 문자열 칸에 모인다(표에는 그대로 남는다)', () => {
    const grouped: Map<string, RegionSafetySpotRow[]> = groupRegionsByDistrict(DISTRICT_MAP, [row({ code: 'unknown' })]);

    expect(grouped.get('')?.length).toBe(1);
  });
});

describe('그릴 시군구', () => {
  const grouped: Map<string, RegionSafetySpotRow[]> = groupRegionsByDistrict(DISTRICT_MAP, [
    row({ code: '3130000', counts: { cctv: 3 }, total: 3 }),
    row({ code: '41111', sido: '경기도', counts: { lamp: 5 }, total: 5 }),
  ]);
  const everything: DrawDistrictOptions = { type: '', sido: '', selectedCode: '' };

  it('서버 행이 없는 시군구도 데이터 없음으로 그린다', () => {
    const drawn: DrawnDistrict[] = drawDistricts(DISTRICT_MAP.districts, NO_PATHS, grouped, everything);

    expect(drawn.map((district) => [district.name, district.hasData])).toEqual([
      ['마포구', true], ['종로구', false], ['수원시', true],
    ]);
  });

  it('여러 행이 모인 시군구는 건수를 합친다', () => {
    const twoRows: Map<string, RegionSafetySpotRow[]> = groupRegionsByDistrict(DISTRICT_MAP, [row({ code: '3130000' }), row({ code: '11440', total: 7 })]);
    const drawn: DrawnDistrict[] = drawDistricts(DISTRICT_MAP.districts, NO_PATHS, twoRows, everything);

    expect(drawn[0].count).toBe(107);
  });

  it('종류를 고르면 그 종류만으로 데이터 유무를 가린다', () => {
    const drawn: DrawnDistrict[] = drawDistricts(DISTRICT_MAP.districts, NO_PATHS, grouped, { ...everything, type: 'lamp' });

    expect(drawn.map((district) => [district.name, district.hasData])).toEqual([
      ['마포구', false], ['종로구', false], ['수원시', true],
    ]);
  });

  it('시도를 고르면 그 시도의 시군구만 그린다', () => {
    const drawn: DrawnDistrict[] = drawDistricts(DISTRICT_MAP.districts, NO_PATHS, grouped, { ...everything, sido: '경기도' });

    expect(drawn.map((district) => district.name)).toEqual(['수원시']);
  });

  it('고른 시군구를 표시한다', () => {
    const drawn: DrawnDistrict[] = drawDistricts(DISTRICT_MAP.districts, NO_PATHS, grouped, {
      type: '', sido: '서울특별시', selectedCode: '11110',
    });

    expect(drawn.map((district) => district.selected)).toEqual([false, true]);
  });

  it('데이터 없는 시군구 이름만 모은다', () => {
    const drawn: DrawnDistrict[] = drawDistricts(DISTRICT_MAP.districts, NO_PATHS, grouped, everything);

    expect(emptyDistrictNames(drawn)).toEqual(['종로구']);
  });
});

describe('그릴 시도(전국 단계)', () => {
  const grouped: Map<string, RegionSafetySpotRow[]> = groupRegionsByDistrict(DISTRICT_MAP, [row({})]);

  it('시군구를 시도 단위로 모아 건수를 합치고, 큰 도시부터 세운다', () => {
    const paths: Map<string, string> = new Map([['11440', 'M1Z'], ['11110', 'M2Z'], ['41110', 'M3Z']]);
    const drawn: DrawnSido[] = drawSidos(DISTRICT_MAP.districts, paths, grouped, '');

    expect(drawn.map((sido) => sido.sido)).toEqual(['서울특별시', '경기도']);
    expect(drawn[0].count).toBe(100);
    expect(drawn[0].path).toBe('M1ZM2Z');
    expect(drawn[0].hasData).toBe(true);
    expect(drawn[1].hasData).toBe(false);
  });

  it('데이터 없는 시도 이름만 모은다', () => {
    const drawn: DrawnSido[] = drawSidos(DISTRICT_MAP.districts, NO_PATHS, grouped, '');

    expect(emptySidoNames(drawn)).toEqual(['경기도']);
  });

  it('종류를 고르면 그 종류만으로 데이터 유무를 가린다', () => {
    const drawn: DrawnSido[] = drawSidos(DISTRICT_MAP.districts, NO_PATHS, grouped, 'lamp');

    expect(drawn.map((sido) => sido.hasData)).toEqual([false, false]);
  });
});

describe('지도에 못 그린 행 안내', () => {
  it('지역 수와 시설 수를 함께 말한다', () => {
    const notice: string = unmappedNotice(
      [row({ code: 'unknown', total: 29961 }), row({ code: '3560000', total: 1401 })], '',
    );

    expect(notice).toContain('지역 2곳');
    expect(notice).toContain('시설 31,362개');
  });

  it('고른 종류가 없는 행은 세지 않는다', () => {
    expect(unmappedNotice([row({ code: 'unknown', counts: { lamp: 5 }, total: 5 })], 'cctv')).toBe('');
  });
});

describe('그리기 좌표', () => {
  it('북쪽일수록 화면 위(y 가 작다)에 놓인다', () => {
    expect(projectedY(38)).toBeLessThan(projectedY(35));
  });

  it('고리마다 이동으로 시작해 닫는다', () => {
    const path: string = districtPath(MAPO);

    expect(path.startsWith('M126.000,')).toBe(true);
    expect(path.endsWith('Z')).toBe(true);
    expect(path.match(/L/g)?.length).toBe(4);
  });

  it('보이는 영역은 모든 시군구를 담고 여백을 둔다', () => {
    const box: MapViewBox = viewBoxOf([MAPO, SUWON]);

    expect(box.x).toBeLessThan(126);
    expect(box.x + box.width).toBeGreaterThan(128);
    expect(box.y).toBeLessThan(projectedY(38));
    expect(box.y + box.height).toBeGreaterThan(projectedY(36));
  });
});

describe('시설 지점 합치기', () => {
  function part(total: number, spots: RegionSafetySpot[]): RegionSafetySpots {
    return { code: 'x', name: 'x', sido: 'x', total, returned: spots.length, spots };
  }

  it('한 시군구로 이어지는 지역들의 지점과 건수를 합친다', () => {
    const merged: RegionSafetySpots = mergeRegionSpots(MAPO, [part(10, [spot({})]), part(5, [spot({ type: 'lamp' })])]);

    expect(merged.code).toBe('11440');
    expect(merged.total).toBe(15);
    expect(merged.returned).toBe(2);
    expect(merged.spots.length).toBe(2);
  });

  it('같은 좌표·종류가 겹쳐 와도 점마다 다른 key 를 준다', () => {
    const marks: SpotMark[] = spotMarks([spot({}), spot({})], '');

    expect(marks[0].key).not.toBe(marks[1].key);
  });

  it('종류를 고르면 그 종류의 점만 찍는다', () => {
    const marks: SpotMark[] = spotMarks([spot({ type: 'cctv' }), spot({ type: 'lamp' })], 'cctv');

    expect(marks.length).toBe(1);
  });
});

describe('지도 단계', () => {
  it('아무것도 안 고르면 전국이다', () => {
    expect(regionMapLevel('', '')).toBe(RegionMapLevel.SIDOS);
  });

  it('시도만 고르면 그 안의 시군구다', () => {
    expect(regionMapLevel('서울특별시', '')).toBe(RegionMapLevel.DISTRICTS);
  });

  it('시군구까지 고르면 시설 점이다', () => {
    expect(regionMapLevel('서울특별시', '11440')).toBe(RegionMapLevel.SPOTS);
  });
});

describe('자르기 표시', () => {
  it('전체보다 적게 받았으면 몇 개 중 몇 개인지 말한다', () => {
    expect(truncationNotice(5231, 2000)).toBe('5,231개 중 2,000개만 지도에 표시했어요.');
  });

  it('다 받았으면 아무 말도 하지 않는다', () => {
    expect(truncationNotice(120, 120)).toBe('');
  });
});

describe('범례', () => {
  it('실제로 찍힌 종류만 많은 순으로 세운다', () => {
    const legend: RegionMapLegendItem[] = spotLegend([
      spot({ type: 'cctv' }), spot({ type: 'cctv' }), spot({ type: 'police' })
    ], '');

    expect(legend.map((item) => item.type)).toEqual(['cctv', 'police']);
    expect(legend[0].count).toBe(2);
    expect(legend[0].label).toBe('CCTV');
  });

  it('종류를 고르면 그 종류만 세운다(점과 같은 기준)', () => {
    const legend: RegionMapLegendItem[] = spotLegend([spot({ type: 'cctv' }), spot({ type: 'police' })], 'police');

    expect(legend.map((item) => item.type)).toEqual(['police']);
  });

  it('이름표에 없는 종류도 와이어 값 그대로 세운다(조용히 사라지지 않게)', () => {
    const legend: RegionMapLegendItem[] = spotLegend([spot({ type: 'brand_new_kind' })], '');

    expect(legend[0].label).toBe('brand_new_kind');
    expect(legend[0].color).not.toBe('');
  });
});
