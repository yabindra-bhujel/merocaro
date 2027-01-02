# Contributing to merocaro

Thank you for your interest in contributing to **merocaro**!

## Prerequisites

- **Node.js** 22+
- **pnpm** 10 (`corepack enable` will pick up the version in `package.json`)
- Optional (recommended for local hooks): `lefthook` and `gitleaks`

## Local Setup

```bash
pnpm install
pnpm dev
```

To enable local Git hooks (Prettier, ESLint, typecheck, Gitleaks, Conventional Commit check):

```bash
lefthook install
```

## Development Guidelines

Please follow the architecture and coding rules in [`AGENTS.md`](./AGENTS.md). Highlights:

- Respect layer boundaries under `app/` (`routes/`, `features/`, `shared/`, `components/ui/`, `lib/`).
- Keep SQLite table definitions, column lists, row types, and row mappers in `data/<feature>-schema.ts`, separate from `sqlite-<feature>-repository.ts`. Always use parameterized SQL queries (`?`).
- Guard `window`, `document`, and `localStorage` access with `typeof window !== "undefined"` so static prerendering succeeds cleanly.
- Use `import type` for type-only imports, avoid `any` and `console.log`, and keep nesting shallow (`max-depth: 3`).
- Write unit/component tests (`*.test.ts` / `*.test.tsx`) for new logic and key user flows. For when to add Playwright E2E tests, see [`e2e/README.md`](./e2e/README.md).
- Never weaken security headers (`COOP` / `COEP` in `public/_headers` and `vite.config.ts`) or allow unsafe HTML/URLs in Markdown rendering.

## Commits & Pull Requests

- Use **Conventional Commits** (`feat:`, `fix:`, `refactor:`, `test:`, `perf:`, `chore:`, `docs:`).
- Keep PRs focused and small, and fill out the PR checklist.
- GitHub Actions references in `.github/workflows/*.yml` must be pinned to immutable 40-character commit SHAs (with the release tag in a trailing comment).

## Verification

Before pushing or opening a pull request, run:

```bash
pnpm format:check && pnpm lint && pnpm typecheck && pnpm deadcode && pnpm test && pnpm build
```

## License

By contributing to this repository, you agree that your contributions will be licensed under the **GNU Affero General Public License v3.0 (`AGPL-3.0-only`)**. See [`LICENSE`](./LICENSE) for details.
