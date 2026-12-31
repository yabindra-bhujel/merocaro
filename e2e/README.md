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
