/** 지금 보고 있는 화면이 이 메뉴 아래인가 — 하위 목록을 펼칠지 정한다. */
export function isNavItemOpen(pathname: string, itemPath: string): boolean {
  return pathname === itemPath || pathname.startsWith(`${itemPath}/`);
}
