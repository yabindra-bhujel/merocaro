# Finance

Local-first budgeting and Nepal-specific financial utilities.

## Structure

```text
app/features/finance/
  budget/          # Monthly expense sheet, Recurring, and Hisab (SQLite WASM + OPFS, AD ↔ BS periods)
  salary-tax/      # Gross-to-net salary, Nepal tax slabs (data/tax-rules.json), SSF/EPF/CIT, rebates
  components/      # Shared Finance shell components (e.g., FinancePlaceholderView)
  utils/           # Shared NPR currency formatting/parsing (currency.ts)
  index.ts         # Public exports
```

Planned tool subfolders (wired as placeholder routes under the collapsible
`Finance` menu in `workspace-shell/config/navigation.ts`):

- `vat-tds/` — VAT (13%) add/extract and TDS withholding rates (`data/tds-rates.json`)
- `emi/` — Loan / EMI monthly payment, total interest, and amortization schedule

## Conventions

- Keep tax slabs, fee brackets, and regulatory rates in validated JSON files
  under each tool's `data/` folder so annual Finance Act updates are reviewable
  one-file PRs (same pattern as `app/features/date-tools/calendar/data/holidays/`).
- Keep calculation logic pure in `utils/` with Vitest coverage for slab
  boundaries and rounding.
- Verify everything with `pnpm typecheck && pnpm test && pnpm build`.
