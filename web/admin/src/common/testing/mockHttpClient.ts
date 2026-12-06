import {
  AxiosError, type AxiosAdapter, type AxiosInstance, type AxiosResponse, type InternalAxiosRequestConfig
} from 'axios';
import { createHttpClient } from '../utils/httpClient';

export interface MockHttpResponse {
  status?: number;
  data?: unknown;
  headers?: Record<string, string>;
}

export interface MockHttpClient {
  client: AxiosInstance;
  calls: InternalAxiosRequestConfig[];
}

export function mockHttpClient(
  handler: (config: InternalAxiosRequestConfig) => MockHttpResponse | Promise<MockHttpResponse>,
): MockHttpClient {
  const calls: InternalAxiosRequestConfig[] = [];
  const adapter: AxiosAdapter = async (config) => {
    calls.push(config);
    const result: MockHttpResponse = await handler(config);
    const status: number = result.status ?? 200;
    const response: AxiosResponse = {
      data: result.data, status, statusText: String(status), headers: result.headers ?? {}, config
    };
    const validate: ((status: number) => boolean) | null | undefined = config.validateStatus;
    if (!validate || validate(status)) {
      return response;
    }
    throw new AxiosError(
      `Request failed with status code ${status}`,
      AxiosError.ERR_BAD_RESPONSE,
      config,
      undefined,
      response,
    );
  };
  return { client: createHttpClient({ adapter }), calls };
}
