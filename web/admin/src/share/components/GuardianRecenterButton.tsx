/** 우하단 플로팅 리센터 버튼 — 보호자가 옮긴 지도를 한 번의 탭으로 공유자의 최신 위치로 되돌린다. */
import { LocateFixed } from 'lucide-react';
import { MapIconButton } from '../../common/components/ui/MapIconButton';
import type { ReactElement } from 'react';

export function GuardianRecenterButton({ onClick }: { onClick: () => void }): ReactElement {
  return (
    <MapIconButton
      onClick={onClick}
      ariaLabel="공유 중인 사용자 위치로 지도 이동"
      testId="guardian-recenter"
      className="absolute right-4 bottom-4 z-20 w-12 h-12 bg-slate-800/90 text-slate-100 hover:bg-slate-700 transition-colors"
    >
      <LocateFixed className="w-6 h-6" />
    </MapIconButton>
  );
}
