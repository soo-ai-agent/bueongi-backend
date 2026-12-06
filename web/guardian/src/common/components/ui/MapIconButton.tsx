import { type ReactNode } from 'react';
import { cn } from './utils';
import type { ReactElement } from 'react';

/**
 * 지도/콘텐츠 위에 뜨는 원형 반투명 아이콘 버튼 셸(뒤로가기·리센터 등).
 * 공통 시각/동작(원형·반투명 테두리·그림자·블러·눌림 스케일)과 버튼 접근성(type·aria-label)을 한 곳에서 관리한다.
 * 위치/크기/배경·호버 톤 등 화면별 차이는 className으로 흡수한다(각 사용처의 기존 시각을 그대로 유지).
 */
interface MapIconButtonProps {
  onClick: () => void;
  ariaLabel: string;
  children: ReactNode;
  /** 화면별 위치/크기/톤 차이를 흡수(위 컴포넌트 주석 참조). */
  className?: string;
  /** 테스트 식별자 — 계측 대상 버튼만 전달한다. */
  testId?: string;
  /** 토글 성격 버튼(리센터 등)만 전달 — 일반 버튼은 aria-pressed 미노출. */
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
