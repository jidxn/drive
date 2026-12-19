# MAXDRIVE rebuild: progress log

One entry per step: date, what landed, bugs found. The plan is in `REBUILD_GUIDE.md`.

## Steps 6–17: Full rebuild complete (2026-12-19)

- **Step 6 (Store settings):** `store_settings` singleton, cached/uncached readers, and `/admin/settings/{general,commerce,workshop,notifications}`.
- **Step 7 (Catalog):** Categories, products, Neon Object Storage presigned uploads (`/api/uploads/images`), vehicles & fitment, and admin catalog CRUD (`0003_catalog_and_vehicles.sql`).
- **Step 8 (Inventory):** Stock levels, reorder suggestions, atomic `applyStockChange()`, and movements log (`/admin/inventory`).
- **Step 9 (Storefront):** Home, `/shop`, `/shop/c/[slug]`, `/shop/p/[slug]`, vehicle fitment finder, ⌘K search, and filters.
- **Step 10 (Cart & checkout):** Guest + user server cart with sign-in merge, server-side minor-unit pricing, Paystack + idempotent webhook (`/api/webhooks/paystack`), pay-on-pickup, and unpaid order expiry cron (`/api/cron/expire-orders`) (`0004_cart_and_checkout.sql`).
- **Step 11 (Orders):** Customer order history (`/account/orders`), public order tracking (`/track`), and admin order fulfilment + POS sale recording (`/admin/orders`).
- **Step 12 (Workshop):** Services catalog (`/services`), booking wizard with Postgres advisory lock (`/services/book`), customer bookings (`/account/bookings`), and admin bookings/services (`/admin/bookings`, `/admin/services`) (`0005_workshop.sql`).
- **Step 13 (Back office):** Customers, suppliers, purchase orders with atomic stock receiving, finance ledger (income, expenses, printable invoices, coupons), and verified-purchase reviews + moderation (`0006_back_office.sql`).
- **Step 14 (Notifications):** Resend email & Meta WhatsApp Cloud API clients, templates, non-blocking `after()` dispatch on orders/bookings/team invites, invoice Email/WhatsApp delivery, settings test panel, `/api/webhooks/whatsapp`, and `/api/cron/booking-reminders`.
- **Step 15 (Analytics, Reports & SEO):** Live `/admin` operational dashboard, `/admin/reports` with P&L/margins/charts/CSV exports (`/api/admin/reports/export`), env-driven `robots.ts` & metadata, `sitemap.ts`, `manifest.ts`, dynamic `opengraph-image.tsx` & `apple-icon.tsx`, branded `not-found.tsx`, and schema.org JSON-LD.
- **Steps 16–17 (Quality & Launch):** Native in-memory rate limiting, `error.tsx` & `global-error.tsx`, `vercel.json` cron schedules, dev-only `/styleguide` gate, and `npm test` unit test suite (`pricing`, `authz`, `safe-redirect`, `currencies`, `numbers`, `zoned-time`).

### Production launch checklist

