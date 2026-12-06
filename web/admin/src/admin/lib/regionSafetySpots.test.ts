import { describe, expect, it } from 'vitest';
import { filterBySido, filterRegions, sidoOptions, sidoRank, sortRegionsByCity, sortedTypeKeys } from './regionSafetySpots';
import type { RegionSafetySpotRow } from '../types/regionSafetySpot';

function row(over: Partial<RegionSafetySpotRow>): RegionSafetySpotRow {
  return {
    code: '3130000', sido: '서울특별시', name: '마포구', counts: {}, total: 0, fileCount: 0, apiCount: 0, center: null, ...over
  };
}

describe('지역별 표의 열 고르기', () => {
  it('이름표 순서를 따른다', () => {
    const keys: string[] = sortedTypeKeys([row({ counts: { emergency_bell: 1, cctv: 2 } })]);

    expect(keys).toEqual(['cctv', 'emergency_bell']);
  });

  it('이름표에 없는 종류도 뒤에 붙여 데이터가 사라지지 않게 한다', () => {
    const keys: string[] = sortedTypeKeys([row({ counts: { cctv: 1, brand_new_kind: 3 } })]);

    expect(keys).toEqual(['cctv', 'brand_new_kind']);
  });
});

describe('지역 검색', () => {
  const regions: RegionSafetySpotRow[] = [
    row({ code: '3130000', name: '마포구', sido: '서울특별시' }),
    row({ code: '5410000', name: '창녕군', sido: '경상남도' }),
    row({ code: 'unknown', name: 'unknown', sido: '' }),
  ];

  it('이름으로 찾는다', () => {
    expect(filterRegions(regions, '마포').map((r) => r.code)).toEqual(['3130000']);
  });

  it('시도로도 찾는다', () => {
    expect(filterRegions(regions, '경상남도').map((r) => r.code)).toEqual(['5410000']);
  });

  /** 코드로 찾을 수 있어야 원천 CSV·API 응답과 대조가 된다. */
  it('코드로도 찾는다', () => {
    expect(filterRegions(regions, '5410000').map((r) => r.name)).toEqual(['창녕군']);
  });

  it('빈 검색어는 전부 남긴다', () => {
    expect(filterRegions(regions, '   ')).toHaveLength(3);
  });
});


function cityRow(sido: string, name: string, total: number = 0): RegionSafetySpotRow {
  return { code: `${sido}-${name}`, sido, name, counts: { cctv: total }, total, fileCount: total, apiCount: 0, center: null };
}

describe('sidoRank', () => {
  // 정부 통계표 순서 — 특별시·광역시·특별자치시가 도보다 앞이다.
  it('특별시·광역시를 도보다 앞에 둔다', () => {
    expect(sidoRank('서울특별시')).toBeLessThan(sidoRank('경기도'));
    expect(sidoRank('부산광역시')).toBeLessThan(sidoRank('경기도'));
    expect(sidoRank('세종특별자치시')).toBeLessThan(sidoRank('경기도'));
  });

  it('서울이 가장 앞이다', () => {
    expect(sidoRank('서울특별시')).toBe(0);
  });

  /** 원천 기관명이 시도를 여러 이름으로 적는다 — 완전 일치로 맞추면 죄다 맨 뒤로 밀린다. */
  it('이름이 달라도 앞글자로 같은 시도로 본다', () => {
    expect(sidoRank('강원도')).toBe(sidoRank('강원특별자치도'));
    expect(sidoRank('전북특별자치도')).toBe(sidoRank('전북'));
  });

  it('모르는 시도와 빈 값은 맨 뒤로 보낸다', () => {
    expect(sidoRank('')).toBeGreaterThan(sidoRank('제주특별자치도'));
    expect(sidoRank('어딘가시')).toBeGreaterThan(sidoRank('제주특별자치도'));
  });
});

describe('sortRegionsByCity', () => {
  it('큰 도시부터 세운다', () => {
    const sorted: RegionSafetySpotRow[] = sortRegionsByCity([
      cityRow('경기도', '수원시'),
      cityRow('부산광역시', '해운대구'),
      cityRow('서울특별시', '강남구'),
    ]);
    expect(sorted.map((row) => row.name)).toEqual(['강남구', '해운대구', '수원시']);
  });

  it('같은 시도 안에서는 적재가 많은 곳부터', () => {
    const sorted: RegionSafetySpotRow[] = sortRegionsByCity([
      cityRow('서울특별시', '중구', 10),
      cityRow('서울특별시', '강남구', 500),
    ]);
    expect(sorted.map((row) => row.name)).toEqual(['강남구', '중구']);
  });

  /** 지역 미상 줄을 지우면 합계가 안 맞는다 — 감추지 말고 맨 뒤로만 보낸다. */
  it('시도를 모르는 줄은 지우지 않고 맨 뒤로 보낸다', () => {
    const sorted: RegionSafetySpotRow[] = sortRegionsByCity([cityRow('', '미상', 900), cityRow('서울특별시', '강남구', 1)]);
    expect(sorted.map((row) => row.name)).toEqual(['강남구', '미상']);
  });

  it('원본 배열을 바꾸지 않는다', () => {
    const rows: RegionSafetySpotRow[] = [cityRow('경기도', '수원시'), cityRow('서울특별시', '강남구')];
    sortRegionsByCity(rows);
    expect(rows.map((row) => row.name)).toEqual(['수원시', '강남구']);
  });
});

describe('sidoOptions', () => {
  it('자료가 있는 시도만 큰 도시부터 낸다', () => {
    const options: string[] = sidoOptions([
      cityRow('경기도', '수원시'),
      cityRow('서울특별시', '강남구'),
      cityRow('서울특별시', '중구'),
      cityRow('', '미상'),
    ]);
    expect(options).toEqual(['서울특별시', '경기도']);
  });

  it('시도가 하나도 없으면 빈 목록이다', () => {
    expect(sidoOptions([cityRow('', '미상')])).toEqual([]);
  });
});

describe('filterBySido', () => {
  const rows: RegionSafetySpotRow[] = [cityRow('서울특별시', '강남구'), cityRow('경기도', '수원시')];

  it('고른 시도만 남긴다', () => {
    expect(filterBySido(rows, '서울특별시').map((row) => row.name)).toEqual(['강남구']);
  });

  it('전체(빈 문자열)면 그대로 둔다', () => {
    expect(filterBySido(rows, '')).toHaveLength(2);
  });
});

describe('filterRegions', () => {
  it('시도 필터와 검색을 함께 걸 수 있다', () => {
    const rows: RegionSafetySpotRow[] = [
      cityRow('서울특별시', '강남구'),
      cityRow('서울특별시', '강북구'),
      cityRow('경기도', '강화군'),
    ];
    const result: RegionSafetySpotRow[] = filterRegions(filterBySido(rows, '서울특별시'), '강남');
    expect(result.map((row) => row.name)).toEqual(['강남구']);
  });
});
