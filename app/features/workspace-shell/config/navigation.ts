import {
  ArrowLeftRight,
  BadgePercent,
  Banknote,
  Calculator,
  Calendar,
  CalendarClock,
  Coins,
  FileText,
  HandCoins,
  Home,
  House,
  Info,
  Landmark,
  Languages,
  NotebookPen,
  Receipt,
  ReceiptText,
  Settings,
  Type,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type NavIconTone = "rose" | "sky" | "emerald" | "violet" | "amber";

export interface AppNavItem {
  id: string;
  label: string;
  to: string;
  icon: LucideIcon;
  description?: string;
  tone?: NavIconTone;
  children?: readonly AppNavItem[];
}

export const HOME_NAV_ITEM: AppNavItem = {
  id: "home",
  label: "Home",
  to: "/",
  icon: Home,
  description: "Workspace overview",
};

export const WORKSPACE_NAV_ITEMS: readonly AppNavItem[] = [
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
        description: "Monthly expenses and limits",
        tone: "rose",
      },
      {
        id: "assets",
        label: "Assets",
        to: "/finance/assets",
        icon: Coins,
        description: "Cash, gold, land, net worth",
        tone: "amber",
      },
      {
        id: "salary-tax",
        label: "Salary & Tax",
        to: "/finance/salary-tax",
        icon: BadgePercent,
        description: "Take-home estimator",
        tone: "emerald",
      },
      {
        id: "vat-tds",
        label: "VAT & TDS",
        to: "/finance/vat-tds",
        icon: Receipt,
        description: "Rates and TDS slabs",
        tone: "violet",
      },
      {
        id: "loan-emi",
        label: "Loan & Interest",
        to: "/finance/emi",
        icon: HandCoins,
        description: "Interest and schedule",
        tone: "rose",
      },
    ],
  },
  {
    id: "billing",
    label: "Billing",
    to: "/invoices",
    icon: ReceiptText,
    children: [
      {
        id: "invoices",
        label: "Invoices",
        to: "/invoices",
        icon: FileText,
        description: "Invoices, quotations, and proforma",
        tone: "sky",
      },
      {
        id: "rent",
        label: "Rent",
        to: "/rent",
        icon: House,
        description: "Monthly rent, bills, and unpaid khata",
        tone: "emerald",
      },
    ],
  },
  {
    id: "notes",
    label: "Notes",
    to: "/notes",
    icon: NotebookPen,
    description: "Markdown notes",
    tone: "amber",
  },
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
        description: "BS / AD calendar",
        tone: "sky",
      },
      {
        id: "date-converter",
        label: "Converter",
        to: "/date-tools/converter",
        icon: ArrowLeftRight,
        description: "Convert BS and AD dates",
        tone: "violet",
      },
      {
        id: "date-calculator",
        label: "Age & Duration",
        to: "/date-tools/calculator",
        icon: Calculator,
        description: "Age and duration between dates",
        tone: "sky",
      },
    ],
  },
  {
    id: "text-tools",
    label: "Text Tools",
    to: "/tools/preeti-unicode",
    icon: Type,
    children: [
      {
        id: "preeti-unicode",
        label: "Preeti ↔ Unicode",
        to: "/tools/preeti-unicode",
        icon: Languages,
        description: "Convert Preeti and Nepali Unicode",
        tone: "violet",
      },
      {
        id: "number-to-words",
        label: "Number to Words",
        to: "/tools/number-to-words",
        icon: Banknote,
        description: "Cheque words in English & Nepali",
        tone: "emerald",
      },
    ],
  },
];

export const SYSTEM_NAV_ITEMS: readonly AppNavItem[] = [
  {
    id: "settings",
    label: "Settings",
    to: "/settings",
    icon: Settings,
    description: "Preferences and data backup",
  },
  {
    id: "about",
    label: "About",
    to: "/about",
    icon: Info,
    description: "Privacy, license, and app info",
  },
];

const ALL_NAV_ITEMS: readonly AppNavItem[] = [
  HOME_NAV_ITEM,
  ...WORKSPACE_NAV_ITEMS,
  ...SYSTEM_NAV_ITEMS,
];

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

/** Leaf workspace apps after applying Settings visibility (parents are not listed). */
export function listVisibleWorkspaceLeaves(hiddenIds: ReadonlySet<string>): AppNavItem[] {
  return filterVisibleNavItems(WORKSPACE_NAV_ITEMS, hiddenIds).flatMap((item) =>
    item.children && item.children.length > 0 ? [...item.children] : [item],
  );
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
