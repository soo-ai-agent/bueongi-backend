import { requestSafetySpotFetches } from '../api/safetySpotFetch';
import type { SafetySpotStatusQuery } from '../api/safetySpotStatus';
import type { SafetySpotFetchStatus } from '../types/safetySpotFetch';

/** 응답 모양이 types/safetySpotFetch.ts 와 같아 보정하지 않는다(백엔드 응답 DTO 와 1:1). */
export async function getSafetySpotFetches(query: SafetySpotStatusQuery = {}): Promise<SafetySpotFetchStatus[]> {
  const data: unknown = await requestSafetySpotFetches(query);
  return data as SafetySpotFetchStatus[];
}
