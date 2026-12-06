import { type ReactNode } from 'react';
import type { ReactElement } from 'react';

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
  action?: ReactNode;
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
