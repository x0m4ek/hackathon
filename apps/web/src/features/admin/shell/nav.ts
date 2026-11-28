import {
  CalendarDays,
  Camera,
  DoorOpen,
  LayoutDashboard,
  Mail,
  Map,
  Megaphone,
  Mic2,
  QrCode,
  Radio,
  Settings,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export type EventPageId =
  | 'overview'
  | 'live'
  | 'sessions'
  | 'rooms'
  | 'speakers'
  | 'announcements'
  | 'map'
  | 'share'
  | 'photos'
  | 'emails'
  | 'automations'
  | 'settings';

export interface NavItem {
  id: EventPageId;
  label: string;
  icon: LucideIcon;
}

/** Grouped so the sidebar can show "run the event" apart from "set it up". */
export const EVENT_NAV: { title: string; items: NavItem[] }[] = [
  {
    title: 'Run',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'live', label: 'Live control', icon: Radio },
      { id: 'announcements', label: 'Announcements', icon: Megaphone },
    ],
  },
  {
    title: 'Program',
    items: [
      { id: 'sessions', label: 'Sessions', icon: CalendarDays },
      { id: 'speakers', label: 'Speakers', icon: Mic2 },
      { id: 'rooms', label: 'Rooms & zones', icon: DoorOpen },
      { id: 'map', label: 'Venue map', icon: Map },
    ],
  },
  {
    title: 'Event',
    items: [
      { id: 'share', label: 'Share', icon: QrCode },
      { id: 'photos', label: 'Photos', icon: Camera },
      { id: 'emails', label: 'Emails', icon: Mail },
      { id: 'automations', label: 'Automations', icon: Zap },
      { id: 'settings', label: 'Settings', icon: Settings },
    ],
  },
];

export const eventNavHref = (eventId: string, id: EventPageId): string =>
  id === 'overview' ? `/admin/e/${eventId}` : `/admin/e/${eventId}/${id}`;

/** `pathname` includes the locale prefix (e.g. `/en/admin/e/<id>/sessions`). */
export function navItemActive(pathname: string, eventId: string, id: EventPageId): boolean {
  const base = `/admin/e/${eventId}`;
  const index = pathname.indexOf(base);
  if (index === -1) return false;
  const rest = pathname.slice(index + base.length).replace(/\/$/, '');
  if (id === 'overview') return rest === '';
  return rest === `/${id}` || rest.startsWith(`/${id}/`);
}
