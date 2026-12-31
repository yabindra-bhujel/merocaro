# Finance

Local-first budgeting and Nepal-specific financial utilities.

## Structure

```text
app/features/finance/
  budget/          # Monthly expense sheet (SQLite WASM + OPFS, AD ↔ BS periods)
  index.ts         # Public exports: BudgetView
```

Planned tool subfolders (add once implemented; promote `Budget` into a
collapsible `Finance` parent in `workspace-shell/config/navigation.ts` as soon
as a second tool lands):

- `salary-tax/` — Gross-to-net salary, income tax slabs, SSF/EPF/CIT, rebates (`data/tax-slabs/<fy>.json`)
- `vat-tds/` — VAT (13%) add/extract and TDS withholding rates (`data/tds-rates.json`)
- `nepse/` — Buy/sell commission, SEBON/DP charges, CGT, and WACC (`data/nepse-rates.json`)

## Conventions

- Keep tax slabs, fee brackets, and regulatory rates in validated JSON files
  under each tool's `data/` folder so annual Finance Act updates are reviewable
  one-file PRs (same pattern as `app/features/date-tools/calendar/data/holidays/`).
- Keep calculation logic pure in `utils/` with Vitest coverage for slab
  boundaries and rounding.
- Verify everything with `pnpm typecheck && pnpm test && pnpm build`.
