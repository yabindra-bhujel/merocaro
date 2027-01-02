# merocaro

A clean, local-first web workspace for Nepal date tools, finance calculators, budgets, and Markdown notes — live at [merocaro.com](https://merocaro.com).

## Features

- **Date Tools**
  - **Calendar** — Gregorian (AD) and Nepali Bikram Sambat (BS) calendar with Month, Year, and Nepali Fiscal Year views, Nepal public holidays (BS 2083/2084), live NPT clock, and keyboard shortcuts
  - **Converter** — Accurate BS ↔ AD date conversion
  - **Age & Duration** — Exact age and date duration/offset calculator across AD and BS
- **Finance**
  - **Budget** — Local-first monthly expense tracker with Recurring items and Hisab ledger
  - **Assets** — Cash, bank, gold, land, vehicles, investments, and net worth
  - **Salary & Tax** — Nepal monthly take-home salary, SSF/PF deductions, and income tax slab estimator
  - **VAT & TDS** — Nepal 13% VAT (add/extract) and TDS withholding calculator
  - **Loan & Interest** — Loan EMI repayment schedule and simple/compound interest (Byaj) calculator
- **Billing**
  - **Invoices** — A4 invoices, quotations, and proforma bills with QR & print/PDF export
  - **Rent** — Monthly rent khata with utility bills, unpaid balances, and one-click invoice creation
- **Notes** — Two-screen Markdown notes & checklists with SQLite OPFS storage, `react-markdown` + `remark-gfm` preview, interactive checklists, and `.md` export
- **Text Tools**
  - **Preeti ↔ Unicode** — Bidirectional Preeti, Kantipur, and PCS Nepali to Nepali Unicode converter with swap, numeral options, and `.txt` export
  - **Number to Words** — Nepal bank cheque words in English Lakh/Crore and Devanagari, place-value check, and cheque writing preview
- **Settings** — Theme (Light / Dark / System), AD/BS calendar preference, number format (`1,00,000` / `100,000`), sidebar visibility toggles, persistent storage request (`navigator.storage.persist()`), and JSON backup export/import

## Tech Stack

- [React Router](https://reactrouter.com/) (framework mode, `ssr: false` with static prerendering for all static routes)
- [React 19](https://react.dev/) & TypeScript
- [Tailwind CSS v4](https://tailwindcss.com/) & [shadcn/ui](https://ui.shadcn.com/)
- [`@sqlite.org/sqlite-wasm`](https://github.com/sqlite/sqlite-wasm) + OPFS Web Worker (`app/lib/db/`)
- [`nepali-date-converter`](https://github.com/subeshb1/Nepali-Date) for AD ↔ BS conversion
- [`react-markdown`](https://github.com/remarkjs/react-markdown) & [`remark-gfm`](https://github.com/remarkjs/remark-gfm)
- [Vitest](https://vitest.dev/), React Testing Library, ESLint, Prettier, Knip

## Getting Started

```bash
pnpm install
pnpm dev
```

Open `http://localhost:5173`.

## Scripts

```bash
pnpm dev           # Start the Vite dev server
pnpm build         # Build static prerendered output + sitemap.xml into build/client
pnpm typecheck     # Run React Router typegen and TypeScript checks
pnpm lint          # Run ESLint
pnpm format:check  # Check formatting with Prettier
pnpm deadcode      # Check unused files, exports, and dependencies with Knip
pnpm test          # Run Vitest unit and component tests
```

## Full Verification

```bash
pnpm format:check && pnpm lint && pnpm typecheck && pnpm deadcode && pnpm test && pnpm build
```

## Calendar Shortcuts

| Key | Action |
| --- | --- |
| `M` | Switch to Month view |
| `Y` | Switch to Year view |
| `T` | Jump to Today |
| `←` / `→` | Previous / Next month or year |

## Local Storage, OPFS & Headers

Notes, budgets, recurring items, hisab entries, assets, and rent khata records are stored locally in the browser via SQLite WASM + OPFS (`/slate.sqlite3`). To keep OPFS enabled, both `vite.config.ts` and `public/_headers` send:

```text
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

Users can also request browser persistent storage and export/import full JSON backups from **Settings → Data & Backup**.

## Project Structure

```text
app/
  components/ui/             # shadcn/ui primitives
  features/
    workspace-shell/         # Collapsible left sidebar and navigation
    date-tools/              # Calendar, BS/AD converter, age & duration
    finance/                 # Budget, assets, salary & tax, VAT & TDS, loan & interest
    billing/                 # Invoices & quotes, rent khata (SQLite OPFS)
    notes/                   # Markdown notes index, editor, GFM preview, SQLite repo
    text-tools/              # Preeti ↔ Unicode converter and cheque Number to Words
    settings/                # Preferences, data backup/restore, version display
  lib/                       # Shared helpers (db/, currency.ts, export-csv.ts, seo.ts, preferences.ts, nepali-date.ts)
  shared/components/         # Shared domain-neutral UI components (ledger table/bar, tooltips, workspace frame)
  routes/                    # Thin React Router route entries
scripts/
  generate-sitemap.mjs       # Build-time sitemap.xml generator
```

## License

Licensed under the **GNU Affero General Public License v3.0 (`AGPL-3.0-only`)**. See [`LICENSE`](./LICENSE) for details.
