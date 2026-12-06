import { AdminErrorAction } from '../enums/admin';
import { ApiError } from '../../common/utils/apiError';
import { isCanceledRequest } from '../../common/utils/httpClient';

const SESSION_EXPIRED_STATUS: number = 401;

export interface AdminErrorResolution {
  action: AdminErrorAction;
  message: string;
}

export function resolveAdminError(error: unknown, fallbackMessage: string): AdminErrorResolution {
  if (isCanceledRequest(error)) {
    return { action: AdminErrorAction.IGNORE, message: '' };
  }
  if (error instanceof ApiError && error.status === SESSION_EXPIRED_STATUS) {
    return { action: AdminErrorAction.SESSION_EXPIRED, message: '' };
  }
  if (error instanceof ApiError) {
    return { action: AdminErrorAction.SHOW_MESSAGE, message: error.userMessage };
  }
  return { action: AdminErrorAction.SHOW_MESSAGE, message: fallbackMessage };
}
