import { FACILITY_TYPES } from './safetySpotLabels';
import type { RegionSafetySpotRow } from '../types/regionSafetySpot';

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

const SIDO_ORDER: string[] = [
  '서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종',
  '경기', '강원', '충청북', '충북', '충청남', '충남',
  '전라북', '전북', '전라남', '전남', '경상북', '경북', '경상남', '경남', '제주',
];

const UNRANKED: number = SIDO_ORDER.length;

export function sidoRank(sido: string): number {
  for (let index: number = 0; index < SIDO_ORDER.length; index += 1) {
    if (sido.startsWith(SIDO_ORDER[index])) {
      return index;
    }
  }
  return UNRANKED;
}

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

export function filterBySido(regions: RegionSafetySpotRow[], sido: string): RegionSafetySpotRow[] {
  if (sido === '') {
    return regions;
  }
  return regions.filter((region) => region.sido === sido);
}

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
