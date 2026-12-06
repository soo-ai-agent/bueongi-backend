import { useCallback, useEffect, useMemo, useState } from 'react';
import { notify } from '../../common/utils/notify';
import { getRegionSpots } from '../services/regionSafetySpot';
import { RegionMapLevel, RegionMapMessages, RegionMapStatus } from '../enums/regionMap';
import { sortedTypeKeys } from '../lib/regionSafetySpots';
import {
  districtCodeOf, districtPath, drawDistricts, drawSidos, emptyDistrictNames, emptySidoNames, groupRegionsByDistrict,
  loadKoreaDistrictMap, mergeRegionSpots, regionMapLevel, spotLegend, spotMarks, truncationNotice, unmappedNotice,
  viewBoxOf, type DrawnDistrict, type DrawnSido, type MapViewBox, type RegionMapLegendItem, type SpotMark
} from '../lib/regionSafetySpotMap';
import { useAdminResource } from './useAdminResource';
import type { KoreaDistrict, KoreaDistrictMap } from '../types/koreaDistrict';
import type { RegionSafetySpotRow, RegionSafetySpots } from '../types/regionSafetySpot';
import type { AdminResource } from './useAdminResource';
import type { AdminResourceStatus } from '../enums/resourceStatus';

const EMPTY_SPOTS: RegionSafetySpots = {
  code: '', name: '', sido: '', total: 0, returned: 0, spots: []
};
const NO_REGIONS: RegionSafetySpotRow[] = [];
const NO_DISTRICT_MAP: KoreaDistrictMap = { districts: [], aliases: {} };
const VIEW_WIDTHS_PER_SPOT_RADIUS: number = 250;

export interface RegionSafetySpotMap {
  status: RegionMapStatus;
  level: RegionMapLevel;
  sido: string;
  sidos: DrawnSido[];
  districts: DrawnDistrict[];
  viewBox: MapViewBox;
  type: string;
  setType: (type: string) => void;
  typeOptions: string[];
  emptyNames: string[];
  unmapped: string;
  selectSido: (sido: string) => void;
  selectedCode: string;
  selectedName: string;
  selectedRegionCodes: string[];
  selectedMissingFromTable: boolean;
  notOnMap: boolean;
  selectDistrict: (code: string) => void;
  selectRegion: (regionCode: string) => void;
  clearSelection: () => void;
  clearSido: () => void;
  spots: RegionSafetySpots;
  spotMarks: SpotMark[];
  spotRadius: number;
  spotsStatus: AdminResourceStatus;
  spotsError?: string;
  legend: RegionMapLegendItem[];
  truncation: string;
  reloadSpots: () => void;
}

