import {
  LayoutDashboard,
  Users,
  UserCheck,
  Award,
  FileText,
  CalendarClock,
  Wallet,
  MessageSquareText,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const DASHBOARD_NAV: NavGroup[] = [
  {
    label: "মূল প্যানেল",
    items: [
      {
        title: "ড্যাশবোর্ড",
        href: "/",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    label: "একাডেমিক ও শিক্ষার্থী",
    items: [
      {
        title: "শিক্ষার্থী তালিকা",
        href: "/students",
        icon: Users,
      },
      {
        title: "শিক্ষক ও কর্মচারী",
        href: "/staff",
        icon: UserCheck,
      },
      {
        title: "ফলাফল ব্যবস্থাপনা",
        href: "/results",
        icon: Award,
      },
      {
        title: "ক্লাস ও পরীক্ষার রুটিন",
        href: "/routines",
        icon: CalendarClock,
      },
    ],
  },
  {
    label: "অফিস ও ডকুমেন্ট",
    items: [
      {
        title: "প্যাড ও সনদপত্র",
        href: "/documents",
        icon: FileText,
      },
    ],
  },
  {
    label: "অর্থ ও যোগাযোগ",
    items: [
      {
        title: "আয়-ব্যয় হিসাব",
        href: "/accounting",
        icon: Wallet,
      },
      {
        title: "বাল্ক এসএমএস",
        href: "/sms",
        icon: MessageSquareText,
      },
    ],
  },
  {
    label: "সিস্টেম",
    items: [
      {
        title: "প্রতিষ্ঠান সেটিংস",
        href: "/settings",
        icon: Settings,
      },
    ],
  },
];
