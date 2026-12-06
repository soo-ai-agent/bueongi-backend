import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { SafetySpotUploadPanel } from './SafetySpotUploadPanel';

describe('SafetySpotUploadPanel 초기 상태', () => {
  it('종류 선택지·파일 입력·업로드 버튼과 안내를 렌더한다', () => {
    const html: string = renderToString(<SafetySpotUploadPanel />);
    expect(html).toContain('admin-safety-spot-upload');
    expect(html).toContain('CSV 업로드로 시설 데이터 갱신');
    expect(html).toContain('공공데이터 표준 CSV');
    for (const type of ['cctv', 'lamp', 'emergency_bell', 'safehouse', 'police']) {
      expect(html).toContain(`safetySpot-upload-type-${type}`);
    }
    expect(html).toContain('safety-spot-upload-file');
    expect(html).toContain('safety-spot-upload-submit');
  });

  it('파일 미선택 시 업로드 버튼이 비활성이다', () => {
    const html: string = renderToString(<SafetySpotUploadPanel />);
    expect(html).toMatch(/safety-spot-upload-submit[^>]*disabled/);
  });

  it('CCTV가 기본 선택(aria-pressed)이다', () => {
    const html: string = renderToString(<SafetySpotUploadPanel />);
    expect(html).toMatch(/safetySpot-upload-type-cctv[^>]*aria-pressed="true"/);
  });
});
