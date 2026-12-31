# E2E tests (Playwright)

Minimal real-browser tests covering the flows unit tests cannot guarantee on their own:

- **SQLite WASM + OPFS persistence** (create a note, reload, verify it persists)
- **Backup export & restore** (export JSON on `/settings`, re-import it, verify data survives)
- **Command palette** smoke check on `/calendar`

The local static server (`scripts/e2e-static-server.mjs`) serves `build/client` with the same `COOP` / `COEP` headers required for SQLite WASM + OPFS.

## Commands

```bash
pnpm test:e2e:install   # one-time Chromium install
pnpm test:e2e           # build + run e2e/smoke.spec.ts
```

Set `E2E_SKIP_BUILD=1` to reuse an existing `build/client` output.

## When to write an E2E test

Keep E2E tests small and focused on what unit tests (jsdom) cannot catch:

- **Write an E2E test** when changing:
  - SQLite WASM / OPFS initialization or cross-reload persistence
  - `COOP` / `COEP` headers or static serving / SPA fallback routing
  - JSON backup export / import or file download / upload flows
  - Critical workspace navigation or hydration-sensitive flows (e.g., command palette)
- **Use Vitest (`*.test.ts` / `*.test.tsx`) instead** for:
  - Calculations, date conversion, filtering, formatting, and validation logic
  - SQLite schema mapping and repository behavior against mocks/in-memory DB
  - Component states, edge cases, and micro-interactions
