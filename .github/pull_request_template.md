## Summary

-

## Checklist

- [ ] `pnpm format:check && pnpm lint && pnpm typecheck && pnpm deadcode && pnpm test && pnpm build` passes
- [ ] Layer boundaries (`AGENTS.md`) respected
- [ ] SQLite schemas separated in `*-schema.ts` and all queries parameterized
- [ ] Browser globals (`window` / `localStorage`) guarded for static prerendering
- [ ] New logic in `utils/`, `data/`, `hooks/`, or `lib/` has unit tests (`*.test.ts`)
