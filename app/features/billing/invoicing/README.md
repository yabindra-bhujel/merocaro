# Invoicing feature (`app/features/billing/invoicing`)

Nepal-oriented **one-shot** documents: invoice, quotation, and proforma. Flow is **edit → print/PDF → done**, not AR/CRM (no partial payments, recurring, or heavy dashboards).

## Routes

| Path | View |
|------|------|
| `/invoices` | `InvoicesIndexView` |
| `/invoices/:docId` | `InvoiceDetailView` (editor + A4 preview + print) |

Route entries live in `app/routes/invoices.tsx` and `app/routes/invoice-detail.tsx`.

## Layer map

```text
routes/          → feature entry (index.ts exports views only)
components/      → UI (index, detail, editor, A4 preview, dialogs)
hooks/           → useInvoicing, useInvoicePrintBridge
data/            → SQLite schemas, repositories, row mappers
domain/          → document-policy (status, fields per type, transitions)
utils/           → math, dates, preview copy, recent Bill To
types.ts         → domain types shared inside the feature
```

Imports follow `AGENTS.md`: feature code may use `components/ui/`, `shared/`, `lib/`. Settings edits sender defaults via `data/invoice-sender-profile-*` (cross-feature read of invoicing `data/`).

## Product stance

```mermaid
flowchart LR
  subgraph in_scope [In scope]
    A[Create draft]
    B[Edit + manual Save]
    C[Status: draft / sent / paid]
    D[Print or PDF]
    E[Convert / duplicate]
  end
  subgraph out_of_scope [Out of scope]
    F[Partial payments]
    G[Recurring / reminders CRM]
    H[Open-invoice KPI dashboards]
  end
  A --> B --> C --> D
  B --> E
```

## SQLite (local OPFS)

All invoicing persistence is in the **same local database** as notes/budget (`getLocalDatabase()`). Backup includes both tables via `app/features/settings/data/backup-table-specs.ts`.

### Tables

```mermaid
erDiagram
  business_documents {
    TEXT id PK
    TEXT type
    TEXT doc_number
    TEXT status
    TEXT issue_date
    TEXT due_date
    TEXT from_json
    TEXT to_json
    TEXT items_json
    REAL discount_amount
    TEXT tax_mode
    REAL vat_rate
    TEXT payment_info
    TEXT notes
    TEXT qr_data_url
    TEXT created_at
    TEXT updated_at
  }

  invoice_sender_profile {
    INTEGER id PK "always 1"
    TEXT from_json
    TEXT payment_info
    TEXT qr_data_url
    TEXT updated_at
  }
```

| Table | Role | DDL / mapper |
|-------|------|------------|
| `business_documents` | One row per quotation / proforma / invoice | `data/invoice-schema.ts`, `sqlite-invoice-repository.ts` |
| `invoice_sender_profile` | Single-row defaults for **new** documents (From + payment + QR) | `data/invoice-sender-profile-schema.ts`, `sqlite-invoice-sender-profile-repository.ts` |

JSON columns:

- `from_json` / `to_json` → `InvoiceParty` (`types.ts`)
- `items_json` → `InvoiceLineItem[]`

QR images are stored as validated `data:image/png|jpeg|webp;base64,...` strings (`isValidQrDataUrl` in `utils/invoice-math.ts`).

### Document types and status

```mermaid
stateDiagram-v2
  direction LR

  state quotation {
    [*] --> draft
    draft --> sent
    sent --> draft
  }

  state proforma {
    [*] --> draft
    draft --> sent
    sent --> draft
  }

  state invoice {
    [*] --> draft
    draft --> sent
    sent --> paid
    sent --> draft
    paid --> sent
  }
```

- **Overdue** is derived at read time for unpaid `sent` invoices when `due_date` &lt; today (`deriveDisplayStatus` in `domain/document-policy.ts`). It is **not** stored in SQLite.

Type-specific UI rules (payment block, QR, valid-until vs due date, convert targets) are in `DOCUMENT_FIELD_POLICY`.

## Data flows

### New document

```mermaid
sequenceDiagram
  participant UI as Index / Detail
  participant Hook as useInvoicing
  participant Profile as invoice_sender_profile repo
  participant Docs as business_documents repo
  participant DB as SQLite OPFS

  UI->>Hook: createDocument(type)
  Note over Hook: saveDocumentIfDirty(current) if needed
  Hook->>Profile: get()
  Profile->>DB: SELECT single row
  Hook->>Docs: create(from profile, default due date, new number)
  Docs->>DB: INSERT
  Hook-->>UI: navigate to new docId
```

Default due dates: `utils/invoice-doc-dates.ts` (invoice +15 days, quotation/proforma +30 from issue date).

### Edit and save (documents)

```mermaid
sequenceDiagram
  participant Editor as InvoiceEditorForm
  participant Hook as useInvoicing
  participant Docs as business_documents repo
  participant DB as SQLite OPFS

  Editor->>Hook: updateDocumentDraft(patch)
  Note over Hook: in-memory only, marks dirty
  Editor->>Hook: Save button / convert / duplicate / print
  Hook->>Docs: update(full document)
  Docs->>DB: UPDATE
```

Auto-save on every keystroke is **disabled** for documents. User must **Save** (or an action that calls `saveDocumentIfDirty` first).

### Settings → sender defaults

```mermaid
sequenceDiagram
  participant Settings as InvoiceBusinessProfileSection
  participant Repo as invoice_sender_profile repo
  participant DB as SQLite OPFS
  participant Hook as useInvoicing

  Settings->>Repo: save() debounced ~350ms
  Repo->>DB: UPDATE id=1
  Hook->>Repo: get() on createDocument()
  Note over Hook: new docs copy saved profile only at create time
```

Editing From/payment/QR on an **existing** draft updates that document row only; it does not automatically overwrite `invoice_sender_profile` (defaults are maintained in Settings).

### Backup / restore

```mermaid
flowchart TB
  subgraph export [JSON backup export]
    T1[business_documents rows]
    T2[invoice_sender_profile row]
    T1 --> JSON
    T2 --> JSON
  end
  subgraph restore [JSON restore]
    JSON --> R1[Recreate tables from DDL]
    R1 --> R2[INSERT rows]
  end
```

Implemented in `app/lib/db/backup.ts` + `BACKUP_TABLE_SPECS`. Theme/calendar preferences stay in `localStorage` separately.

### Print / PDF

Preview lives in `InvoiceA4Preview` (`#invoice-print-area`). Printing clones the node into `#invoice-print-root` so flex/hidden layouts do not blank the page (`app/lib/print.ts`, `app/app.css` `@media print`). `useInvoicePrintBridge` registers the print shortcut while detail is open.

## UI helpers

| Utility | Purpose |
|---------|---------|
| `listRecentBillToParties` | Chips for empty Bill To (from other docs, newest first) |
| `suggestNextDocNumber` | `INV-` / `QTN-` / `PRO-` sequences |
| `calculateDocumentTotals` | Subtotal, 13% VAT modes, grand total |
| `invoice-preview-format.ts` | BS/AD labels on A4 |

## Tests

Unit tests colocated as `*.test.ts` / `*.test.tsx` (schemas, repositories, policy, math, print bridge). No Playwright E2E dedicated to invoicing unless added under `e2e/`.

## Related files outside this folder

- `app/lib/print.ts` — clone-on-print
- `app/features/settings/components/invoice-business-profile-section.tsx` — sender defaults UI
- `app/features/settings/data/backup-table-specs.ts` — backup table list