import { LayoutDashboard, MapPin, Navigation, Share2 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface AdminNavChild {
  to: string;
  label: string;
}

export interface AdminNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  children?: readonly AdminNavChild[];
}

export const ADMIN_NAV: readonly AdminNavItem[] = [
  { to: '/admin', label: '개요', icon: LayoutDashboard, end: true },
  {
    to: '/admin/safetySpots',
    label: '시설 현황',
    icon: MapPin,
    children: [
      { to: '/admin/safetySpots', label: '종류별' },
      { to: '/admin/safetySpots/regions', label: '지역별' },
      { to: '/admin/safetySpots/upload', label: 'CSV 업로드' },
      { to: '/admin/safetySpots/csv-files', label: 'CSV 파일' },
      { to: '/admin/safetySpots/fills', label: '외부 수집' },
    ],
  },
  { to: '/admin/active-users', label: '이동 중 사용자', icon: Navigation },
  { to: '/admin/share', label: '위치공유', icon: Share2 },
];
