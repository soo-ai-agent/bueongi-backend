import { cn } from './utils';

export type TagVariant = 'default' | 'mint' | 'blue' | 'yellow' | 'red' | 'outline';

interface TagProps {
  children: React.ReactNode;
  /** 텍스트 앞 작은 아이콘 — 필요한 배지만 전달한다. */
  icon?: React.ReactNode;
  variant: TagVariant;
  /** 호출부별 크기/간격 미세 조정용 — 대부분 미전달. */
  className?: string;
}

export function Tag({ children, icon, variant, className }: TagProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold tracking-wide',
        {
          'bg-slate-600 text-slate-200': variant === 'default',
          'bg-emerald-500/20 text-emerald-300': variant === 'mint',
          'bg-blue-500/20 text-blue-300': variant === 'blue',
          'bg-amber-500/20 text-amber-300': variant === 'yellow',
          'bg-red-500/20 text-red-300': variant === 'red',
          'border border-slate-500 text-slate-200': variant === 'outline'
        },
        className,
      )}
    >
      {icon && <span className="[&>svg]:w-3.5 [&>svg]:h-3.5">{icon}</span>}
      {children}
    </span>
  );
}
