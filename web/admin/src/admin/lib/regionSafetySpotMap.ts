import { POI_BORDER } from '../../common/lib/routeMapMarkers';
import { isKnownSafetySpotType, safetySpotLabel } from './safetySpotLabels';
import { sidoRank } from './regionSafetySpots';
import { RegionMapLevel } from '../enums/regionMap';
import { SafetySpotType } from '../enums/safetySpot';
import type { KoreaDistrict, KoreaDistrictMap } from '../types/koreaDistrict';
import type { RegionSafetySpot, RegionSafetySpotRow, RegionSafetySpots } from '../types/regionSafetySpot';
import { RouteMapPoiType } from '../../common/enums/route';

export async function loadKoreaDistrictMap(): Promise<KoreaDistrictMap> {
  return (await import('./koreaDistricts.json')).default;
}

export function regionMapLevel(sido: string, selectedCode: string): RegionMapLevel {
  if (selectedCode !== '') {
    return RegionMapLevel.SPOTS;
  }
  if (sido !== '') {
    return RegionMapLevel.DISTRICTS;
  }
  return RegionMapLevel.SIDOS;
}

export function districtCodeOf(
  map: KoreaDistrictMap,
  districtCodes: { has: (code: string) => boolean },
  regionCode: string,
): string {
  const code: string = map.aliases[regionCode] ?? regionCode;
  if (districtCodes.has(code)) {
    return code;
  }
  return '';
}

export function groupRegionsByDistrict(
  map: KoreaDistrictMap,
  regions: RegionSafetySpotRow[],
): Map<string, RegionSafetySpotRow[]> {
  const districtCodes: Set<string> = new Set();
  for (const district of map.districts) {
    districtCodes.add(district.code);
  }
  const grouped: Map<string, RegionSafetySpotRow[]> = new Map();
  for (const region of regions) {
    const code: string = districtCodeOf(map, districtCodes, region.code);
    const rows: RegionSafetySpotRow[] = grouped.get(code) ?? [];
    rows.push(region);
    grouped.set(code, rows);
  }
  return grouped;
}

export function regionCount(region: RegionSafetySpotRow, type: string): number {
  if (type === '') {
    return region.total;
  }
  return region.counts[type] ?? 0;
}

function countOf(rows: RegionSafetySpotRow[], type: string): number {
  let count: number = 0;
  for (const row of rows) {
    count += regionCount(row, type);
  }
  return count;
}

export function projectedY(lat: number): number {
  const radians: number = (lat * Math.PI) / 180;
  return -(180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + radians / 2));
}

export function districtPath(district: KoreaDistrict): string {
  const parts: string[] = [];
  for (const polygon of district.polygons) {
    for (const ring of polygon) {
      const points: string[] = [];
      for (const [lng, lat] of ring) {
        points.push(`${lng.toFixed(3)},${projectedY(lat).toFixed(3)}`);
      }
      parts.push(`M${points.join('L')}Z`);
    }
  }
  return parts.join('');
}

export interface MapViewBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function viewBoxOf(districts: KoreaDistrict[]): MapViewBox {
  let minX: number = Infinity;
  let minY: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  for (const district of districts) {
    for (const polygon of district.polygons) {
      for (const ring of polygon) {
        for (const [lng, lat] of ring) {
          const y: number = projectedY(lat);
          minX = Math.min(minX, lng);
          maxX = Math.max(maxX, lng);
          minY = Math.min(minY, y);
          maxY = Math.max(maxY, y);
        }
      }
    }
  }
  if (minX === Infinity) {
    return { x: 0, y: 0, width: 1, height: 1 };
  }
  const padding: number = Math.max(maxX - minX, maxY - minY) * 0.04;
  return {
    x: minX - padding, y: minY - padding,
    width: maxX - minX + padding * 2, height: maxY - minY + padding * 2,
  };
}

export interface DrawnDistrict {
  code: string;
  name: string;
  sido: string;
  path: string;
  count: number;
  hasData: boolean;
  selected: boolean;
}

export interface DrawnSido {
  sido: string;
  path: string;
  count: number;
  hasData: boolean;
}

interface SidoParts {
  parts: string[];
  count: number;
}

export function drawSidos(
  districts: KoreaDistrict[],
  paths: Map<string, string>,
  grouped: Map<string, RegionSafetySpotRow[]>,
  type: string,
): DrawnSido[] {
  const partsBySido: Map<string, SidoParts> = new Map();
  for (const district of districts) {
    const entry: SidoParts = partsBySido.get(district.sido) ?? { parts: [], count: 0 };
    entry.parts.push(paths.get(district.code) ?? '');
    entry.count += countOf(grouped.get(district.code) ?? [], type);
    partsBySido.set(district.sido, entry);
  }
  const drawn: DrawnSido[] = [];
  for (const [sido, entry] of partsBySido) {
    drawn.push({ sido, path: entry.parts.join(''), count: entry.count, hasData: entry.count > 0 });
  }
  drawn.sort((left, right) => sidoRank(left.sido) - sidoRank(right.sido));
  return drawn;
}

