/** 상단 헤더 — 제목과 상태별 부제(실시간 갱신 약속은 live에서만)를 표시한다. */
import { MapPin } from 'lucide-react';
import { headerSubtitle } from '../lib/guardianShareModel';
import type { ReactElement } from 'react';
import type { GuardianState } from '../enums/guardian';

export function GuardianShareHeader({ state }: { state: GuardianState }): ReactElement {
  return (
    <header className="px-4 py-4 pt-6 border-b border-slate-700 bg-slate-800">
      <div className="flex items-center gap-2">
        <MapPin className="w-5 h-5 text-blue-300" />
        <h1 className="text-lg font-bold text-slate-50">실시간 위치 공유</h1>
      </div>
      <p className="text-slate-400 text-sm mt-1">{headerSubtitle(state)}</p>
    </header>
  );
}
