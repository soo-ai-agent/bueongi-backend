import { LogOut } from 'lucide-react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { cn } from '../../common/components/ui/utils';
import { ADMIN_NAV } from '../lib/adminNav';
import { isNavItemOpen } from '../lib/adminNavState';
import { tokenStore } from '../lib/tokenStore';
import { useAdminSessionExpiry } from '../hooks/useAdminSessionExpiry';
import type { ReactElement } from 'react';
import type { NavigateFunction } from 'react-router';
import type { AdminNavItem } from '../lib/adminNav';

function navLinkClass({ isActive }: { isActive: boolean }): string {
  return cn(
    'flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
    isActive
      ? 'bg-slate-700 text-slate-50'
      : 'text-slate-300 hover:bg-slate-800 hover:text-slate-100',
  );
}

function childLinkClass({ isActive }: { isActive: boolean }): string {
  return cn(
    'block rounded-lg py-1.5 pl-3 pr-2 text-sm transition-colors',
    isActive ? 'text-emerald-300' : 'text-slate-400 hover:text-slate-200',
  );
}

export function AdminShell(): ReactElement {
  const navigate: NavigateFunction = useNavigate();
  const pathname: string = useLocation().pathname;
  useAdminSessionExpiry();

  const handleLogout = (): void => {
    tokenStore.clear();
    void navigate('/admin/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-slate-700 bg-slate-900/95 px-4 py-4 backdrop-blur sm:px-6">
        <h1 className="text-lg font-bold text-slate-50 sm:text-xl">부엉이 관리자</h1>
        <button
          type="button"
          onClick={handleLogout}
          data-testid="admin-logout"
          aria-label="로그아웃"
          className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-slate-300 hover:bg-slate-700 hover:text-slate-50"
        >
          <LogOut className="h-4 w-4" />
          로그아웃
        </button>
      </header>

      <div className="flex flex-1 flex-col lg:flex-row">
        <nav
          data-testid="admin-nav"
          aria-label="관리자 메뉴"
          className="border-b border-slate-700 lg:w-56 lg:shrink-0 lg:border-b-0 lg:border-r"
        >
          <ul className="flex gap-1 overflow-x-auto p-3 lg:flex-col lg:overflow-visible">
            {ADMIN_NAV.map(({ to, label, icon: Icon, end, children }: AdminNavItem) => (
              <li key={to}>
                <NavLink to={to} end={end ?? children !== undefined} className={navLinkClass}>
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="whitespace-nowrap">{label}</span>
                </NavLink>
                {children && isNavItemOpen(pathname, to) ? (
                  <ul className="mt-0.5 ml-6 hidden border-l border-slate-800 lg:block">
                    {children.map((child) => (
                      <li key={child.to}>
                        <NavLink to={child.to} end className={childLinkClass}>
                          {child.label}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        </nav>

        <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
