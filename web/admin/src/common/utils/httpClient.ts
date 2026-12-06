import axios, {
  AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';
import { apiErrorFromResponse } from './apiError';
import { getClientId } from './clientId';

/**
 * 중앙 axios 클라이언트 — 앱의 모든 API 연결을 한 곳에서 관리한다.
 *
 * - **에러 일원화**: 응답 인터셉터가 비2xx 응답을 표준 `ApiError`로 매핑한다(RFC7807 + code → 사용자 메시지).
 *   같은-origin 백엔드(/api)는 이 계약을 그대로 쓴다. 요청별 폴백 메시지는 config `errorMessage`로 넘긴다.
 * - **외부/커스텀 상태 처리**: 404를 값으로 돌려주거나(placeSearch·shareSession) 자체 에러를 던지는 서비스는
 *   요청에 `validateStatus: () => true`를 줘 인터셉터 매핑을 건너뛰고 상태를 직접 분기한다(기존 동작 보존).
 * - **테스트 주입성**: 서비스는 `httpClient?: AxiosInstance` DI를 받는다. 테스트는 `createHttpClient({ adapter })`로
 *   목 어댑터를 단 인스턴스를 주입한다(인터셉터도 함께 붙어 에러 매핑까지 검증된다).
 * - **관리자 인증(확장)**: `createAdminHttpClient`는 Bearer 자동 첨부 + 401 시 refresh 1회(single-flight) 재시도를
 *   더한 별도 인스턴스를 만든다. 일반 앱 `httpClient`/`createHttpClient`는 이 확장에 영향받지 않는다(동작 불변).
 */

declare module 'axios' {
  // 요청별로 인터셉터에 넘기는 폴백 에러 메시지(비2xx → ApiError 매핑 시 사용).
  export interface AxiosRequestConfig {
    errorMessage?: string;
  }
}

interface RetriableRequestConfig extends InternalAxiosRequestConfig {
  _adminRetried?: boolean; // 401 재시도를 한 번 한 요청에만 붙는다
}

/** 비2xx(서버 응답 있음) → 표준 ApiError 매핑 인터셉터를 인스턴스에 단다. 프로덕션·테스트가 같은 매핑을 공유한다. */
export function attachApiErrorInterceptor(instance: AxiosInstance): AxiosInstance {
  instance.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
      // 서버가 응답을 준 비2xx만 표준 ApiError로 매핑한다. 네트워크/타임아웃/취소는 원본을 보존한다.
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

/**
 * 요청 취소(사용자 화면 이동·언마운트로 AbortController abort)인지 판별한다.
 * axios 취소(`CanceledError`, DOMException 아님)와 fetch/네이티브 `AbortError`를 **모두** 포괄한다.
 * 취소는 실패가 아니라 정상 흐름이므로 호출부가 조용히 무시(로깅·에러상태 설정 안 함)하는 데 쓴다.
 */
export function isCanceledRequest(error: unknown): boolean {
  return axios.isCancel(error) || (error instanceof DOMException && error.name === 'AbortError');
}

/** 표준 인터셉터(에러 → ApiError)를 단 axios 인스턴스를 만든다. 프로덕션·테스트가 같은 매핑을 공유한다. */
export function createHttpClient(config?: AxiosRequestConfig): AxiosInstance {
  return attachApiErrorInterceptor(axios.create(config));
}

/** 앱 공용 클라이언트. baseURL은 두지 않는다 — 같은-origin(/api·/share)은 상대경로, 외부는 서비스가 절대 URL을 준다. */
export const httpClient: AxiosInstance = createHttpClient();

// 서버 요청 로그에 누가 불렀는지 남길 익명 client-id를 앱 공용 클라이언트 요청에만 부착한다(비PII).
// createHttpClient(테스트·범용)·adminHttpClient에는 붙이지 않는다 — 테스트 hermetic 유지.
httpClient.interceptors.request.use((requestConfig) => {
  try {
    requestConfig.headers.set('X-Client-Id', getClientId());
  } catch {
    // 헤더 부착 실패(스토리지/crypto 예외)는 요청을 막지 않는다. 관측용 부가 정보일 뿐이다.
  }
  return requestConfig;
});

/**
 * 관리자 인증 클라이언트가 토큰 저장소·리프레시 서비스에 연결되는 훅 모음(DI).
 * httpClient 계층을 특정 기능(admin)에 결합하지 않도록, 토큰 읽기/리프레시/정리를 주입받는다.
 */
export interface AdminAuthHooks {
  getAccessToken: () => string | null;
  getRefreshToken: () => string | null;
  /** refreshToken으로 새 토큰쌍을 받아온다. 저장은 이 구현이 담당한다. */
  refresh: (refreshToken: string) => Promise<{ accessToken: string; refreshToken: string }>;
  /** refresh 불가/실패로 세션을 버릴 때(토큰 clear 등). 이후 요청은 401 ApiError로 표면화된다. */
  onAuthCleared: () => void;
}

/**
 * 관리자 요청 전용 axios 인스턴스. 일반 `httpClient`와 분리돼 앱 요청 동작에 영향이 없다.
 *
 * - **요청**: 저장된 accessToken을 `Authorization: Bearer …`로 자동 첨부.
 * - **401 응답**: refresh 1회 시도(**single-flight** — 동시 401 다발도 리프레시는 1번만). 성공 시 원요청을 1회 재시도,
 *   실패/토큰없음이면 `onAuthCleared` 후 원 401을 전파.
 * - 마지막에 표준 ApiError 인터셉터를 달아, 리프레시 인터셉터가 처리하지 못한 비2xx는 앱과 동일하게 ApiError가 된다
 *   (응답 인터셉터는 등록 순서대로 실행되므로 refresh가 먼저, ApiError 매핑이 나중).
 */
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

  // 동시 401들이 공유하는 진행 중 리프레시(중복 리프레시 방지). 완료되면 null로 되돌린다.
  let refreshInFlight: Promise<string> | null = null;

  instance.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      // 요청을 만들기 전에 끊긴 오류에는 config 가 없다.
      const original: RetriableRequestConfig | undefined = error.config;
      // 401이 아니거나, config가 없거나, 이미 재시도한 요청이면 그대로 전파(무한 루프 차단).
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
        // 리프레시 실패 → 세션 정리. 원 401을 전파(ApiError 인터셉터가 최종 매핑).
        hooks.onAuthCleared();
        return Promise.reject(error);
      }
    },
  );

  return attachApiErrorInterceptor(instance);
}
