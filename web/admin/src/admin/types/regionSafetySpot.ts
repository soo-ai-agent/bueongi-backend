import type { LatLng } from '../../common/types/geo';

export interface RegionSafetySpotRow {
  code: string;
  sido: string;
  name: string;
  counts: Record<string, number>;
  total: number;
  fileCount: number;
  apiCount: number;
  center: LatLng | null;
}

export interface RegionSafetySpot {
  type: string;
  lat: number;
  lng: number;
  name: string;
}

export interface RegionSafetySpots {
  code: string;
  name: string;
  sido: string;
  total: number;
  returned: number;
  spots: RegionSafetySpot[];
}
