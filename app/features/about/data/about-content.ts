import {
  Database,
  FileJson,
  Lock,
  MessageSquare,
  Scale,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

export const GITHUB_REPO_URL = "https://github.com/yabindra-bhujel/merocaro";
export const GITHUB_ISSUES_URL = `${GITHUB_REPO_URL}/issues`;

export type AboutLinkPart =
  | { kind: "internal"; label: string; to: string }
  | { kind: "external"; label: string; href: string };

export type AboutDescriptionPart = string | AboutLinkPart;

export interface AboutSectionItem {
  id: string;
  icon: LucideIcon;
  title: string;
  description: readonly AboutDescriptionPart[];
}

export interface AboutSection {
  id: string;
  heading: string;
  ariaLabel: string;
  items: readonly AboutSectionItem[];
}

export const ABOUT_OVERVIEW = {
  lead: "merocaro is a free, local-first utility workspace built for Nepal.",
  description:
    "It brings together a BS/AD Nepali calendar, date converter, age & duration calculator, personal budget & hisab tracker, assets & net worth ledger, rent khata, salary & income tax estimator, VAT & TDS calculator, loan EMI & interest calculator, invoices & quotes (A4 PDF export), and Markdown notes — all in one place with no account required.",
} as const;

export const ABOUT_SECTIONS: readonly AboutSection[] = [
  {
    id: "privacy",
    heading: "Privacy & Data",
    ariaLabel: "Privacy and data storage",
    items: [
      {
        id: "local-storage",
        icon: Database,
        title: "Stored locally on your device",
        description: [
          "Your invoices, quotations, notes, budgets, recurring items, hisab records, assets, rent khata, and preferences are saved inside your browser using SQLite (OPFS) and local storage.",
        ],
      },
      {
        id: "no-uploads",
        icon: Lock,
        title: "No accounts, no backend uploads",
        description: [
          "By default, invoices, financial entries, salary inputs, and personal notes never leave your device. If you opt in to Google Drive Sync in ",
          { kind: "internal", label: "Settings", to: "/settings" },
          ", your backup is sent directly to your own Google Drive folder (",
          "drive.file",
          " scope only).",
        ],
      },
      {
        id: "backups",
        icon: FileJson,
        title: "Backups stay in your control",
        description: [
          "Clearing browser site data deletes local data. Visit ",
          { kind: "internal", label: "Settings", to: "/settings" },
          " to enable persistent storage or export and import JSON backups anytime.",
        ],
      },
    ],
  },
  {
    id: "license",
    heading: "License & Disclaimer",
    ariaLabel: "Open source and disclaimer",
    items: [
      {
        id: "open-source",
        icon: ShieldCheck,
        title: "Open source (GNU AGPL-3.0)",
        description: [
          "The source code is public on ",
          { kind: "external", label: "GitHub", href: GITHUB_REPO_URL },
          ".",
        ],
      },
      {
        id: "feedback",
        icon: MessageSquare,
        title: "Feedback & bugs",
        description: [
          "Found a bug or have a suggestion? Open an issue on ",
          { kind: "external", label: "GitHub Issues", href: GITHUB_ISSUES_URL },
          ".",
        ],
      },
      {
        id: "disclaimer",
        icon: Scale,
        title: "Informational estimates",
        description: [
          "Tax, VAT/TDS, loan EMI, and interest calculations are provided for convenience and planning only. Verify official rates and figures with relevant authorities or a qualified advisor before filing or making financial decisions.",
        ],
      },
    ],
  },
];
