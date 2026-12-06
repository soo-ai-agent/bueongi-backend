import { type ReactNode } from 'react';
import type { ReactElement } from 'react';

/**
 * 지도/콘텐츠 전체를 덮는 상태 안내 오버레이(로딩·대기·만료 등) — 아이콘·제목·설명을 받아 중앙에 표시한다.
 * 도메인 무관 공용 셸. 보호자 공유(GuardianShare)·발신자 미리보기(SharePreview) 등 여러 화면이 공유한다.
 */
export function StatusOverlay({
  testid,
  icon,
  title,
  desc,
  action,
}: {
  testid: string;
  icon: ReactNode;
  title: string;
  desc: string;
  action?: ReactNode; // 재시도처럼 사용자가 할 일이 있는 상태에서만 넘긴다
}): ReactElement {
  return (
    <div
      data-testid={testid}
      className="absolute inset-0 z-30 flex items-center justify-center bg-slate-800/85 backdrop-blur-sm"
    >
      <div className="flex flex-col items-center gap-3 text-center px-8">
        {icon}
        <h2 className="text-slate-50 font-bold text-xl">{title}</h2>
        <p className="text-slate-300 text-sm">{desc}</p>
        {action}
      </div>
    </div>
  );
}
