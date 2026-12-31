import {
  ArrowLeftRight,
  Calculator,
  Calendar,
  CalendarClock,
  CheckSquare,
  FileText,
  Settings,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export interface AppNavItem {
  id: string;
  label: string;
  to: string;
  icon: LucideIcon;
  children?: readonly AppNavItem[];
}

export const WORKSPACE_NAV_ITEMS: readonly AppNavItem[] = [
  {
    id: "date-tools",
    label: "Date Tools",
    to: "/calendar",
    icon: CalendarClock,
    children: [
      {
        id: "calendar",
        label: "Calendar",
        to: "/calendar",
        icon: Calendar,
      },
      {
        id: "date-converter",
        label: "Converter",
        to: "/date-tools/converter",
        icon: ArrowLeftRight,
      },
      {
        id: "date-calculator",
        label: "Age & Duration",
        to: "/date-tools/calculator",
        icon: Calculator,
      },
    ],
  },
  {
    id: "tasks",
    label: "Tasks",
    to: "/tasks",
    icon: CheckSquare,
  },
  {
    id: "budget",
    label: "Budget",
    to: "/budget",
    icon: Wallet,
  },
  {
    id: "notes",
    label: "Notes",
    to: "/notes",
    icon: FileText,
  },
];

export const SYSTEM_NAV_ITEMS: readonly AppNavItem[] = [
  {
    id: "settings",
    label: "Settings",
    to: "/settings",
    icon: Settings,
  },
];

const ALL_NAV_ITEMS: readonly AppNavItem[] = [
  ...WORKSPACE_NAV_ITEMS,
  ...SYSTEM_NAV_ITEMS,
];

function matchesPath(pathname: string, target: string): boolean {
  return pathname === target || pathname.startsWith(`${target}/`);
}

export function findNavItemByPath(pathname: string): AppNavItem | undefined {
  for (const item of ALL_NAV_ITEMS) {
    if (item.children) {
      const child = item.children.find((sub) => matchesPath(pathname, sub.to));
      if (child) {
        return child;
      }
    }
    if (matchesPath(pathname, item.to)) {
      return item;
    }
  }
  return undefined;
}
