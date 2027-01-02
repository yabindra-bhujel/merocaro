import type { Config } from "@react-router/dev/config";

export default {
  // Statically prerender all static routes for full SEO/OGP support while
  // keeping SPA fallback (__spa-fallback.html) for dynamic routes like /notes/:noteId.
  ssr: false,
  prerender: [
    "/",
    "/calendar",
    "/date-tools/converter",
    "/date-tools/calculator",
    "/budget",
    "/budget/recurring",
    "/budget/hisab",
    "/finance/assets",
    "/finance/salary-tax",
    "/finance/vat-tds",
    "/finance/emi",
    "/finance/emi/interest",
    "/invoices",
    "/rent",
    "/notes",
    "/tools/preeti-unicode",
    "/tools/number-to-words",
    "/settings",
    "/about",
  ],
} satisfies Config;
