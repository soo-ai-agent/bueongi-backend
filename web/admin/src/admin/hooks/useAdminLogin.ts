import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { AdminResultMessages } from '../enums/admin';
import { loginAdmin, resolveLoginErrorMessage } from '../services/adminAuth';
import type { NavigateFunction } from 'react-router';

export interface AdminLoginState {
  loginId: string;
  password: string;
  submitting: boolean;
  canSubmit: boolean;
  /** 실패 문구가 없는 상태가 정상 — 있을 때만 폼 아래 표시한다. */
  error: string | null;
  changeLoginId: (value: string) => void;
  changePassword: (value: string) => void;
  submit: (event: FormEvent) => Promise<void>;
}

export function useAdminLogin(): AdminLoginState {
  const navigate: NavigateFunction = useNavigate();
  const [loginId, setLoginId] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit: boolean = loginId.trim().length > 0 && password.length > 0 && !submitting;

  const changeLoginId = (value: string): void => {
    setLoginId(value);
  };

  const changePassword = (value: string): void => {
    setPassword(value);
  };

  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (!canSubmit) {
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await loginAdmin(loginId.trim(), password);
      void navigate('/admin', { replace: true });
    } catch (err) {
      setError(resolveLoginErrorMessage(err, AdminResultMessages.LOGIN_FAILED));
    } finally {
      setSubmitting(false);
    }
  };

  return { loginId, password, submitting, canSubmit, error, changeLoginId, changePassword, submit };
}