export function useRegionSafetySpotMap(
  allRegions: RegionSafetySpotRow[],
  tableRegions: RegionSafetySpotRow[],
  sido: string,
  setSido: (sido: string) => void,
): RegionSafetySpotMap {
  const [districtMap, setDistrictMap] = useState<KoreaDistrictMap>(NO_DISTRICT_MAP);
  const [status, setStatus] = useState<RegionMapStatus>(RegionMapStatus.LOADING);
  const [type, setType] = useState<string>('');
  const [selectedCode, setSelectedCode] = useState<string>('');
  const [notOnMap, setNotOnMap] = useState<boolean>(false);

  useEffect(() => {
    let cancelled: boolean = false;
    loadKoreaDistrictMap()
      .then((loaded) => {
        if (!cancelled) {
          setDistrictMap(loaded);
          setStatus(RegionMapStatus.READY);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStatus(RegionMapStatus.UNAVAILABLE);
          notify.error(RegionMapMessages.SHAPES_FAILED_TITLE);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const districtByCode: Map<string, KoreaDistrict> = useMemo<Map<string, KoreaDistrict>>(
    (): Map<string, KoreaDistrict> => {
      const byCode: Map<string, KoreaDistrict> = new Map();
      for (const district of districtMap.districts) {
        byCode.set(district.code, district);
      }
      return byCode;
    },
    [districtMap],
  );

  const paths: Map<string, string> = useMemo<Map<string, string>>((): Map<string, string> => {
    const byCode: Map<string, string> = new Map();
    for (const district of districtMap.districts) {
      byCode.set(district.code, districtPath(district));
    }
    return byCode;
  }, [districtMap]);

  const grouped: Map<string, RegionSafetySpotRow[]> = useMemo<Map<string, RegionSafetySpotRow[]>>(
    (): Map<string, RegionSafetySpotRow[]> => groupRegionsByDistrict(districtMap, allRegions),
    [districtMap, allRegions],
  );

  const selectedRegionCodes: string[] = useMemo<string[]>((): string[] => {
    const codes: string[] = [];
    for (const region of grouped.get(selectedCode) ?? NO_REGIONS) {
      codes.push(region.code);
    }
    return codes;
  }, [grouped, selectedCode]);

  const selectDistrict: (code: string) => void = useCallback(function selectFromMap(code: string): void {
    const district: KoreaDistrict | undefined = districtByCode.get(code);
    if (district === undefined) {
      return;
    }
    setNotOnMap(false);
    setSido(district.sido);
    setSelectedCode(code);
  }, [districtByCode, setSido]);

  const selectSido: (nextSido: string) => void = useCallback(function enterSido(nextSido: string): void {
    setNotOnMap(false);
    setSelectedCode('');
    setSido(nextSido);
  }, [setSido]);

  const selectRegion: (regionCode: string) => void = useCallback(function selectFromTable(regionCode: string): void {
    const code: string = districtCodeOf(districtMap, districtByCode, regionCode);
    setSelectedCode(code);
    setNotOnMap(code === '');
    if (code !== '') {
      setSido(districtByCode.get(code)?.sido ?? '');
    }
  }, [districtMap, districtByCode, setSido]);

  const clearSelection: () => void = useCallback(function clear(): void {
    setSelectedCode('');
    setNotOnMap(false);
  }, []);

  const clearSido: () => void = useCallback(function backToWholeCountry(): void {
    setSelectedCode('');
    setNotOnMap(false);
    setSido('');
  }, [setSido]);

  const loadSpots: (signal: AbortSignal) => Promise<RegionSafetySpots> = useCallback(
    async (signal: AbortSignal): Promise<RegionSafetySpots> => {
      const district: KoreaDistrict | undefined = districtByCode.get(selectedCode);
      if (district === undefined || selectedRegionCodes.length === 0) {
        return EMPTY_SPOTS;
      }
      const requests: Promise<RegionSafetySpots>[] = [];
      for (const regionCode of selectedRegionCodes) {
        requests.push(getRegionSpots(regionCode, { signal }));
      }
      return mergeRegionSpots(district, await Promise.all(requests));
    },
    [districtByCode, selectedCode, selectedRegionCodes],
  );
  const { data: spots, status: spotsStatus, error: spotsError, reload: reloadSpots }: AdminResource<RegionSafetySpots> =
    useAdminResource(loadSpots, EMPTY_SPOTS, RegionMapMessages.SPOTS_FAILED);

  const sidos: DrawnSido[] = useMemo<DrawnSido[]>(
    (): DrawnSido[] => drawSidos(districtMap.districts, paths, grouped, type),
    [districtMap, paths, grouped, type],
  );

  const districts: DrawnDistrict[] = useMemo<DrawnDistrict[]>(
    (): DrawnDistrict[] => drawDistricts(districtMap.districts, paths, grouped, { type, sido, selectedCode }),
    [districtMap, paths, grouped, type, sido, selectedCode],
  );

  const viewBox: MapViewBox = useMemo<MapViewBox>((): MapViewBox => {
    const selected: KoreaDistrict | undefined = districtByCode.get(selectedCode);
    if (selected !== undefined) {
      return viewBoxOf([selected]);
    }
    const shown: KoreaDistrict[] = [];
    for (const district of districts) {
      const shape: KoreaDistrict | undefined = districtByCode.get(district.code);
      if (shape !== undefined) {
        shown.push(shape);
      }
    }
    return viewBoxOf(shown);
  }, [districtByCode, districts, selectedCode]);

  const selectedMissingFromTable: boolean = useMemo<boolean>((): boolean => {
    if (selectedRegionCodes.length === 0) {
      return false;
    }
    for (const region of tableRegions) {
      if (selectedRegionCodes.includes(region.code)) {
        return false;
      }
    }
    return true;
  }, [selectedRegionCodes, tableRegions]);

  const typeOptions: string[] = useMemo<string[]>((): string[] => sortedTypeKeys(allRegions), [allRegions]);
  const emptyNames: string[] = useMemo<string[]>(
    (): string[] => (sido === '' ? emptySidoNames(sidos) : emptyDistrictNames(districts)),
    [sido, sidos, districts],
  );
  const unmapped: string = useMemo<string>(
    (): string => unmappedNotice(grouped.get('') ?? NO_REGIONS, type),
    [grouped, type],
  );
  const marks: SpotMark[] = useMemo<SpotMark[]>((): SpotMark[] => spotMarks(spots.spots, type), [spots, type]);
  const legend: RegionMapLegendItem[] = useMemo<RegionMapLegendItem[]>(
    (): RegionMapLegendItem[] => spotLegend(spots.spots, type),
    [spots, type],
  );
  const selectedName: string = districtByCode.get(selectedCode)?.name ?? '';

  return {
    status, level: regionMapLevel(sido, selectedCode), sido, sidos, districts, viewBox, type, setType, typeOptions,
    emptyNames, unmapped, selectSido, selectedCode, selectedName, selectedRegionCodes, selectedMissingFromTable,
    notOnMap, selectDistrict, selectRegion, clearSelection, clearSido, spots, spotMarks: marks,
    spotRadius: viewBox.width / VIEW_WIDTHS_PER_SPOT_RADIUS, spotsStatus, spotsError, legend,
    truncation: truncationNotice(spots.total, spots.returned), reloadSpots,
  };
}
