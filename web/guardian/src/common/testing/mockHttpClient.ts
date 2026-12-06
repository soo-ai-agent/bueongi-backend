import {
  AxiosError, type AxiosAdapter, type AxiosInstance, type AxiosResponse, type InternalAxiosRequestConfig
} from 'axios';
import { createHttpClient } from '../utils/httpClient';

/** 목 응답 최소 형태 — status 미지정 시 200. data는 이미 파싱된 본문(axios response.data와 동일). */
export interface MockHttpResponse {
  status?: number;
  data?: unknown;
  headers?: Record<string, string>;
}

export interface MockHttpClient {
  /** 서비스 DI에 주입할 인스턴스(표준 에러 인터셉터 포함). */
  client: AxiosInstance;
  /** 어댑터가 받은 요청 config들(호출 순서대로) — url/method/data/params/headers 단언에 쓴다. */
  calls: InternalAxiosRequestConfig[];
}

/**
 * 테스트용 axios 인스턴스 — 네트워크 대신 목 어댑터가 응답을 만든다. 인터셉터(비2xx → ApiError)가 함께 붙어
 * 에러 매핑까지 실제와 동일하게 검증된다. handler는 요청 config를 받아 목 응답(status/data)을 돌려준다.
 * (axios가 요청 바디를 transformRequest로 직렬화한 뒤 어댑터에 넘기므로 config.data는 JSON 문자열이다.)
 */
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
    // 커스텀 어댑터는 validateStatus를 직접 적용해야 한다(실 어댑터의 settle과 동일). 통과 못 하면 응답을 담은 AxiosError로 reject.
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
