import { forwardRef } from 'react';
import { cn } from './utils';
import { ButtonVariant, ButtonSize } from '../../enums/button';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** 아래 셋은 선택 — 미전달 시 기본 모양(primary·md·내용 폭)으로 그린다. */
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  [ButtonVariant.PRIMARY]: 'bg-blue-500 text-white hover:bg-blue-400 shadow-sm',
  [ButtonVariant.SECONDARY]: 'bg-slate-600 text-slate-100 hover:bg-slate-500',
  [ButtonVariant.DANGER]: 'bg-red-500/90 text-white hover:bg-red-500 shadow-sm',
  [ButtonVariant.GHOST]: 'hover:bg-slate-600 text-slate-200 hover:text-white',
  [ButtonVariant.OUTLINE]: 'border border-slate-500 bg-transparent text-slate-200 hover:bg-slate-600',
};

const SIZE_CLASS: Record<ButtonSize, string> = {
  [ButtonSize.SM]: 'h-9 px-4 text-sm',
  [ButtonSize.MD]: 'h-12 px-6 text-base',
  // 큰 CTA는 카드 반경(3xl=24px)과 맞춰 화면 위계를 통일한다.
  [ButtonSize.LG]: 'h-14 px-8 text-lg font-semibold rounded-3xl',
  [ButtonSize.ICON]: 'h-12 w-12 rounded-2xl',
};

export const Button: React.ForwardRefExoticComponent<ButtonProps & React.RefAttributes<HTMLButtonElement>> = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = ButtonVariant.PRIMARY, size = ButtonSize.MD, fullWidth, ...props }: ButtonProps, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center rounded-2xl font-medium transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]',
          VARIANT_CLASS[variant],
          SIZE_CLASS[size],
          { 'w-full': fullWidth },
          className,
        )}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';
