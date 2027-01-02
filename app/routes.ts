import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

export default [
  layout("routes/layout.tsx", [
    index("routes/home.tsx"),
    route("calendar", "routes/calendar.tsx"),
    route("date-tools", "routes/date-tools.tsx"),
    route("date-tools/converter", "routes/date-tools-converter.tsx"),
    route("date-tools/calculator", "routes/date-tools-calculator.tsx"),
    route("budget", "routes/budget.tsx"),
    route("budget/recurring", "routes/budget-recurring.tsx"),
    route("budget/hisab", "routes/budget-hisab.tsx"),
    route("finance/assets", "routes/finance-assets.tsx"),
    route("finance/salary-tax", "routes/finance-salary-tax.tsx"),
    route("finance/vat-tds", "routes/finance-vat-tds.tsx"),
    route("finance/emi", "routes/finance-emi.tsx"),
    route("finance/emi/interest", "routes/finance-interest.tsx"),
    route("invoices", "routes/invoices.tsx"),
    route("invoices/:docId", "routes/invoice-detail.tsx"),
    route("rent", "routes/rent.tsx"),
    route("notes", "routes/notes.tsx"),
    route("notes/:noteId", "routes/note-detail.tsx"),
    route("tools/preeti-unicode", "routes/tools-preeti-unicode.tsx"),
    route("tools/number-to-words", "routes/tools-number-to-words.tsx"),
    route("settings", "routes/settings.tsx"),
    route("about", "routes/about.tsx"),
  ]),
] satisfies RouteConfig;
