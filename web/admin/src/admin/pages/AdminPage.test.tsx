import { describe, expect, it, vi, type Mock } from 'vitest';
import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { AdminPage } from './AdminPage';
import { ActiveUsersPage } from './ActiveUsersPage';
import { AdminOverview } from './AdminOverview';
import { OpsPage } from './OpsPage';
import { SafetySpotFillsPage } from './SafetySpotFillsPage';
import { SafetySpotPage } from './SafetySpotPage';
import { SafetySpotRegionsPage } from './SafetySpotRegionsPage';

interface ReloadButtonProps {
  onClick: () => void;
  disabled?: boolean;
}

interface TestIdProps {
  'data-testid'?: string;
  children?: ReactNode;
}

/** AdminPage 는 훅이 없는 순수 함수 컴포넌트라 렌더 트리를 그대로 뒤져 버튼을 찾을 수 있다. */
function findByTestId(node: ReactNode, testId: string): ReactElement | null {
  if (Array.isArray(node)) {
    for (const child of node) {
      const found: ReactElement | null = findByTestId(child as ReactNode, testId);
      if (found) {
        return found;
      }
    }
    return null;
  }
  if (!isValidElement(node)) {
    return null;
  }
  const props: TestIdProps = node.props;
  if (props['data-testid'] === testId) {
    return node;
  }
  return findByTestId(props.children, testId);
}

function renderReloadButton(onReload?: () => void, reloading?: boolean): ReactElement | null {
  const tree: ReactNode = AdminPage({ title: '테스트', onReload, reloading, children: null });
  return findByTestId(tree, 'admin-page-reload');
}

describe('AdminPage 새로고침 버튼', () => {
  it('버튼을 누르면 onReload 를 부른다', () => {
    const reload: Mock = vi.fn();
    const button: ReactElement | null = renderReloadButton(reload);

    expect(button).not.toBeNull();
    (button!.props as ReloadButtonProps).onClick();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('onReload 가 없는 화면에는 버튼을 그리지 않는다', () => {
    expect(renderReloadButton(undefined)).toBeNull();
  });

  it('불러오는 중이면 버튼을 잠그고 회전 아이콘을 보여준다', () => {
    const button: ReactElement | null = renderReloadButton(vi.fn(), true);
    expect((button!.props as ReloadButtonProps).disabled).toBe(true);

    const html: string = renderToString(
      <AdminPage title="테스트" onReload={vi.fn()} reloading>
        {null}
      </AdminPage>,
    );
    expect(html).toContain('animate-spin');
  });

  it('다 불러왔으면 버튼이 눌린다', () => {
    const button: ReactElement | null = renderReloadButton(vi.fn(), false);
    expect((button!.props as ReloadButtonProps).disabled).toBe(false);
  });
});

const DATA_PAGES: [string, () => ReactElement][] = [
  ['개요', () => <AdminOverview />],
  ['시설 현황 종류별', () => <SafetySpotPage />],
  ['시설 현황 지역별', () => <SafetySpotRegionsPage />],
  ['시설 현황 외부 수집', () => <SafetySpotFillsPage />],
  ['이동 중 사용자', () => <ActiveUsersPage />],
  ['위치공유', () => <OpsPage />],
];

// renderToString 은 useEffect 를 실행하지 않으므로 네트워크 없이 초기 로딩 상태만 그린다.
describe('데이터 화면은 모두 새로고침 버튼을 단다', () => {
  it.each(DATA_PAGES)('%s', (_label, renderPage) => {
    const html: string = renderToString(<MemoryRouter>{renderPage()}</MemoryRouter>);
    expect(html).toContain('admin-page-reload');
  });
});
