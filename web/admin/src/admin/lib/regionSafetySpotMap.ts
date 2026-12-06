import { POI_BORDER } from '../../common/lib/routeMapMarkers';
import { isKnownSafetySpotType, safetySpotLabel } from './safetySpotLabels';
import { sidoRank } from './regionSafetySpots';
import { RegionMapLevel } from '../enums/regionMap';
import { SafetySpotType } from '../enums/safetySpot';
import type { KoreaDistrict, KoreaDistrictMap } from '../types/koreaDistrict';
import type { RegionSafetySpot, RegionSafetySpotRow, RegionSafetySpots } from '../types/regionSafetySpot';
import { RouteMapPoiType } from '../../common/enums/route';

/** 경계 자료가 300KB 를 넘어 이 화면을 열 때만 받는다(다른 관리자 화면 번들에 안 섞인다). */
export async function loadKoreaDistrictMap(): Promise<KoreaDistrictMap> {
  return (await import('./koreaDistricts.json')).default;
}

/** 지금 지도가 보여 주는 단계. 고른 시군구가 있으면 시설 점, 시도만 골랐으면 그 안의 시군구. */
export function regionMapLevel(sido: string, selectedCode: string): RegionMapLevel {
  if (selectedCode !== '') {
    return RegionMapLevel.SPOTS;
  }
  if (sido !== '') {
    return RegionMapLevel.DISTRICTS;
  }
  return RegionMapLevel.SIDOS;
}

/**
 * 서버 지역 코드가 가리키는 지도 시군구 코드. 서버 코드는 7자리 개방자치단체코드와 개편 전 5자리 코드가 섞여 와서
 * 대응표(aliases)로 지금 지도 코드에 잇는다. 지도에 없는 코드(지역 미상·둘로 나뉜 지역)는 빈 문자열이다.
 */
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

/** 서버 지역 행을 지도 시군구별로 모은다. 한 시군구에 여러 행(7자리·5자리 코드)이 올 수 있다. 지도에 없는 행은 '' 칸에 모인다. */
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

/** 한 행의 시설 수 — 종류를 골랐으면 그 종류만, 아니면 합계. */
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

// 메르카토르 투영 — x 는 경도 그대로 두고, 위도는 높을수록 세로로 늘려 웹 지도와 같은 모양을 만든다. y 는 화면처럼 아래로 커진다.
export function projectedY(lat: number): number {
  const radians: number = (lat * Math.PI) / 180;
  return -(180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + radians / 2));
}

/** 시군구 경계를 SVG path 로 그린다. 고리마다 닫고(Z), 섬·구멍은 evenodd 채우기로 갈린다. */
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

/** 주어진 시군구가 꽉 차게 보이는 영역. 가장자리가 잘리지 않게 사방에 4% 여백을 둔다. */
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
  /** 고른 종류(없으면 전체)의 시설 수. */
  count: number;
  hasData: boolean;
  selected: boolean;
}

export interface DrawnSido {
  sido: string;
  /** 시도 안 모든 시군구 경계를 이어 하나의 큰 면으로 그린다. */
  path: string;
  /** 고른 종류(없으면 전체)의 시설 수 — 시도 안 시군구 합계. */
  count: number;
  hasData: boolean;
}

interface SidoParts {
  parts: string[];
  count: number;
}

/** 전국 단계에서 그릴 시도 — 시군구를 시도 단위 큰 덩어리로 모은다. 큰 도시부터 센다(표의 시도 순서와 같다). */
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

/** 데이터가 없는 시도 이름 — 전국 단계의 "어디가 비었나" 답. */
export function emptySidoNames(drawn: DrawnSido[]): string[] {
  const names: string[] = [];
  for (const sido of drawn) {
    if (!sido.hasData) {
      names.push(sido.sido);
    }
  }
  return names;
}

/** 지금 단계에서 그릴 시군구 — 시도를 골랐으면 그 시도만, 아니면 전국. 서버 행이 없는 시군구도 '데이터 없음'으로 그린다. */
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

/** 데이터가 없는 시군구 이름 — 시도 안 단계의 "어디가 비었나" 답. */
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

/** 지도에 못 그린 행(지역 미상·나뉜 지역)의 안내 문구. 그런 행이 없으면 빈 문자열. */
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

/** 한 시군구로 이어지는 여러 서버 지역의 시설 지점을 하나로 합친다. */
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

/** 서버가 자른 사실을 화면에 적을 문구. 자르지 않았으면 빈 문자열. */
export function truncationNotice(total: number, returned: number): string {
  if (total <= returned) {
    return '';
  }
  return `${total.toLocaleString()}개 중 ${returned.toLocaleString()}개만 지도에 표시했어요.`;
}

/** 우범지역은 안심시설이 아니라 위험 신호라 시설 색과 확실히 구분한다. */
const CRIME_PRONE_COLOR: string = '#fb7185';
/** 백엔드가 종류를 늘렸는데 이름표·색이 아직 없을 때 쓰는 중립색. */
const UNKNOWN_SPOT_COLOR: string = '#94a3b8';

// 색 토큰은 사용자 지도 마커(POI_BORDER) 한 곳에서만 관리한다.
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
  /** 같은 좌표·종류가 겹쳐 와도 갈리게 몇 번째 겹침인지 붙인다. */
  key: string;
  x: number;
  y: number;
  color: string;
}

/** 시설 지점을 지도 좌표의 점으로 바꾼다. 종류를 골랐으면 그 종류만 찍는다. */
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

/** 지금 지도에 찍힌 종류만, 많은 것부터. 범례에 없는 색이 지도에 나타나지 않게 실제 점과 같은 기준으로 센다. */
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