- [ ] Apply pending migrations and seed: `npm run db:migrate && npm run db:seed`
- [ ] Set production env vars in Vercel (`PAYSTACK_SECRET_KEY`, `CRON_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, optional `WHATSAPP_*` / `NEXT_PUBLIC_SENTRY_DSN` / `NEXT_PUBLIC_POSTHOG_KEY`).
- [ ] Register production custom domain with Neon Auth (`neon neon-auth domain add https://<domain>`).
- [ ] Register Paystack webhook URL (`https://<domain>/api/webhooks/paystack`) and WhatsApp webhook URL (`https://<domain>/api/webhooks/whatsapp`).
- [ ] Set `NEXT_PUBLIC_ALLOW_INDEXING=true` in Vercel production env when ready for Google indexing.
- [ ] Run `npm run db:grant-owner -- <owner-email>` against production and verify `/api/health`.

## Step 5: Staff roles and the admin gate (2026-12-12), verified locally, waiting to deploy

- **Data:** `shared/authz/permissions.ts` (the matrix), `schema/staff.ts` and migration `0001_staff_roles` (applied
  to Neon). `scripts/seed.ts` (`db:seed`, also run by `vercel-build`) and `scripts/grant-owner.ts`
  (`db:grant-owner`). Seeding twice leaves 6 roles, 19 permissions, 63 grants.
- **Guards:** `getStaffContext()` and `requireStaffPage()` in `shared/authz/session.ts`; `requireStaff()`,
  `requireCan()` and `can()` in `shared/authz/can.ts`; `writeAudit()` in `shared/authz/audit.ts`.
  `getSession({ fresh: true })` skips the 60s session-cookie cache for staff actions and the invite page.
- **UI:** `/admin` layout and shell (permission-filtered nav, "Soon" items, skeleton shell), `/admin` overview
  (your role and permissions), `/admin/team` (invite, roles, remove, revoke, activity), `/invite/[token]`, an
  "Admin dashboard" link in the user menu for staff, and a `NativeSelect` UI component. Fixed headings plus shaped
  skeletons throughout.
- **Smoke test:** now also checks the roles match the matrix and that `/admin` redirects when signed out.
- **Found while testing:**
  1. The `/admin` page didn't get the layout's title template (a page in the same segment as the layout doesn't).
     It now sets an absolute title.
  2. After verifying an email, the cached session still said "unverified" for up to a minute, which would hide the
     Join button. The invite page and `acceptInvitation` read the session fresh.
  3. Next renders a page alongside its layout, so a layout-only gate still streams the page's fixed text to a
     customer. No data leaks because every section and action checks permissions itself (as the Next auth guide
     recommends). Documented in the guide.
- **Verified** on a local production build (port 3126) with three test accounts (since deleted):
  - Signed out: `/admin/team` redirects to sign-in. Customer: 404 on `/admin` and `/admin/team`; calling
    `createInvitation` directly returns "only available to MAXDRIVE staff".
  - Owner (via `db:grant-owner`): created a Cashier invitation and copied the link. The invitee signed in from the
    link (email prefilled, returned to the invite), saw the verify-email step, then (verified in SQL) joined and landed
    on `/admin` with only Overview, Products, Inventory, Orders, Customers and Bookings. Calling `createInvitation`
    as the Cashier returned "You don't have permission".
  - The Owner changed the role to Technician and then removed the member; `audit_log` has invite, join,
    role_change and remove rows, and Recent activity shows them.
  - `npm run check`, `npm run build` and the smoke test (18 checks) pass.
- **Not tested:** a real invitee verifying with an emailed code; anything on production yet.
- **Note:** locally, actions take several seconds because each new database connection goes through this machine's
  network proxy to Neon (one connect timed out once). On Vercel, next to Neon, this should be far quicker.
- **To deploy:** merge, let Vercel build (it migrates and seeds), then run `npm run db:grant-owner -- <owner email>`
  against production.

## Step 4: Authentication UI and guards (2026-12-12), verified locally, waiting to deploy

Builds on Step 3 (committed as `98015cc`, but production still serves `4a99334`: the Vercel build likely fails until the Neon env vars are set).

- **Guards:**
  - `shared/authz/session.ts`: `getCurrentUser()` (React `cache()`; creates the `app_user` row on first sight and keeps its email in step) and `requireUserPage(next)`.
  - `shared/authz/can.ts`: `requireUser()` for server actions.
  - `shared/lib/safe-redirect.ts`: only same-site relative `next` values.
- **`src/proxy.ts`:**
  - Cookie-exists redirect for `/account/*` and `/admin/*` to `/sign-in?next=…`.
  - `/auth/callback` goes through `auth.middleware()` to finish Google sign-in.
- **Pages:**
  - `(auth)` layout in the Horizon design: `/sign-in`, `/sign-up`, `/forgot-password` (emailed code plus new password). All `noindex`.
  - `/auth/callback`.
  - `(storefront)` layout with a header showing the user menu or a Sign in button.
  - `/account` (name and phone through the `updateProfile` action) and `/account/security` (change password, sessions, sign out one, others or everywhere).
- **Bugs found while testing in the browser, all fixed:**
  1. The current device lost its "This device" badge, which offered a "Sign out" button on your own session. The Neon client replaces `session.token` with a JWT and serves `getSession()` from an in-memory cache, which is stale after a password change rotates the session. The panel now reads the session id from `/api/auth/get-session?disableCookieCache=true`.
  2. "Sign out everywhere" left this browser signed in. Neon revoked the session, but the SDK trusts its signed session cookie for 5 minutes. The button now also calls `signOut()`, and `sessionDataTtl` is 60s, so revocations reach other devices within a minute.
  3. Cache Components: `/auth/callback` read `searchParams` outside `<Suspense>` and failed the build.
  4. Lint `react-hooks/set-state-in-effect` in the sessions loader.
- **Verified** on a local production build (port 3126):
  - Signed out, `/account/security` redirects to `/sign-in?next=%2Faccount%2Fsecurity`. Sign-up returns there.
  - The `app_user` row is linked to `neon_auth.user`.
  - Profile save updates `app_user` and the Neon Auth name; a bad phone number shows a field error from the server.
  - Sign-out gives `/api/me` 401. A wrong password shows an alert.
  - `?next=//evil.example/x` lands on `/account`. A signed-in visit to `/sign-in` redirects to `next`.
  - Password change revokes other sessions, and the new password signs in.
  - "Sign out everywhere" ends this session too.
  - A reset code request is accepted, and a wrong code gets a clear error.
  - Google sign-in reaches accounts.google.com.
  - Forged cookies: `/account` redirects to sign-in, `/api/me` returns 401, and no 500s.
  - Session cookies are not readable from JavaScript (HttpOnly).
  - No overflow at 375px. Server log clean. `npm run smoke` passes 16/16. The test account was deleted.
- **Not verified yet:**
  - Completing Google sign-in and the callback (needs a real Google account).
  - Receiving the reset email.
  - A second browser being signed out.
  - A server action called while signed out. `requireUser()` covers it, but it hasn't been called live.
  - Secure and SameSite flags on production HTTPS.
- **Production fix (2026-12-12):** every auth call on production returned 403 (`INVALID_ORIGIN`, and `INVALID_CALLBACKURL` for Google) because the Neon branch had no trusted domains, only localhost. Added `https://maxdriveparts.vercel.app` with `neon neon-auth domain add`. The production smoke test then passed. Any new origin (custom domain, preview URLs) must be added the same way.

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
- **Done:** env vars are in Vercel, the trusted domain is added, and the app is deployed. The production smoke test passes.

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
