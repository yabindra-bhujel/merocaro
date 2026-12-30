import {
  Calendar,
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
}

export const WORKSPACE_NAV_ITEMS: readonly AppNavItem[] = [
  {
    id: "calendar",
    label: "Calendar",
    to: "/calendar",
    icon: Calendar,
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

export function findNavItemByPath(pathname: string): AppNavItem | undefined {
  return ALL_NAV_ITEMS.find(
    (item) => pathname === item.to || pathname.startsWith(`${item.to}/`),
  );
}
