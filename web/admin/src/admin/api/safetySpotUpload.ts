import type { AxiosInstance, AxiosResponse } from 'axios';
import { adminHttpClient } from './adminClient';
import type { SafetySpotType } from '../enums/safetySpot';

export interface SafetySpotUploadQuery {
  httpClient?: AxiosInstance;
  signal?: AbortSignal;
}

export async function requestSafetySpotUpload(
  type: SafetySpotType,
  file: File,
  query: SafetySpotUploadQuery = {},
): Promise<unknown> {
  const client: AxiosInstance = query.httpClient ?? adminHttpClient;
  const form: FormData = new FormData();
  form.append('file', file);
  const response: AxiosResponse<unknown> = await client.request<unknown>({
    url: `/api/admin/safety-spot-types/${encodeURIComponent(type)}/uploads`,
    method: 'POST',
    data: form,
    headers: { Accept: 'application/json' },
    errorMessage: 'CSV 업로드에 실패했습니다.',
    signal: query.signal,
  });
  return response.data;
}