export function emptySidoNames(drawn: DrawnSido[]): string[] {
  const names: string[] = [];
  for (const sido of drawn) {
    if (!sido.hasData) {
      names.push(sido.sido);
    }
  }
  return names;
}

export interface DrawDistrictOptions {
  type: string;
  sido: string;
  selectedCode: string;
}

export function drawDistricts(
  districts: KoreaDistrict[],
  paths: Map<string, string>,
  grouped: Map<string, RegionSafetySpotRow[]>,
  options: DrawDistrictOptions,
): DrawnDistrict[] {
  const drawn: DrawnDistrict[] = [];
  for (const district of districts) {
    if (options.sido !== '' && district.sido !== options.sido) {
      continue;
    }
    const count: number = countOf(grouped.get(district.code) ?? [], options.type);
    drawn.push({
      code: district.code, name: district.name, sido: district.sido, path: paths.get(district.code) ?? '',
      count, hasData: count > 0, selected: district.code === options.selectedCode,
    });
  }
  return drawn;
}

export function emptyDistrictNames(drawn: DrawnDistrict[]): string[] {
  const names: string[] = [];
  for (const district of drawn) {
    if (district.hasData) {
      continue;
    }
    names.push(district.name);
  }
  return names;
}

export function unmappedNotice(unmapped: RegionSafetySpotRow[], type: string): string {
  let regionTotal: number = 0;
  let spotTotal: number = 0;
  for (const region of unmapped) {
    const count: number = regionCount(region, type);
    if (count > 0) {
      regionTotal += 1;
      spotTotal += count;
    }
  }
  if (regionTotal === 0) {
    return '';
  }
  return `지도 경계에 없는 지역 ${regionTotal}곳(지역 미상 포함, 시설 ${spotTotal.toLocaleString()}개)은 아래 표에만 있어요.`;
}

export function mergeRegionSpots(
  district: { code: string; name: string; sido: string },
  parts: RegionSafetySpots[],
): RegionSafetySpots {
  const merged: RegionSafetySpots = {
    code: district.code, name: district.name, sido: district.sido, total: 0, returned: 0, spots: [],
  };
  for (const part of parts) {
    merged.total += part.total;
    merged.returned += part.returned;
    merged.spots.push(...part.spots);
  }
  return merged;
}

export function truncationNotice(total: number, returned: number): string {
  if (total <= returned) {
    return '';
  }
  return `${total.toLocaleString()}개 중 ${returned.toLocaleString()}개만 지도에 표시했어요.`;
}

const CRIME_PRONE_COLOR: string = '#fb7185';
const UNKNOWN_SPOT_COLOR: string = '#94a3b8';

const SPOT_COLORS: Record<SafetySpotType, string> = {
  [SafetySpotType.CCTV]: POI_BORDER[RouteMapPoiType.CCTV],
  [SafetySpotType.LAMP]: POI_BORDER[RouteMapPoiType.LAMP],
  [SafetySpotType.SECURITY_LAMP]: POI_BORDER[RouteMapPoiType.SECURITY_LAMP],
  [SafetySpotType.EMERGENCY_BELL]: POI_BORDER[RouteMapPoiType.BELL],
  [SafetySpotType.SAFEHOUSE]: POI_BORDER[RouteMapPoiType.SAFEHOUSE],
  [SafetySpotType.POLICE]: POI_BORDER[RouteMapPoiType.POLICE],
  [SafetySpotType.PEDESTRIAN_SIGNAL]: POI_BORDER[RouteMapPoiType.PEDESTRIAN_SIGNAL],
  [SafetySpotType.CRIME_PRONE_AREA]: CRIME_PRONE_COLOR,
};

export function spotColor(type: string): string {
  return isKnownSafetySpotType(type) ? SPOT_COLORS[type] : UNKNOWN_SPOT_COLOR;
}

export interface SpotMark {
  key: string;
  x: number;
  y: number;
  color: string;
}

export function spotMarks(spots: RegionSafetySpot[], type: string): SpotMark[] {
  const seen: Map<string, number> = new Map();
  const marks: SpotMark[] = [];
  for (const spot of spots) {
    if (type !== '' && spot.type !== type) {
      continue;
    }
    const base: string = `${spot.type}:${spot.lat}:${spot.lng}`;
    const repeat: number = seen.get(base) ?? 0;
    seen.set(base, repeat + 1);
    marks.push({
      key: `${base}:${repeat}`, x: spot.lng, y: projectedY(spot.lat), color: spotColor(spot.type),
    });
  }
  return marks;
}

export interface RegionMapLegendItem {
  type: string;
  label: string;
  color: string;
  count: number;
}

export function spotLegend(spots: RegionSafetySpot[], type: string): RegionMapLegendItem[] {
  const countByType: Map<string, number> = new Map();
  for (const spot of spots) {
    if (type !== '' && spot.type !== type) {
      continue;
    }
    countByType.set(spot.type, (countByType.get(spot.type) ?? 0) + 1);
  }
  const legend: RegionMapLegendItem[] = [];
  for (const [type, count] of countByType) {
    legend.push({ type, label: safetySpotLabel(type), color: spotColor(type), count });
  }
  legend.sort((left, right) => right.count - left.count);
  return legend;
}
