import { describe, it, expect } from 'vitest';
import { renderToString } from 'react-dom/server';
import { StatusOverlay } from './StatusOverlay';

describe('StatusOverlay', () => {
  it('testid·제목·설명·아이콘을 중앙 오버레이로 표시한다', () => {
    const html: string = renderToString(
      <StatusOverlay
        testid="guardian-loading"
        icon={<span>ICON</span>}
        title="위치를 불러오는 중"
        desc="잠시만 기다려 주세요."
      />,
    );
    expect(html).toContain('data-testid="guardian-loading"');
    expect(html).toContain('위치를 불러오는 중');
    expect(html).toContain('잠시만 기다려 주세요.');
    expect(html).toContain('ICON');
    // 전체를 덮는 오버레이 셸.
    expect(html).toContain('absolute inset-0');
  });
});
