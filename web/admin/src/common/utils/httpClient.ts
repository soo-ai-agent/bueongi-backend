import axios, {
  AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosRequestHeaders,
  type InternalAxiosRequestConfig,
} from 'axios';
import { apiErrorFromResponse } from './apiError';
import { getClientId } from './clientId';

declare module 'axios' {
  export interface AxiosRequestConfig {
    errorMessage?: string;
  }
}

interface RetriableRequestConfig extends InternalAxiosRequestConfig {
  _adminRetried?: boolean;
}

export function attachApiErrorInterceptor(instance: AxiosInstance): AxiosInstance {
  instance.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
      if (error.response) {
        const fallback: string = error.config?.errorMessage ?? 'API 요청에 실패했습니다.';
        return Promise.reject(
          apiErrorFromResponse(error.response.status, error.response.data, fallback),
        );
      }
      return Promise.reject(error);
    },
  );
  return instance;
}

export function isCanceledRequest(error: unknown): boolean {
  return axios.isCancel(error) || (error instanceof DOMException && error.name === 'AbortError');
}

export function createHttpClient(config?: AxiosRequestConfig): AxiosInstance {
  return attachApiErrorInterceptor(axios.create(config));
}

export const httpClient: AxiosInstance = createHttpClient();

httpClient.interceptors.request.use((requestConfig) => {
  tryAttachClientId(requestConfig.headers);
  return requestConfig;
});

function tryAttachClientId(headers: AxiosRequestHeaders): void {
  try {
    headers.set('X-Client-Id', getClientId());
  } catch {
    return;
  }
}

export interface AdminAuthHooks {
  getAccessToken: () => string | null;
  getRefreshToken: () => string | null;
  refresh: (refreshToken: string) => Promise<{ accessToken: string; refreshToken: string }>;
  onAuthCleared: () => void;
}

export function createAdminHttpClient(
  hooks: AdminAuthHooks,
  config?: AxiosRequestConfig,
): AxiosInstance {
  const instance: AxiosInstance = axios.create(config);

  instance.interceptors.request.use((requestConfig) => {
    const token: string | null = hooks.getAccessToken();
    if (token) {
      requestConfig.headers.set('Authorization', `Bearer ${token}`);
    }
    return requestConfig;
  });

  let refreshInFlight: Promise<string> | null = null;

  instance.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const original: RetriableRequestConfig | undefined = error.config;
      if (error.response?.status !== 401 || !original || original._adminRetried) {
        return Promise.reject(error);
      }
      const refreshToken: string | null = hooks.getRefreshToken();
      if (!refreshToken) {
        hooks.onAuthCleared();
        return Promise.reject(error);
      }
      try {
        if (!refreshInFlight) {
          refreshInFlight = hooks
            .refresh(refreshToken)
            .then((pair) => pair.accessToken)
            .finally(() => {
              refreshInFlight = null;
            });
        }
        const newAccessToken: string = await refreshInFlight;
        original._adminRetried = true;
        original.headers.set('Authorization', `Bearer ${newAccessToken}`);
        return instance.request(original);
      } catch {
        hooks.onAuthCleared();
        return Promise.reject(error);
      }
    },
  );

  return attachApiErrorInterceptor(instance);
}
