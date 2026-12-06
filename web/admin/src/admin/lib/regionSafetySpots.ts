import { FACILITY_TYPES } from './safetySpotLabels';
import type { RegionSafetySpotRow } from '../types/regionSafetySpot';

/**
 * 표에 세울 종류 열. 이름표 순서를 따르되, 이름표에 없는 종류(백엔드가 먼저 늘어난 경우)도
 * 뒤에 붙여 데이터가 조용히 사라지지 않게 한다.
 */
export function sortedTypeKeys(regions: RegionSafetySpotRow[]): string[] {
  const present: Set<string> = new Set();
  for (const region of regions) {
    for (const type of Object.keys(region.counts)) {
      present.add(type);
    }
  }
  const ordered: string[] = [];
  for (const type of FACILITY_TYPES) {
    if (present.has(type)) {
      ordered.push(type);
      present.delete(type);
    }
  }
  return [...ordered, ...[...present].sort()];
}

/**
 * 시도를 큰 도시부터 세우는 순서 — 특별시·광역시·특별자치시 먼저, 그 다음 도.
 * 정부 통계표가 쓰는 순서이고, "큰 도시부터 본다"는 요구와 같다.
 *
 * 원천 기관명이 시도를 여러 이름으로 적어(강원도/강원특별자치도, 전남광주통합특별시)
 * 완전 일치가 아니라 앞글자로 맞춘다. 목록에 없으면 맨 뒤로 보낸다 — 감추지 않는다.
 */
const SIDO_ORDER: string[] = [
  '서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종',
  '경기', '강원', '충청북', '충북', '충청남', '충남',
  '전라북', '전북', '전라남', '전남', '경상북', '경북', '경상남', '경남', '제주',
];

/** 시도 미상은 순서상 맨 뒤에 둔다 — 지울 수는 없다(합계가 안 맞게 된다). */
const UNRANKED: number = SIDO_ORDER.length;

export function sidoRank(sido: string): number {
  for (let index: number = 0; index < SIDO_ORDER.length; index += 1) {
    if (sido.startsWith(SIDO_ORDER[index])) {
      return index;
    }
  }
  return UNRANKED;
}

/** 화면에 세울 시도 목록 — 실제로 자료가 있는 것만, 큰 도시부터. */
export function sidoOptions(regions: RegionSafetySpotRow[]): string[] {
  const present: Set<string> = new Set();
  for (const region of regions) {
    if (region.sido !== '') {
      present.add(region.sido);
    }
  }
  const options: string[] = [...present];
  options.sort((left, right) => {
    const gap: number = sidoRank(left) - sidoRank(right);
    if (gap !== 0) {
      return gap;
    }
    return left.localeCompare(right, 'ko-KR');
  });
  return options;
}

/** 큰 도시부터, 같은 시도 안에서는 적재가 많은 곳부터. */
export function sortRegionsByCity(regions: RegionSafetySpotRow[]): RegionSafetySpotRow[] {
  const sorted: RegionSafetySpotRow[] = [...regions];
  sorted.sort((left, right) => {
    const gap: number = sidoRank(left.sido) - sidoRank(right.sido);
    if (gap !== 0) {
      return gap;
    }
    return right.total - left.total;
  });
  return sorted;
}

/** 시도 하나만 남긴다. 빈 문자열이면 거르지 않는다(전체 보기). */
export function filterBySido(regions: RegionSafetySpotRow[], sido: string): RegionSafetySpotRow[] {
  if (sido === '') {
    return regions;
  }
  return regions.filter((region) => region.sido === sido);
}

/** 지역 이름·시도·코드 중 어디든 걸리면 남긴다. 코드로도 찾을 수 있어야 원천 대조가 된다. */
export function filterRegions(regions: RegionSafetySpotRow[], keyword: string): RegionSafetySpotRow[] {
  const needle: string = keyword.trim().toLowerCase();
  if (needle === '') {
    return regions;
  }
  return regions.filter((region) => {
    const haystack: string = `${region.name} ${region.sido} ${region.code}`.toLowerCase();
    return haystack.includes(needle);
  });
}
