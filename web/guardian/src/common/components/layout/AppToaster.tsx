import { Toaster } from 'sonner';
import type { ReactElement } from 'react';

/** 앱 공통 토스트 컨테이너 — 세 번들(사용자·관리자·보호자)이 같은 톤을 쓴다. 알림 발신은 utils/notify 경유. */
export function AppToaster({ bottomGap = false }: { bottomGap?: boolean }): ReactElement {
  return (
    <Toaster
      position="bottom-center"
      toastOptions={{
        style: {
          background: '#334155', // slate-700
          color: '#f8fafc', // slate-50
          border: '1px solid #475569', // slate-600
          borderRadius: '16px',
        },
        ...(bottomGap ? { className: 'mb-8' } : {}),
      }}
    />
  );
}
