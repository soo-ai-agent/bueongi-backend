import { ChevronLeft } from 'lucide-react';
import { Link } from 'react-router';
import { ShareTrackingView } from '../../share/components/ShareTrackingView';
import { useAdminSharePreview } from '../hooks/useAdminSharePreview';
import type { ShareTrackingScreen } from '../../share/hooks/useShareTracking';
import type { ReactElement } from 'react';

/**
 * 관리자 — 활성 공유 세션의 실시간 위치 상세(앱 내 라우트 `/admin/share/sessions/:token`).
 *
 * 보호자 화면과 **별개의 화면**이다: 데이터는 자기 훅([useAdminSharePreview])이 관리자 오리진에서
 * 받고(비집계·세션 만료 시 로그인 복귀), 보이는 것만 [ShareTrackingView] 를 함께 써서 겉모습이 같다.
 *
 * ShareTrackingView 루트는 h-full이므로, AdminShell 콘텐츠 영역 안에서 지도가 접히지 않도록
 * 명시적 높이 컨테이너로 감싼다.
 */
export function AdminSharePreview(): ReactElement {
  const screen: ShareTrackingScreen = useAdminSharePreview();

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
