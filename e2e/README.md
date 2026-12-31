# E2E (Playwright)

## Smoke tests (`e2e/smoke.spec.ts`)

Run against the current build (COOP/COEP static server for SQLite WASM):

```bash
pnpm test:e2e:install
pnpm build
E2E_SKIP_BUILD=1 pnpm test:e2e
```

## Base branch vs current branch (visual)

Screenshots are **not** committed. On each PR, CI captures the same routes on the **base** commit and on **HEAD**, then pixel-diffs them.

**Local** (default base: `main`):

```bash
pnpm test:e2e:install
pnpm test:e2e:compare-branches
# or: BASE_BRANCH=origin/main HEAD_BRANCH=HEAD pnpm test:e2e:compare-branches
```

Outputs:

- `e2e/artifacts/base/` — base branch captures
- `e2e/artifacts/head/` — current branch captures
- `e2e/artifacts/diff/` — highlighted diffs when over threshold
- `e2e/artifacts/visual-diff.json` — machine-readable report

When UI changes are intentional, note **intentional UI change** in the PR so reviewers know the visual diff is expected. CI posts a summary comment on the PR.