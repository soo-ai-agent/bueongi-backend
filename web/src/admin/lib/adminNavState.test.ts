import { describe, expect, it } from 'vitest';
import { isNavItemOpen } from './adminNavState';
import { ADMIN_NAV } from './adminNav';

describe('메뉴 펼침 판정', () => {
  it('그 메뉴이거나 하위 화면일 때 펼친다', () => {
    expect(isNavItemOpen('/admin/safetySpots', '/admin/safetySpots')).toBe(true);
    expect(isNavItemOpen('/admin/safetySpots/regions', '/admin/safetySpots')).toBe(true);
  });

  /** '/admin/share' 가 '/admin/shareholders' 까지 열면 엉뚱한 메뉴가 펼쳐진다. */
  it('접두만 같은 다른 경로는 펼치지 않는다', () => {
    expect(isNavItemOpen('/admin/shareholders', '/admin/share')).toBe(false);
    expect(isNavItemOpen('/admin/slack', '/admin/safetySpots')).toBe(false);
  });
});

describe('메뉴와 URL 구조', () => {
  it('하위 화면의 경로는 부모 경로 아래에 있다', () => {
    for (const item of ADMIN_NAV) {
      for (const child of item.children ?? []) {
        expect(isNavItemOpen(child.to, item.to)).toBe(true);
      }
    }
  });

  it('나눈 메뉴는 첫 하위 항목이 부모와 같은 경로다 — 부모를 눌러도 빈 화면이 아니다', () => {
    for (const item of ADMIN_NAV) {
      if (item.children) {
        expect(item.children[0].to).toBe(item.to);
      }
    }
  });

  it('모든 화면의 경로는 서로 다르다', () => {
    const paths: string[] = [];
    for (const item of ADMIN_NAV) {
      for (const child of item.children ?? []) {
        paths.push(child.to);
      }
      if (!item.children) {
        paths.push(item.to);
      }
    }
    expect(new Set(paths).size).toBe(paths.length);
  });
});