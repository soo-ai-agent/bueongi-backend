import { type ReactNode } from 'react';
import { cn } from './utils';
import type { ReactElement } from 'react';

interface MapIconButtonProps {
  onClick: () => void;
  ariaLabel: string;
  children: ReactNode;
  className?: string;
  testId?: string;
  ariaPressed?: boolean;
}

export function MapIconButton({
  onClick,
  ariaLabel,
  children,
  className,
  testId,
  ariaPressed,
}: MapIconButtonProps): ReactElement {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      aria-pressed={ariaPressed}
      data-testid={testId}
      className={cn(
        'inline-flex items-center justify-center rounded-full border border-slate-600 shadow-lg backdrop-blur-md active:scale-95',
        className,
      )}
    >
      {children}
    </button>
  );
}
