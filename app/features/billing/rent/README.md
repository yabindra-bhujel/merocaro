# Rent khata

Local-first ledger for monthly rent, utility bills, and unpaid balances.

## Structure

```text
app/features/billing/rent/
  components/
    rent-khata-view.tsx         # main list, add tenant bar, filters, CSV export
    rent-person-sheet.tsx       # tenant detail sheet container and bill/payment form state
    rent-tenancy-header.tsx     # tenant metadata header and inline edit form
    rent-monthly-bill-card.tsx  # invoice-style monthly bill card (rent + utilities + optional paid)
    rent-ledger-table.tsx       # month-by-month ledger rows, invoice & payment actions
    rent-delete-dialog.tsx      # tenancy / payment delete confirmation dialog
    rent-styles.ts              # shared semantic color helpers
  hooks/
    use-rent-khata.ts           # SQLite-backed tenancy, payment, and charge state
    use-rent-invoices.ts        # invoice indexing and one-click open/create workflow
  data/                         # schema, repository contract, SQLite implementation
  utils/                        # due-month math, draft validation, invoice builder, CSV export
  types.ts
  index.ts
```

Tenancies, payments, and monthly utility charges live in SQLite (`rent_tenancies`, `rent_payments`, `rent_charges`). Dates are stored as AD `YYYY-MM-DD`. Rent months follow the active calendar: AD `YYYY-MM` or BS `YYYY-MM`. Monthly electricity, water, and other bills add to that month's due amount. Unpaid rent is derived from due months minus recorded payments, not stored as a separate balance. Future months can be recorded as advance rent; when that month becomes due, a fully prepaid month shows as paid. The person sheet lists months and payments in one table, shows the total received from that tenant, and can create or reopen a pre-filled invoice in `/invoices` with one click without duplicates. A month cannot be paid beyond its remaining unpaid total. Tenant details, bills, and payments can be edited from the person sheet.
