# Repository Coding Rules (`merocaro`)

## Architecture & Layer Boundaries (`app/`)

| Directory | Responsibility | Allowed Imports |
| :--- | :--- | :--- |
| `app/routes/` | Thin React Router route entries (`meta`, loaders, view composition) | `features/`, `lib/`, `shared/` |
| `app/features/<feature>/` | Feature modules (`components/`, `hooks/`, `data/`, `utils/`, `types.ts`, `index.ts`) | own files, `components/ui/`, `shared/`, `lib/` |
| `app/features/<feature>/data/` | Repository interface, SQLite schema (`*-schema.ts`), and repository implementation | own `types.ts`, `lib/db/` |
| `app/shared/` | Shared domain-neutral UI components across features | `components/ui/`, `lib/` |
| `app/components/ui/` | Reusable shadcn/ui primitives (no DB/IO) | `lib/utils` |
| `app/lib/` | Shared helpers (`db/`, `seo.ts`, `preferences.ts`, `nepali-date.ts`, `utils.ts`) | other `lib/` |

## UI & Styling Rules

- **Variants on primitives over repeated `className` overrides**: Define recurring control sizing, density, and numeric styles as typed CVA variants/props on `app/components/ui/` primitives (e.g., `Input`, `Textarea`, `Button`) rather than repeating raw utility combinations (`h-8`, `md:text-xs`, `font-mono tabular-nums`) at every call site.
- **Promote repeated UI patterns (Rule of Three)**: When the same composite UI pattern (e.g., clearable search input, icon-prefixed input, amount field, ledger toolbar) appears in 3 or more places across features, extract it into `app/shared/components/` instead of duplicating it inside feature folders.
- **Mobile-first form controls (no auto-zoom)**: Never apply unprefixed `< 16px` font-size utilities (`text-xs`, `text-sm`, `text-[13.5px]`, etc.) to editable `<input>`, `<textarea>`, or `<select>` controls. Keep mobile font-size `>= 16px` (`text-base` or larger) and scope compact desktop sizing behind `md:` (`md:text-xs`, `md:text-sm`). Never disable pinch-to-zoom (`maximum-scale=1` or `user-scalable=no`).
- **Centralize cross-cutting invariants**: Put app-wide layout and mobile/touch safeguards (e.g., touch-screen minimum input font-size, mobile scroll rules, print rules) in `app/app.css` and protect them with automated regression tests rather than relying on per-file manual discipline.

## Code Conventions

- **Type-only imports**: Always use `import type` for types.
- **No `any` / no `console.log`**: Use explicit types; use `console.warn` or `console.error` only when needed.
- **Shallow nesting**: Keep control flow under `max-depth: 3` with early returns.
- **Quotes & formatting**: Follow `.editorconfig` (2-space indentation, UTF-8, LF, final newline) and match the repository's double-quote (`"`) style.
- **SQLite separation**: Keep row types, column lists, `CREATE TABLE` DDL, and row mappers in `data/<feature>-schema.ts`, separate from `sqlite-<feature>-repository.ts`. Use parameterized SQL queries (`?` placeholders) exclusively; never concatenate user input into SQL.
- **Browser API safety**: Guard `window`, `document`, and `localStorage` access with `typeof window !== "undefined"` so static prerendering (`react-router.config.ts`) succeeds cleanly.
- **Code splitting**: Import routes from specific feature entry points rather than wide barrels when splitting large dependencies (e.g., Markdown).
- **Security**: Never add `rehype-raw` or unvalidated `href` schemes; validate links with explicit protocol allowlists (`http:`, `https:`, `mailto:`). Keep `COOP` / `COEP` headers intact in `vite.config.ts` and `public/_headers` for SQLite WASM + OPFS.
- **Tests**: Write `*.test.ts` / `*.test.tsx` unit tests (Vitest + React Testing Library) for schemas, repositories, hooks, pure utilities, and key user flows. Add Playwright E2E tests only for real-browser/persistence/backup flows (see [`e2e/README.md`](./e2e/README.md)).
- **Commits**: Follow Conventional Commits (`feat:`, `fix:`, `refactor:`, `test:`, `perf:`, `chore:`, `docs:`).

## Verification

Before committing, all checks must pass:

```bash
pnpm format:check && pnpm lint && pnpm typecheck && pnpm deadcode && pnpm test && pnpm build
```
