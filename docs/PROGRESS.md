# MAXDRIVE rebuild: progress log

One entry per step: date, what landed, bugs found. The plan is in `REBUILD_GUIDE.md`.

## Step 3: Neon foundation (2026-12-12), verified locally, waiting to deploy

Branch `step-3-database`. **Stack change:** Neon now provides Postgres, Auth and Object Storage. No Firebase, no R2.

- **Neon setup:**
  - CLI 9.15.5, signed in. The Neon plugin for Claude Code is installed (skills plus MCP server, OAuth); restart the agent to load it.
  - `neon init` linked project `winter-salad-71911533`, branch `production`, wrote `neon.ts` (auth plus private bucket
    `uploads`) and `.neon` (git-ignored). `neon deploy` reported no changes needed and pulled 11 variables into `.env.local`.
- **Postgres:**
  - Switched from the `neon-serverless` driver to **`pg`**, per Neon's guidance for Vercel, with `attachDatabasePool` and `sslmode=verify-full`.
  - drizzle-kit migrates over `DATABASE_URL_UNPOOLED` with `schemaFilter: ["public"]`.
  - `0000_app_user.sql` is applied on Neon `production` (uuid id, timestamptz columns).
- **Auth:** `@neon/auth` 0.8.2. Files: `shared/lib/auth/server.ts` (`createNeonAuth` plus a `getSession()` wrapper),
  `client.ts`, `/api/auth/[...path]` and `/api/me`. `NEON_AUTH_COOKIE_SECRET` was generated locally.
- **Storage:** `@aws-sdk/client-s3` with path-style addressing. `shared/lib/storage.ts` has put, presigned GET/PUT,
  delete and a bucket check.
- `/api/health` checks all three services. `npm run smoke` is the end-to-end test.
- **Bugs found and fixed:**
  1. The first database URL supplied pointed at the **old app's** database. It was never migrated, and it's gone from `.env.local`.
  2. A real connection string was pasted into `.env.example`, which is committed. It was moved to `.env.local` before any commit.
  3. Neon Auth logged "Cookie validation error" while prerendering `/api/me`. Fixed by calling `connection()`
     before `getSession()`, since `export const dynamic` isn't allowed with Cache Components.
  4. pg warned about `sslmode=require` semantics. It's now explicitly `verify-full`.
  5. `/delete-user` returns 404 on managed Neon Auth. The smoke test removes its own test user via SQL instead (it cascades).
- **Verified** on a local production build (port 3125):
  - `/api/health` returns 200 with database, auth and storage all `ok`.
  - The smoke test passed 16/16: database round trip and transaction rollback; storage put, presigned GET/PUT,
    unsigned GET refused (403) and delete; auth sign-up, `/api/me`, sign-out, wrong password (401), sign-in, user in `neon_auth`, and cleanup.
- `npm audit`: 4 moderate findings in drizzle-kit's bundled esbuild (dev only, affects esbuild's serve mode, which we don't use).
  The suggested `--force` fix downgrades drizzle-kit, so it was not applied.
- **Still to do:** add the env vars to Vercel, add the trusted domain in Neon Auth, deploy, and run the smoke test against production.

## Step 2: Design foundation (2026-12-12), ✅ live

Live commit `4a99334`, and `/styleguide` serves on production.

- `globals.css`: Horizon tokens, light and dark themes, radius and shadow scale, `bg-horizon` and the skeleton animation (copied unchanged from the old app).
- Plus Jakarta Sans via `next/font`. `next-themes` with `data-theme`, dark by default, follows the system setting.
- Primitives in `shared/components/ui`: button, input, card, badge, dialog, tooltip, separator, skeleton.
  Changes from the old app: the button uses `Slot` from the unified `radix-ui` package (dropping `@radix-ui/react-slot`),
  and the input drops `forwardRef` (React 19 passes `ref` as a prop).
- App pieces: `Logo`, `ThemeToggle`, `Providers`, `siteConfig`, and the SVG favicon (`icon.svg`, replacing `favicon.ico`).
- `components.json` is kept so `npx shadcn add <x>` drops new primitives into the right folder.
- Temporary `/styleguide` page. **Delete it or put it behind staff auth before launch.**
- Verified locally in a production build:
  - Both themes render correctly.
  - The theme choice survives a reload, set by an inline script before paint, so no flash.
  - The dialog and tooltip work, and the console has no errors.
  - At 375px wide there's no horizontal overflow.
  - The only hex colours are the `viewport.themeColor` values, which must be literal.

## Step 1: Next.js skeleton (2026-12-12), ✅ live

Live at https://maxdriveparts.vercel.app. `/api/health` reports commit `8377969`, and all security headers are present.

- Next.js **16.5.1**, React 19.3, Tailwind 4, TypeScript strict. **Cache Components** and
  Partial Prefetching are on (the create-next-app default in 16.5), so we follow the
  `"use cache"` model from the start.
- Prettier (with the Tailwind plugin) and `eslint-config-prettier`. Scripts: `typecheck`, `lint`, `format`, `format:check`, `check`.
- `src/shared/config/env.ts`: zod-validated env, loaded from `next.config.ts` so a bad value fails the build.
  `NEXT_PUBLIC_APP_URL` falls back to `NEXT_PUBLIC_VERCEL_URL` on preview deploys.
- Security headers, `poweredByHeader: false`, and `noindex` until launch.
- `GET /api/health` returns `{ ok, env, commit, time }` and runs per request (`connection()`).
- `.nvmrc` = 22. Local machine runs Node 26, which is fine; production uses 22+.
