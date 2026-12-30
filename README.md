# Slate

A clean, distraction-free, local-first desktop workspace with a Gregorian (AD) and Nepali Bikram Sambat (BS) calendar.

## Status

- **Calendar** — Implemented (Month / Year views, AD ↔ BS toggle, Nepal public holidays for BS 2083, local / NPT live clock, keyboard shortcuts, persisted view preferences)
- **Tasks** — Layout placeholder (in progress)
- **Notes** — Layout placeholder (in progress)
- **Settings** — Layout placeholder (in progress)

## Tech Stack

- [React Router](https://reactrouter.com/) (framework mode, SPA build with `ssr: false`)
- [React 19](https://react.dev/) & TypeScript
- [Tailwind CSS v4](https://tailwindcss.com/) & [shadcn/ui](https://ui.shadcn.com/) (`radix-nova`)
- [`@sqlite.org/sqlite-wasm`](https://github.com/sqlite/sqlite-wasm) + OPFS Web Worker adapter (`app/lib/db/`)
- [`nepali-date-converter`](https://github.com/subeshb1/Nepali-Date) for AD ↔ BS conversion
- [Vitest](https://vitest.dev/) & React Testing Library
- Package manager: `pnpm`

## Getting Started

```bash
pnpm install
pnpm dev
```

Open `http://localhost:5173`. The app redirects `/` to `/calendar`.

## Scripts

```bash
pnpm dev        # Start the Vite dev server
pnpm build      # Build the SPA into build/client
pnpm typecheck  # Run React Router typegen and TypeScript checks
pnpm test       # Run the Vitest unit and component test suite
```

## Calendar Shortcuts

| Key | Action |
| --- | --- |
| `M` | Switch to Month view |
| `Y` | Switch to Year view |
| `T` | Jump to Today |
| `←` / `→` | Previous / Next month or year |

## Project Structure

```text
app/
  components/ui/             # shadcn/ui primitives
  features/
    workspace-shell/         # Collapsible left sidebar and route navigation
    calendar/                # AD/BS calendar views, BS holidays, shortcuts, tests
    tasks/                   # Placeholder
    notes/                   # Placeholder
    settings/                # Placeholder
  lib/db/                    # Decoupled SQLite WASM + OPFS worker client
  shared/components/         # Shared layout frame and empty state
  routes/                    # Thin React Router route entries
```

## Local Storage & OPFS

The dev and preview servers in `vite.config.ts` send the cross-origin isolation headers required for SQLite WASM + OPFS:

```text
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

When deploying the static `build/client` output to a host (e.g., Cloudflare Pages, Netlify, or Vercel), configure the same headers for OPFS-backed features.
