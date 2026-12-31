# Date Tools

Practical, local-first Nepali (Bikram Sambat / BS) and Gregorian (AD) date utilities.

## Structure

```text
app/features/date-tools/
  calendar/                  # Month & Year calendar views (AD ↔ BS, Fiscal Year)
    data/
      holidays/
        fixed.json           # Annual fixed BS holidays ("MM-DD": "Label")
        2083.json            # Year-specific Nepal Gazette holidays ("YYYY-MM-DD": "Label")
        2084.json
      nepal-holidays.ts      # Auto-loads ./holidays/*.json via import.meta.glob
      nepal-holidays.test.ts # Schema & real-date validation for every holiday JSON
    utils/                   # Grid building, day tone, Devanagari formatting
    components/
    hooks/
  converter/                 # Single + batch BS ↔ AD converter
  calculator/                # Age at Date, Date Difference, Add / Subtract offset
  components/                # Shared DateToolsView shell & SegmentedToggle
  utils/                     # Pure parsing, conversion, difference, and offset logic
  index.ts                   # Public exports: CalendarView, DateToolsView
```

Shared AD ↔ BS primitives (`toBsDate`, `toAdIso`, `getBsDaysInMonth`, `BS_MONTH_NAMES`, `BS_SHORT_MONTH_NAMES`) live in `app/lib/nepali-date.ts` so other features (`tasks`, `budget`, `notes`) can reuse them directly.

## Contributing Holidays

To add a new BS year (e.g., `2085`), create `calendar/data/holidays/2085.json`:

```json
{
  "2085-06-25": "Ghatasthapana"
}
```

No TypeScript edits are required — `nepal-holidays.ts` discovers all `YYYY.json` files automatically.

Run the validator and tests before opening a PR:

```bash
pnpm typecheck && pnpm test app/features/date-tools && pnpm build
```

Rules enforced by `nepal-holidays.test.ts`:
- `fixed.json` keys use `MM-DD`
- `<YYYY>.json` keys use `YYYY-MM-DD` matching the filename year
- Every key must resolve to a valid BS date in `nepali-date-converter`
- Every label must be a non-empty string

## Adding a New Date Tool

1. Add pure helpers and unit tests in `utils/` (or inside the new tool subfolder).
2. Create a folder under `app/features/date-tools/<tool-name>/`.
3. Export the view from `index.ts`.
4. Register the route in `app/routes.ts` and add a child entry under `date-tools` in `app/features/workspace-shell/config/navigation.ts`.
