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
  sidos: string[];
  sido: string;
  setSido: (sido: string) => void;
  status: AdminResourceStatus;
  error?: string;
  keyword: string;
  setKeyword: (keyword: string) => void;
  reload: () => void;
  map: RegionSafetySpotMap;
}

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
