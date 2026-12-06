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
// 점 반지름은 보이는 지도 너비의 1/250 이다 — 확대해도 화면에서 같은 크기로 보인다.
const VIEW_WIDTHS_PER_SPOT_RADIUS: number = 250;

export interface RegionSafetySpotMap {
  status: RegionMapStatus;
  /** 지금 보고 있는 단계(전국 → 시도 → 시설 점). */
  level: RegionMapLevel;
  /** 지도가 들어가 있는 시도. 빈 문자열이면 전국이다(화면 위 시도 필터와 같은 값). */
  sido: string;
  /** 전국 단계에서 그릴 시도 단위 덩어리 — 큰 도시부터. */
  sidos: DrawnSido[];
  districts: DrawnDistrict[];
  viewBox: MapViewBox;
  /** 시설 종류 필터. 빈 문자열이면 전체 종류의 합계로 칠한다. */
  type: string;
  setType: (type: string) => void;
  typeOptions: string[];
  /** 지금 보이는 시군구 중 데이터가 없는 곳. */
  emptyNames: string[];
  /** 지도에 못 그린 서버 지역의 안내. 그런 지역이 없으면 빈 문자열. */
  unmapped: string;
  /** 전국 지도에서 시도를 눌렀을 때 — 그 시도의 시군구 단계로 들어간다. */
  selectSido: (sido: string) => void;
  /** 고른 시군구 코드. 빈 문자열이면 아직 안 골랐다. */
  selectedCode: string;
  selectedName: string;
  /** 고른 시군구로 이어지는 서버 지역 코드 — 표가 이 행들을 강조한다. */
  selectedRegionCodes: string[];
  /** 고른 지역이 현재 검색어 때문에 표에서 빠져 있는지. */
  selectedMissingFromTable: boolean;
  /** 표에서 누른 지역이 지도 경계에 없는지(지역 미상·둘로 나뉜 지역). */
  notOnMap: boolean;
  /** 지도에서 시군구를 눌렀을 때 — 전국에서는 그 시도로 들어가고, 시도 안에서는 그 시군구를 고른다. */
  selectDistrict: (code: string) => void;
  /** 표에서 서버 지역을 눌렀을 때. */
  selectRegion: (regionCode: string) => void;
  clearSelection: () => void;
  /** 전국으로 돌아간다 — 시도 필터와 시군구 선택을 함께 푼다. */
  clearSido: () => void;
  spots: RegionSafetySpots;
  spotMarks: SpotMark[];
  /** 시설 점의 반지름 — 지도 영역 크기에 맞춰 화면에서 늘 비슷한 크기로 보이게 한다. */
  spotRadius: number;
  spotsStatus: AdminResourceStatus;
  // 상세를 못 불러왔을 때만 채워진다.
  spotsError?: string;
  legend: RegionMapLegendItem[];
  /** 서버가 자른 경우의 안내 문구. 안 잘렸으면 빈 문자열. */
  truncation: string;
  reloadSpots: () => void;
}

/**
 * 시군구 경계 지도 — 데이터가 있는 시군구는 색칠하고 없는 곳은 회색으로 그려 "어느 지역이 비었나"를 보여 준다.
 * 전국 → 시도 → 시군구 안 시설 점 3단계로 들어간다.
 *
 * 색은 검색어와 무관하게 전체 자료(allRegions)로 칠한다 — 검색에 걸러진 지역을 회색으로 그리면 데이터가 없다고 오해한다.
 * 시도 값은 화면 위 시도 필터와 같은 상태라 지도와 표가 어긋나지 않는다.
 */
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

  // 경계 230곳의 path 는 자료를 받을 때 한 번만 만든다(시도·종류를 바꿀 때마다 다시 만들지 않는다).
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
