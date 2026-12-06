import { useCallback } from 'react';
import { getSafetySpotFetches } from '../services/safetySpotFetch';
import { useAdminResource, type AdminResource } from './useAdminResource';
import type { SafetySpotFetchStatus } from '../types/safetySpotFetch';

const EMPTY_FETCHES: SafetySpotFetchStatus[] = [];

export function useSafetySpotFetches(): AdminResource<SafetySpotFetchStatus[]> {
  const load = useCallback((signal: AbortSignal) => getSafetySpotFetches({ signal }), []);
  return useAdminResource(load, EMPTY_FETCHES, '외부 수집 집계를 불러오지 못했어요.');
}
