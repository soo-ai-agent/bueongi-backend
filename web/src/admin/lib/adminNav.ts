import {
  Bell, LayoutDashboard, MapPin, Navigation, Route, Share2,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface AdminNavChild {
  to: string;
  label: string;
}

export interface AdminNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** index('개요')만 정확 매칭 — 하위 경로에서 active 로 표시되지 않게 한다. */
  end?: boolean;
  /** 한 화면에 쌓여 있던 것을 나눈 하위 화면들. 없으면 단일 화면이다. */
  children?: readonly AdminNavChild[];
}

/** 좌측 메뉴 = URL 구조. 화면을 나누면 여기와 라우터를 같이 고친다. */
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
      { to: '/admin/safetySpots/fetches', label: '외부 수집' },
    ],
  },
  { to: '/admin/slack', label: 'Slack 설정', icon: Bell },
  { to: '/admin/active-users', label: '이동 중 사용자', icon: Navigation },
  {
    to: '/admin/share',
    label: '위치공유·알림',
    icon: Share2,
    children: [
      { to: '/admin/share', label: '위치공유' },
      { to: '/admin/share/alerts', label: '장애 알림' },
    ],
  },
];
