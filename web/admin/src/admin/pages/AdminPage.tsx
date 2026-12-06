import type { ReactNode } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import type { ReactElement } from 'react';

interface AdminPageProps {
  title: string;
  // 제목만으로 충분한 화면은 설명을 안 준다.
  description?: string;
  // 데이터를 불러오는 화면만 새로고침 버튼을 단다(업로드 폼 등은 다시 부를 것이 없다).
  onReload?: () => void;
  // 불러오는 중이면 버튼을 잠그고 아이콘을 돌린다.
  reloading?: boolean;
  children: ReactNode;
}

/**
 * 관리자 개별 페이지 공용 프레임 — 페이지 타이틀(h2) + 옵션 설명 + 콘텐츠 영역.
 * 각 페이지가 이걸로 감싸 제목·간격을 통일한다(콘텐츠는 기존 패널이 그대로 채운다).
 * onReload 를 주면 제목 옆에 공용 새로고침 버튼이 붙는다 — 화면마다 따로 만들지 않는다.
 */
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
