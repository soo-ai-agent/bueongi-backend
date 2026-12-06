import type { RouteMapPoiType, SafetyAxisName } from '../enums/route';

export interface RouteMapPoi {
  type: RouteMapPoiType;
  x: number;
  y: number;
  lat?: number;
  lng?: number;
  name?: string | null;
  purpose?: string | null;
  cameraCount?: number | null;
  address?: string | null;
  phone?: string | null;
}

export interface RouteScoreBreakdown {
  routeKm: number;
  cctvDensity: number;
  lampDensity: number;
  bellDensity: number;
  safehouseCount: number;
  policeCount: number;
  safePathOverlap: number;
  crimeProneAreaCount: number;
  scoredAxes: SafetyAxisName[];
  unscoredAxes: SafetyAxisName[];
  axisCoverage: number;
}

export interface RouteProvenance {
  kind: string;
  basedOn: string | null;
  origin: string;
}
