import type { AxiosInstance } from 'axios';
import { adminHttpClient } from './adminClient';
import type { SafetySpotType } from '../types/safetySpotStatus';
import type { AxiosResponse } from 'axios';

export interface SafetySpotUploadQuery {
  /** 주입 가능한 axios 클라이언트(테스트는 목 어댑터 인스턴스를 주입). 기본은 adminHttpClient. */
  httpClient?: AxiosInstance;
  signal?: AbortSignal; // 취소할 화면만 넘김
}

/** POST /api/admin/safety-spots/{type}/upload — 표준 CSV 를 올려 해당 종류의 파일 데이터를 교체한다(API 지역 데이터는 유지). */
export async function requestSafetySpotUpload(
  type: SafetySpotType,
  file: File,
  query: SafetySpotUploadQuery = {},
): Promise<unknown> {
  const client: AxiosInstance = query.httpClient ?? adminHttpClient;
  const form: FormData = new FormData();
  form.append('file', file);
  const response: AxiosResponse<unknown> = await client.request<unknown>({
    url: `/api/admin/safety-spots/${encodeURIComponent(type)}/upload`,
    method: 'POST',
    data: form,
    headers: { Accept: 'application/json' },
    errorMessage: 'CSV 업로드에 실패했습니다.',
    signal: query.signal,
  });
  return response.data;
}
