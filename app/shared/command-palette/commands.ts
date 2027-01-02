import type { LucideIcon } from "lucide-react";
import {
  ArrowLeftRight,
  BadgePercent,
  Banknote,
  Calculator,
  Calendar,
  Coins,
  FilePlus2,
  FileText,
  HandCoins,
  Home,
  House,
  Info,
  Languages,
  NotebookPen,
  Percent,
  Plus,
  Receipt,
  Repeat,
  Scale,
  Settings,
  Wallet,
} from "lucide-react";

export type CommandPaletteActionId = "quick-expense" | "quick-note" | "quick-date-convert";

export interface CommandPaletteActionItem {
  id: string;
  kind: "action";
  actionId: CommandPaletteActionId;
  label: string;
  description: string;
  keywords: string;
  icon: LucideIcon;
}

export interface CommandPaletteRouteItem {
  id: string;
  kind: "route";
  label: string;
  description?: string;
  to: string;
  keywords: string;
  icon: LucideIcon;
}

export interface CommandPaletteNoteItem {
  id: string;
  kind: "note";
  label: string;
  description: string;
  to: string;
  keywords: string;
  icon: LucideIcon;
}

export type CommandPaletteItem =
  CommandPaletteActionItem | CommandPaletteRouteItem | CommandPaletteNoteItem;

export const COMMAND_PALETTE_ACTIONS: readonly CommandPaletteActionItem[] = [
  {
    id: "action-quick-expense",
    kind: "action",
    actionId: "quick-expense",
    label: "Add expense",
    description: "Log a quick expense to your budget",
    keywords: "add expense quick budget spend 支出 記録",
    icon: Plus,
  },
  {
    id: "action-quick-note",
    kind: "action",
    actionId: "quick-note",
    label: "New note",
    description: "Create a quick Markdown note",
    keywords: "new note create memo メモ 作成",
    icon: FilePlus2,
  },
  {
    id: "action-quick-date-convert",
    kind: "action",
    actionId: "quick-date-convert",
    label: "BS ↔ AD converter",
    description: "Quickly convert a date between BS and AD",
    keywords: "convert date bs ad nepali 変換 日付",
    icon: ArrowLeftRight,
  },
];

export const COMMAND_PALETTE_ROUTES: readonly CommandPaletteRouteItem[] = [
  {
    id: "home",
    kind: "route",
    label: "Home",
    description: "Workspace overview",
    to: "/",
    keywords: "home start overview dashboard",
    icon: Home,
  },
  {
    id: "calendar",
    kind: "route",
    label: "Calendar",
    description: "BS / AD calendar, Nepal public holidays",
    to: "/calendar",
    keywords: "calendar holidays 祝日 nepali bikram sambat",
    icon: Calendar,
  },
  {
    id: "date-converter",
    kind: "route",
    label: "Date converter",
    description: "Convert between BS and AD dates",
    to: "/date-tools/converter",
    keywords: "convert converter bs ad 変換 nepali date",
    icon: ArrowLeftRight,
  },
  {
    id: "date-calculator",
    kind: "route",
    label: "Age & duration",
    description: "Date difference and age calculator",
    to: "/date-tools/calculator",
    keywords: "age duration calculator 日付",
    icon: Calculator,
  },
  {
    id: "budget",
    kind: "route",
    label: "Budget",
    description: "Monthly expenses and limits",
    to: "/budget",
    keywords: "budget expenses finance",
    icon: Wallet,
  },
  {
    id: "budget-recurring",
    kind: "route",
    label: "Recurring",
    description: "Monthly recurring bills",
    to: "/budget/recurring",
    keywords: "recurring bills monthly rent internet subscription budget 定期",
    icon: Repeat,
  },
  {
    id: "budget-hisab",
    kind: "route",
    label: "Hisab",
    description: "Money lent and borrowed",
    to: "/budget/hisab",
    keywords: "hisab lent borrowed udharo debt people ledger 貸し借り",
    icon: Scale,
  },
  {
    id: "assets",
    kind: "route",
    label: "Assets",
    description: "Cash, bank, gold, land, and net worth",
    to: "/finance/assets",
    keywords: "assets net worth gold land bank cash investment",
    icon: Coins,
  },
  {
    id: "rent",
    kind: "route",
    label: "Rent khata",
    description: "Monthly rent, utility bills, and unpaid balances",
    to: "/rent",
    keywords: "rent khata bhada unpaid billing 家賃",
    icon: House,
  },
  {
    id: "salary-tax",
    kind: "route",
    label: "Salary & tax",
    description: "Nepal income tax estimator",
    to: "/finance/salary-tax",
    keywords: "salary tax payroll",
    icon: BadgePercent,
  },
  {
    id: "vat-tds",
    kind: "route",
    label: "VAT & TDS",
    description: "Nepal 13% VAT add/extract and TDS withholding",
    to: "/finance/vat-tds",
    keywords: "vat tds tax 13% withholding nepal 税",
    icon: Receipt,
  },
  {
    id: "loan-emi",
    kind: "route",
    label: "Loan & EMI",
    description: "Loan EMI and amortization schedule",
    to: "/finance/emi",
    keywords: "loan emi interest mortgage",
    icon: HandCoins,
  },
  {
    id: "loan-interest",
    kind: "route",
    label: "Interest",
    description: "Simple and compound interest calculator",
    to: "/finance/emi/interest",
    keywords: "interest byaj simple compound sood rate 利息",
    icon: Percent,
  },
  {
    id: "invoices",
    kind: "route",
    label: "Invoices",
    description: "A4 invoices, quotations, and proforma bills",
    to: "/invoices",
    keywords: "invoice quotation estimate proforma bill pan vat qr 請求書 見積",
    icon: FileText,
  },
  {
    id: "notes",
    kind: "route",
    label: "Notes",
    description: "Markdown notes and checklists",
    to: "/notes",
    keywords: "notes markdown checklist",
    icon: NotebookPen,
  },
  {
    id: "preeti-unicode",
    kind: "route",
    label: "Preeti ↔ Unicode",
    description: "Convert Preeti, Kantipur, PCS Nepali and Unicode",
    to: "/tools/preeti-unicode",
    keywords: "preeti unicode nepali font kantipur pcs devanagari converter",
    icon: Languages,
  },
  {
    id: "number-to-words",
    kind: "route",
    label: "Number to Words",
    description: "Nepal bank cheque words in English and Nepali",
    to: "/tools/number-to-words",
    keywords: "number words cheque check lakh crore nepali rupees aksharepi",
    icon: Banknote,
  },
  {
    id: "settings",
    kind: "route",
    label: "Settings",
    description: "Preferences and data backup",
    to: "/settings",
    keywords: "settings backup preferences",
    icon: Settings,
  },
  {
    id: "about",
    kind: "route",
    label: "About",
    description: "Privacy, license, and app info",
    to: "/about",
    keywords: "about privacy license version info",
    icon: Info,
  },
];

interface SearchableCommand {
  label: string;
  description?: string;
  keywords: string;
}

function filterByKeywords<T extends SearchableCommand>(items: readonly T[], query: string): T[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return [...items];
  }

  return items.filter((item) => {
    const haystack = `${item.label} ${item.description ?? ""} ${item.keywords}`.toLowerCase();
    return haystack.includes(normalized);
  });
}

export function filterActionCommands(query: string): CommandPaletteActionItem[] {
  return filterByKeywords(COMMAND_PALETTE_ACTIONS, query);
}

export function filterRouteCommands(query: string): CommandPaletteRouteItem[] {
  return filterByKeywords(COMMAND_PALETTE_ROUTES, query);
}
