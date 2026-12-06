import { ChevronLeft } from 'lucide-react';
import { Link } from 'react-router';
import { ShareTrackingView } from '../../share/components/ShareTrackingView';
import { useAdminSharePreview } from '../hooks/useAdminSharePreview';
import type { ShareTracking } from '../../share/hooks/useShareTracking';
import type { ReactElement } from 'react';

export function AdminSharePreview(): ReactElement {
  const screen: ShareTracking = useAdminSharePreview();

  return (
    <div data-testid="admin-share-preview" className="flex flex-col gap-4">
      <Link
        to="/admin/share"
        className="inline-flex items-center gap-1 self-start text-sm font-medium text-slate-300 hover:text-slate-100"
      >
        <ChevronLeft className="h-4 w-4" />
        목록으로
      </Link>
      <div className="h-[calc(100vh-8rem)] overflow-hidden rounded-2xl border border-slate-700">
        <ShareTrackingView screen={screen} />
      </div>
    </div>
  );
}
