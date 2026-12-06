import { StandardApiErrorCode, ApiErrorKind } from '../enums/apiError';
import { isRecord } from './isRecord';

export interface ApiProblemDetail {
  title?: string; // 서버가 problem+json 을 안 주면 없음
  detail?: string; // 서버가 problem+json 을 안 주면 없음
  code?: string; // 서버가 problem+json 을 안 주면 없음
  errors?: unknown[]; // 필드 검증 실패가 아니면 없음
}

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string; // 네트워크·프록시 오류처럼 problem+json 이 아닌 응답에는 없음
  readonly title?: string; // 위와 같음
  readonly detail?: string; // 위와 같음
  readonly errors?: unknown[]; // 필드 검증 실패가 아니면 없음
  readonly userMessage: string;

  constructor(
    message: string,
    options: ApiProblemDetail & { status: number; userMessage: string },
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = options.status;
    this.code = options.code;
    this.title = options.title;
    this.detail = options.detail;
    this.errors = options.errors;
    this.userMessage = options.userMessage;
  }
}

export interface ApiErrorLogEntry {
  context: string;
  kind: ApiErrorKind;
  status?: number; // kind 가 api 가 아니면 상태코드가 없음
  code?: string; // kind 가 api 가 아니면 코드가 없음
  title?: string; // kind 가 api 가 아니면 제목이 없음
  name?: string; // kind 가 error 가 아니면 예외 이름이 없음
}

const STANDARD_API_ERROR_MESSAGES: Record<StandardApiErrorCode, string> = {
  [StandardApiErrorCode.ORIGIN_REQUIRED]: '현재 위치를 확인한 뒤 다시 시도해 주세요.',
  [StandardApiErrorCode.VALIDATION_FAILED]: '위치 정보가 올바르지 않아요. 목적지를 다시 선택해 주세요.',
  [StandardApiErrorCode.MALFORMED_REQUEST]: '요청 형식이 올바르지 않아요. 다시 시도해 주세요.',
  [StandardApiErrorCode.SAME_ORIGIN_DESTINATION]: '출발지와 도착지가 너무 가까워요. 다른 목적지를 선택해 주세요.',
  [StandardApiErrorCode.TRIP_TOO_FAR]: '현재 위치에서 너무 먼 목적지예요. 가까운 목적지를 다시 선택해 주세요.',
  [StandardApiErrorCode.INVALID_KEYWORD]: '검색어가 올바르지 않아요. 장소 이름을 다시 입력해 주세요.',
};

function extractErrorCode(payload: Record<string, unknown>): string | undefined {
  if (typeof payload.code === 'string') {
    return payload.code;
  }
  if (typeof payload.errorCode === 'string') {
    return payload.errorCode;
  }

  const firstError: unknown = Array.isArray(payload.errors) ? payload.errors[0] : undefined;
  if (isRecord(firstError) && typeof firstError.code === 'string') {
    return firstError.code;
  }

  return undefined;
}

function toProblemDetail(payload: unknown): ApiProblemDetail {
  if (!isRecord(payload)) {
    return {};
  }
  return {
    ...(typeof payload.title === 'string' ? { title: payload.title } : {}),
    ...(typeof payload.detail === 'string' ? { detail: payload.detail } : {}),
    ...(extractErrorCode(payload) ? { code: extractErrorCode(payload) } : {}),
    ...(Array.isArray(payload.errors) ? { errors: payload.errors } : {}),
  };
}

async function readProblemDetail(response: Response): Promise<ApiProblemDetail> {
  const text: string = await response.text().catch(() => '');
  if (!text.trim()) {
    return {};
  }

  try {
    return toProblemDetail(JSON.parse(text));
  } catch {
    return {};
  }
}

export function getApiErrorUserMessage(error: unknown, fallbackMessage: string): string {
  if (error instanceof ApiError && error.code && error.code in STANDARD_API_ERROR_MESSAGES) {
    return error.userMessage;
  }
  return fallbackMessage;
}

