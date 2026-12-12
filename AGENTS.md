<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# MAXDRIVE: notes for coding agents

This is a from-scratch rebuild of MAXDRIVE, deployed after every step.

- Plan: `docs/REBUILD_GUIDE.md`. Progress log: `docs/PROGRESS.md`.
- Reference implementation (read, don't bulk-copy): `C:\Users\hp\Desktop\projects\maxdrive`.

## Next.js 16 conventions used here

- **Cache Components is on** (`cacheComponents: true`). Data is dynamic by default; cache with
  `"use cache"` + `cacheLife`. Route segment configs (`dynamic`, `revalidate`, `runtime`) are not
  supported. Per-request work in a route handler with no request-time API calls `await connection()`.
- `src/proxy.ts` (not `middleware.ts`) is an optimistic redirect only, never the security boundary.
- `params`, `searchParams`, `cookies()` and `headers()` are async.
- No `next lint`. Use `npm run lint` (ESLint flat config). `npm run check` runs typecheck, lint and Prettier.

## Project rules

- Read env vars only through `src/shared/config/env.ts` (`serverEnv()` / `clientEnv`), never `process.env` directly.
- Every mutating server action calls `requireUser()` / `requireCan(permission)` first. Server actions are public endpoints.
- Logic that must not be network-callable goes in modules without `"use server"`, marked `import "server-only"`.
- UI uses the design tokens in `src/app/globals.css`. No hard-coded colours.
- Secrets never go in `NEXT_PUBLIC_*` variables and are never committed.
