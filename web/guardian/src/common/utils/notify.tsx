import { CheckCircle2, MapPin, Navigation2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { toast } from 'sonner';
import { NotifyIcon } from '../enums/notify';

const ERROR_DETAIL_DURATION_MS: number = 10_000;

const ICONS: Record<NotifyIcon, ReactNode> = {
  [NotifyIcon.CHECK]: <CheckCircle2 className="w-5 h-5 text-emerald-400" />,
  [NotifyIcon.PLACE]: <MapPin className="w-5 h-5 text-emerald-400" />,
  [NotifyIcon.ROUTE]: <Navigation2 className="w-5 h-5 text-emerald-400" />,
};

export interface Notify {
  success(message: string, icon?: NotifyIcon): void; // 안 넘기면 체크 아이콘
  info(message: string): void;
  error(message: string): void;
  errorDetail(title: string, description: string): void;
}

export const notify: Notify = {
  success(message: string, icon: NotifyIcon = NotifyIcon.CHECK): void {
    toast(message, { icon: ICONS[icon] });
  },

  info(message: string): void {
    toast(message);
  },

  error(message: string): void {
    toast.error(message);
  },

  errorDetail(title: string, description: string): void {
    toast.error(title, { description, duration: ERROR_DETAIL_DURATION_MS });
  },
};
