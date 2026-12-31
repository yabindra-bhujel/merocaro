import {
  ArrowLeftRight,
  BadgePercent,
  Calculator,
  Calendar,
  CalendarClock,
  FileText,
  HandCoins,
  Info,
  Landmark,
  NotebookPen,
  Receipt,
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
    id: "finance",
    label: "Finance",
    to: "/budget",
    icon: Landmark,
    children: [
      {
        id: "budget",
        label: "Budget",
        to: "/budget",
        icon: Wallet,
      },
      {
        id: "salary-tax",
        label: "Salary & Tax",
        to: "/finance/salary-tax",
        icon: BadgePercent,
      },
      {
        id: "vat-tds",
        label: "VAT & TDS",
        to: "/finance/vat-tds",
        icon: Receipt,
      },
      {
        id: "loan-emi",
        label: "Loan & Interest",
        to: "/finance/emi",
        icon: HandCoins,
      },
    ],
  },
  {
    id: "invoices",
    label: "Invoices & Quotes",
    to: "/finance/invoices",
    icon: FileText,
  },
  {
    id: "notes",
    label: "Notes",
    to: "/notes",
    icon: NotebookPen,
  },
];

export const SYSTEM_NAV_ITEMS: readonly AppNavItem[] = [
  {
    id: "settings",
    label: "Settings",
    to: "/settings",
    icon: Settings,
  },
  {
    id: "about",
    label: "About",
    to: "/about",
    icon: Info,
  },
];

const ALL_NAV_ITEMS: readonly AppNavItem[] = [...WORKSPACE_NAV_ITEMS, ...SYSTEM_NAV_ITEMS];

function matchesPath(pathname: string, target: string): boolean {
  return pathname === target || pathname.startsWith(`${target}/`);
}

export function filterVisibleNavItems(
  items: readonly AppNavItem[],
  hiddenIds: ReadonlySet<string>,
): AppNavItem[] {
  const visible: AppNavItem[] = [];

  for (const item of items) {
    if (hiddenIds.has(item.id)) {
      continue;
    }

    if (item.children) {
      const children = item.children.filter((child) => !hiddenIds.has(child.id));
      // Hide empty parent groups when every child item is turned off.
      if (children.length === 0) {
        continue;
      }
      visible.push({ ...item, children });
      continue;
    }

    visible.push(item);
  }

  return visible;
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
