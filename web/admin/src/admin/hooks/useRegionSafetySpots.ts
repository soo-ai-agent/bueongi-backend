import { useCallback, useMemo, useState } from 'react';
import { getRegionSafetySpots } from '../services/regionSafetySpot';
import {
  filterBySido, filterRegions, sidoOptions, sortRegionsByCity
} from '../lib/regionSafetySpots';
import { useAdminResource } from './useAdminResource';
import { useRegionSafetySpotMap, type RegionSafetySpotMap } from './useRegionSafetySpotMap';
import type { RegionSafetySpotRow } from '../types/regionSafetySpot';
import type { AdminResource } from './useAdminResource';
import type { AdminResourceStatus } from '../enums/resourceStatus';

const EMPTY_REGIONS: RegionSafetySpotRow[] = [];

export interface RegionSafetySpotsState {
  regions: RegionSafetySpotRow[];
  /** 자료가 있는 시도 목록 — 큰 도시부터. */
  sidos: string[];
  /** 고른 시도. 빈 문자열이면 전체. 지도의 시도 단계와 같은 값이다. */
  sido: string;
  setSido: (sido: string) => void;
  status: AdminResourceStatus;
  // 실패했을 때만 채워진다.
  error?: string;
  keyword: string;
  setKeyword: (keyword: string) => void;
  /** 표와 지도를 함께 다시 불러온다(화면 상단 새로고침 버튼). */
  reload: () => void;
  map: RegionSafetySpotMap;
}

/**
 * 지역별 시설 현황 + 시도 필터 + 검색어. 거르기는 화면에서 한다 — 262행이라 서버를 다시 부를 이유가 없다.
 * 기본 나열은 큰 도시부터다(정부 통계표 순서).
 *
 * 시도 값은 하나뿐이다 — 화면 위 select 와 지도의 시도 단계가 같은 상태를 읽고 쓴다.
 * 둘이 각자 상태를 가지면 "select 는 부산인데 지도는 서울"이 되고, 그때 표와 지도가 어긋난다.
 */
export function useRegionSafetySpots(): RegionSafetySpotsState {
  const [keyword, setKeyword] = useState<string>('');
  const [sido, setSidoFilter] = useState<string>('');
  const load: (signal: AbortSignal) => Promise<RegionSafetySpotRow[]> = useCallback((signal: AbortSignal) => getRegionSafetySpots({ signal }), []);
  const { data, status, error, reload: reloadRegions }: AdminResource<RegionSafetySpotRow[]> = useAdminResource(
    load,
    EMPTY_REGIONS,
    '지역별 시설 현황을 불러오지 못했어요.',
  );
  const sidos: string[] = useMemo<string[]>((): string[] => sidoOptions(data), [data]);
  const regions: RegionSafetySpotRow[] = useMemo<RegionSafetySpotRow[]>(
    (): RegionSafetySpotRow[] => sortRegionsByCity(filterRegions(filterBySido(data, sido), keyword)),
    [data, sido, keyword],
  );

  const map: RegionSafetySpotMap = useRegionSafetySpotMap(data, regions, sido, setSidoFilter);
  const clearSelection: () => void = map.clearSelection;
  const setSido: (next: string) => void = useCallback(
    function changeSido(next: string): void {
      setSidoFilter(next);
      // 시도를 바꾸면 이전 시도의 자치단체 선택은 뜻이 없다 — 지도를 그 시도 단계로 되돌린다.
      clearSelection();
    },
    [clearSelection],
  );
  const reloadSpots: () => void = map.reloadSpots;
  const reload: () => void = useCallback(
    function reloadRegionsAndMap(): void {
      reloadRegions();
      reloadSpots();
    },
    [reloadRegions, reloadSpots],
  );

  return { regions, sidos, sido, setSido, status, error, keyword, setKeyword, reload, map };
}
