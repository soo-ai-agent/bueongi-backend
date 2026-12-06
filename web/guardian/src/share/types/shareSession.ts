import type { LatLng } from '../../common/types/geo';
import type { RouteMapPoi } from '../../common/types/route';
import type { RouteMapRouteType } from '../../common/enums/route';

export interface ShareLocationResponse {
  lat: number | null;
  lng: number | null;
  updated_at: string | null;
  expired: boolean;
  remaining_meters: number | null;
  remaining_seconds: number | null;
  status: string;
}

export interface ShareRouteMarkerResponse {
  type: string;
  lat: number;
  lng: number;
  x: number;
  y: number;
  name: string | null;
  purpose: string | null;
  camera_count: number | null;
  address: string | null;
  phone: string | null;
}

export interface ShareRouteContextResponse {
  destination: {
    name: string | null;
    lat: number;
    lng: number;
  };
  path: { lat: number; lng: number }[];
  markers: ShareRouteMarkerResponse[];
  total_distance_m: number;
  total_time_s: number;
  type: RouteMapRouteType;
}

export interface ShareRouteResponse {
  expired: boolean;
  route: ShareRouteContextResponse | null;
}

export interface ShareRouteContext {
  destination: { name: string | null; lat: number; lng: number };
  path: LatLng[];
  markers: RouteMapPoi[];
  totalDistanceM: number;
  totalTimeS: number;
  type: RouteMapRouteType;
}

export interface ShareRouteResult {
  expired: boolean;
  route: ShareRouteContext | null;
}
