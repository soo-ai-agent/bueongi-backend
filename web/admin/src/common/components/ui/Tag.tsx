import { cn } from './utils';
import type { ReactElement } from 'react';
import { TagVariant } from '../../enums/tag';

const VARIANT_CLASS: Record<TagVariant, string> = {
  [TagVariant.DEFAULT]: 'bg-slate-600 text-slate-200',
  [TagVariant.MINT]: 'bg-emerald-500/20 text-emerald-300',
  [TagVariant.BLUE]: 'bg-blue-500/20 text-blue-300',
  [TagVariant.YELLOW]: 'bg-amber-500/20 text-amber-300',
  [TagVariant.RED]: 'bg-red-500/20 text-red-300',
  [TagVariant.OUTLINE]: 'border border-slate-500 text-slate-200',
};

export interface TagBadge {
  variant: TagVariant;
  label: string;
}

interface TagProps {
  children: React.ReactNode;
  icon?: React.ReactNode;
  variant: TagVariant;
  className?: string;
}

export function Tag({ children, icon, variant, className }: TagProps): ReactElement {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold tracking-wide',
        VARIANT_CLASS[variant],
        className,
      )}
    >
      {icon && <span className="[&>svg]:w-3.5 [&>svg]:h-3.5">{icon}</span>}
      {children}
    </span>
  );
}
