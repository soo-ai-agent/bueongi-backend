import type { ReactNode } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import type { ReactElement } from 'react';

interface AdminPageProps {
  title: string;
  description?: string;
  onReload?: () => void;
  reloading?: boolean;
  children: ReactNode;
}

export function AdminPage({ title, description, onReload, reloading, children }: AdminPageProps): ReactElement {
  return (
    <section aria-label={title} className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-bold text-slate-50">{title}</h2>
          {description && <p className="text-sm text-slate-400">{description}</p>}
        </div>
        {onReload && (
          <button
            type="button"
            data-testid="admin-page-reload"
            aria-label="새로고침"
            onClick={onReload}
            disabled={reloading}
            className="inline-flex shrink-0 items-center gap-2 rounded-2xl border border-slate-700 bg-slate-800/60 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700 hover:text-slate-50 disabled:pointer-events-none disabled:opacity-50"
          >
            {reloading ? (
              <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            새로고침
          </button>
        )}
      </div>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}