export function toApiErrorLogEntry(context: string, error: unknown): ApiErrorLogEntry {
  if (error instanceof ApiError) {
    return {
      context,
      kind: ApiErrorKind.API,
      status: error.status,
      ...(error.code ? { code: error.code } : {}),
      ...(error.title ? { title: error.title } : {}),
    };
  }

  if (error instanceof Error) {
    return {
      context, kind: ApiErrorKind.ERROR, name: error.name
    };
  }

  return {
    context, kind: ApiErrorKind.UNKNOWN
  };
}

function shouldReportApiError(): boolean {
  if (typeof globalThis.location === 'undefined') {
    return false;
  }
  return (
    globalThis.location.hostname === 'localhost' || globalThis.location.hostname === '127.0.0.1'
  );
}

type ApiErrorLogger = (message: string, entry: ApiErrorLogEntry) => void;

interface ReportApiErrorOptions {
  enabled?: boolean; // 안 넘기면 개발 환경으로 판정
  logger?: ApiErrorLogger; // 안 넘기면 console 로 남김
}

export function reportApiError(
  context: string,
  error: unknown,
  options: ReportApiErrorOptions = {},
): void {
  if (!(options.enabled ?? shouldReportApiError())) {
    return;
  }

  const logger: ApiErrorLogger = options.logger ?? console.warn;
  logger('[bueongi-api-error]', toApiErrorLogEntry(context, error));
}

/**
 * 이미 파싱된 응답 본문(axios `response.data` 등)에서 문제 상세를 뽑는다.
 * 문자열이면(비-JSON 오류 바디) JSON 파싱을 시도하고 실패하면 빈 상세로 둔다 — fetch 경로의 readProblemDetail과 동일 규칙.
 */
function toProblemDetailFromData(data: unknown): ApiProblemDetail {
  if (typeof data === 'string') {
    const trimmed: string = data.trim();
    if (!trimmed) {
      return {};
    }
    try {
      return toProblemDetail(JSON.parse(trimmed));
    } catch {
      return {};
    }
  }
  return toProblemDetail(data);
}

function isStandardApiErrorCode(code: string): code is StandardApiErrorCode {
  return code in STANDARD_API_ERROR_MESSAGES;
}

function standardMessageOf(code: string | undefined): string | undefined {
  if (code === undefined || !isStandardApiErrorCode(code)) {
    return undefined;
  }
  return STANDARD_API_ERROR_MESSAGES[code];
}

/**
 * (status, 파싱된 본문, 폴백 메시지) → 표준 ApiError. axios 응답 인터셉터가 비2xx를 이 계약으로 일원화한다.
 * 에러 포맷/코드→메시지 매핑(422/401/403/404/409/500 등)은 fetch 시절 createApiError와 동일하게 보존한다.
 */
export function apiErrorFromResponse(
  status: number,
  data: unknown,
  fallbackMessage: string,
): ApiError {
  const problem: ApiProblemDetail = toProblemDetailFromData(data);
  const standardMessage: string | undefined = standardMessageOf(problem.code);
  const message: string = `${fallbackMessage}: ${status}${problem.code ? ` (${problem.code})` : ''}`;

  return new ApiError(message, {
    status, code: problem.code, title: problem.title, detail: problem.detail,
    errors: problem.errors, userMessage: standardMessage ?? fallbackMessage
  });
}

/**
 * fetch Response → ApiError(레거시 경로). axios 이관 후에는 apiErrorFromResponse를 인터셉터에서 쓰지만,
 * 아직 Response를 직접 다루는 코드가 있으면 이 함수를 통해 동일 결과를 얻는다.
 */
export async function createApiError(
  response: Response,
  fallbackMessage: string,
): Promise<ApiError> {
  const problem: ApiProblemDetail = await readProblemDetail(response);
  const standardMessage: string | undefined = standardMessageOf(problem.code);
  const message: string = `${fallbackMessage}: ${response.status}${problem.code ? ` (${problem.code})` : ''}`;

  return new ApiError(message, {
    status: response.status, code: problem.code, title: problem.title, detail: problem.detail,
    errors: problem.errors, userMessage: standardMessage ?? fallbackMessage
  });
}
