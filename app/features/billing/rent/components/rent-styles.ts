export function unpaidAmountClass(unpaid: number): string {
  return unpaid > 0 ? "text-rose-600 dark:text-rose-400" : "text-foreground";
}
