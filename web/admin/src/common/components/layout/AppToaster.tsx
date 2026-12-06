import { Toaster } from 'sonner';
import type { ReactElement } from 'react';

export function AppToaster({ bottomGap = false }: { bottomGap?: boolean }): ReactElement {
  return (
    <Toaster
      position="bottom-center"
      toastOptions={{
        style: {
          background: '#334155',
          color: '#f8fafc',
          border: '1px solid #475569',
          borderRadius: '16px',
        },
        ...(bottomGap ? { className: 'mb-8' } : {}),
      }}
    />
  );
}
