import { describe, it, expect } from 'vitest';
import { renderToString } from 'react-dom/server';
import { ArrowLeft } from 'lucide-react';
import { MapIconButton } from './MapIconButton';

describe('MapIconButton', () => {
  it('공통 셸 클래스 + 전달 className을 합치고 버튼 접근성(type·aria-label)을 갖춘다', () => {
    const html: string = renderToString(
      <MapIconButton
        onClick={() => {}}
        ariaLabel="뒤로 가기"
        testId="x-btn"
        className="p-3 bg-slate-700/90"
      >
        <ArrowLeft />
      </MapIconButton>,
    );
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-label="뒤로 가기"');
    expect(html).toContain('data-testid="x-btn"');
    // 공통 셸(원형·테두리·그림자·블러·눌림)과 사용처 className이 함께 적용된다.
    expect(html).toContain('rounded-full');
    expect(html).toContain('active:scale-95');
    expect(html).toContain('p-3');
    expect(html).toContain('bg-slate-700/90');
  });

  it('ariaPressed를 전달하면 aria-pressed로 반영된다(토글 버튼)', () => {
    const html: string = renderToString(
      <MapIconButton onClick={() => {}} ariaLabel="현 위치" ariaPressed>
        <ArrowLeft />
      </MapIconButton>,
    );
    expect(html).toContain('aria-pressed="true"');
  });
});
