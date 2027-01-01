import type { AssetCategory } from "../types";

export const CATEGORY_BADGE: Record<AssetCategory, string> = {
  cash: "bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:text-emerald-400",
  bank: "bg-sky-500/10 text-sky-700 ring-sky-500/20 dark:text-sky-400",
  gold: "bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-400",
  land: "bg-lime-500/10 text-lime-700 ring-lime-500/20 dark:text-lime-400",
  vehicle: "bg-violet-500/10 text-violet-700 ring-violet-500/20 dark:text-violet-400",
  investment: "bg-indigo-500/10 text-indigo-700 ring-indigo-500/20 dark:text-indigo-400",
  other: "bg-muted text-muted-foreground ring-border",
};

export const HISAB_BADGE = "bg-teal-500/10 text-teal-700 ring-teal-500/20 dark:text-teal-400";

export const SLICE_BG: Record<string, string> = {
  cash: "bg-emerald-500",
  bank: "bg-sky-500",
  gold: "bg-amber-500",
  land: "bg-lime-500",
  vehicle: "bg-violet-500",
  investment: "bg-indigo-500",
  other: "bg-muted-foreground",
  hisab: "bg-teal-500",
};

export const SLICE_FILL: Record<string, string> = {
  cash: "fill-emerald-500",
  bank: "fill-sky-500",
  gold: "fill-amber-500",
  land: "fill-lime-500",
  vehicle: "fill-violet-500",
  investment: "fill-indigo-500",
  other: "fill-muted-foreground",
  hisab: "fill-teal-500",
};
