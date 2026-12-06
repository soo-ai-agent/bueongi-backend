import { ShieldCheck } from 'lucide-react';
import { Button } from '../../common/components/ui/Button';
import { useAdminLogin } from '../hooks/useAdminLogin';
import type { ReactElement } from 'react';
import type { AdminLoginState } from '../hooks/useAdminLogin';

/**
 * 관리자 로그인 화면(`/admin/login`). 성공 시 토큰을 저장한 뒤 `/admin`으로 이동한다.
 */
export function AdminLogin(): ReactElement {
  const { loginId, password, submitting, canSubmit, error, changeLoginId, changePassword, submit }: AdminLoginState =
    useAdminLogin();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-8">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-400">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold text-slate-50">관리자 로그인</h1>
          <p className="text-sm text-slate-400">외부 API 접속 내역을 확인하려면 로그인하세요.</p>
        </div>

        <form onSubmit={(event) => void submit(event)} className="space-y-3" data-testid="admin-login-form">
          <input
            type="text"
            autoComplete="username"
            placeholder="관리자 아이디"
            value={loginId}
            onChange={(event) => changeLoginId(event.target.value)}
            className="w-full rounded-2xl border border-slate-600 bg-slate-900 px-4 py-3 text-slate-50 placeholder:text-slate-500 outline-none focus:border-blue-400"
          />
          <input
            type="password"
            autoComplete="current-password"
            placeholder="비밀번호"
            value={password}
            onChange={(event) => changePassword(event.target.value)}
            className="w-full rounded-2xl border border-slate-600 bg-slate-900 px-4 py-3 text-slate-50 placeholder:text-slate-500 outline-none focus:border-blue-400"
          />

          {error && (
            <p data-testid="admin-login-error" className="text-sm text-red-400">
              {error}
            </p>
          )}

          <Button type="submit" fullWidth disabled={!canSubmit}>
            {submitting ? '로그인 중…' : '로그인'}
          </Button>
        </form>
      </div>
    </div>
  );
}
