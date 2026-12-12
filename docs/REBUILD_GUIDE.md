# MAXDRIVE: rebuild guide (from scratch, deployed at every step)

We are rebuilding MAXDRIVE with the same design and features as the old project
(`C:\Users\hp\Desktop\projects\maxdrive`, which we call **"the old app"** below). This time
the app goes live after **every** step. A step is done only when it works on the live URL,
not just on `localhost`.

The old app is a **reference, not a source to copy in bulk**. Bring code over one file at a
time, read it as you go, and only bring what the current step needs.

> **Stack change (2026-12-12): everything backend runs on Neon.** Postgres, auth (Neon Auth,
> managed Better Auth) and object storage (Neon Object Storage, S3-compatible) all come from
> one Neon project (`winter-salad-71911533`). **No Firebase and no Cloudflare R2.** Wherever
> the old app used those, port the _behaviour_, not the code.

---

## How we work (every step)

1. **Branch:** `git switch -c step-N-short-name`.
2. **Build** only what the step lists.
3. **Local checks:** `npm run check` and `npm run build` must pass. `npm run smoke -- --app <url>` tests the Neon services end to end.
4. **Push.** Check the preview deploy, then merge to `main` so production deploys.
5. **Live checks:** go through the step's **✅ Done when** list on the production URL.
6. **Log it:** add a line to `docs/PROGRESS.md` with the date, what landed, and any bugs found.

Rules that carry over from the old app (kept in `AGENTS.md`):

- Next.js 16: use `src/proxy.ts` (not `middleware.ts`). `params`, `searchParams`, `cookies()` and `headers()` are async.
- Every mutating server action calls `requireUser()` or `requireCan(permission)` first. Server actions are public HTTP endpoints.
- Logic that must not be callable over the network goes in modules **without** `"use server"`.
- UI uses the design tokens in `globals.css`. No hard-coded colours.
- Secrets never go in `NEXT_PUBLIC_*` variables and are never committed.

---

## Step 0: Accounts, tools and decisions ✅

**Tools:** Node 22+ (`node -v`), Git, VS Code, and the Neon CLI (`npm i -g neon@latest`, then `neon login`).

**Accounts:**

- GitHub: private repo `jidxn/drive`
- Hosting: **Vercel** (`https://maxdriveparts.vercel.app`)
- **Neon:** org `org-odd-bonus-80996498`, project `winter-salad-71911533` (aws-us-east-2), branch `production`.
  One project provides Postgres, Auth and Object Storage. The repo is linked through a git-ignored `.neon` file.

| Decision     | Choice                                                                 | Why                                                                                                           |
| ------------ | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Hosting      | **Vercel**                                                             | Next.js 16 features work without adapters. The old app hit several Netlify build issues.                      |
| Backend      | **Neon** for Postgres, Auth and Object Storage                         | One provider, one set of branch-scoped credentials. Each Neon branch carries its own data, users and buckets. |
| Environments | Production on Neon `production`; previews on a long-lived `dev` branch | Testing on preview URLs never touches real customer data. Set up when previews first need it (see Step 3).    |

---

## Step 1: Next.js skeleton, deployed ✅

Next.js 16.5 (Cache Components on), TypeScript strict, Tailwind 4, Prettier, zod env validation
in `src/shared/config/env.ts` (loaded by `next.config.ts` so bad config fails the build), security
headers, `noindex` until launch, and `GET /api/health` showing the live commit. See `docs/PROGRESS.md`.

---

## Step 2: Design foundation ✅

Horizon tokens in `globals.css`, Plus Jakarta Sans, `next-themes` (`data-theme`, dark default),
primitives in `shared/components/ui`, logo, theme toggle, and a temporary `/styleguide`
(**delete or put behind staff auth before launch**).

---

## Step 3: Neon foundation: database, auth server, storage (1 day)

Set up with the Neon CLI and wired following the Neon agent skills.

**3.1 Provision**

```bash
neon init -y --agent claude-code --org-id org-odd-bonus-80996498 --project-id winter-salad-71911533 --branch production --services postgres,auth,object-storage
neon deploy
```

`neon.ts` declares the services (`auth: true`, bucket `uploads`) plus a branch policy. `neon deploy`
applies it and writes the branch's env vars into `.env.local`: `DATABASE_URL`, `DATABASE_URL_UNPOOLED`,
`NEON_AUTH_BASE_URL`, `NEON_AUTH_JWKS_URL`, `AWS_*`, `NEON_BRANCH*`. **`NEON_AUTH_COOKIE_SECRET` is not
created by Neon:** generate one yourself (`openssl rand -base64 32`).

**3.2 Postgres** (`src/shared/db/index.ts`)

- Driver: **`pg` (node-postgres)** over the pooled `DATABASE_URL`, which is Neon's recommendation for Next.js on Vercel.
  One pool per instance, registered with `attachDatabasePool` (`@vercel/functions`). Supports transactions.
- `sslmode=verify-full` is set explicitly (`db/url.ts`). It keeps today's behaviour and avoids pg v9 silently weakening TLS.
- Schema for this step: `app_user` (`uuid` id, `timestamptz`). Migrations via drizzle-kit over **`DATABASE_URL_UNPOOLED`**,
  because migrations break over PgBouncer. `schemaFilter: ["public"]`: Neon Auth owns the `neon_auth` schema.
- `npm run db:generate -- --name <what>` creates a migration. The **`vercel-build` script runs `drizzle-kit migrate && next build`**,
  so every deploy migrates its own branch first; a failed migration fails the deploy and the old version stays live.
  Never use `db:push` on a shared database; never edit an applied migration.

**3.3 Auth server** (`src/shared/lib/auth/server.ts`, `client.ts`, `app/api/auth/[...path]/route.ts`)

- `createNeonAuth({ baseUrl, cookies: { secret } })`. Neon hosts the Better Auth server and stores users in `neon_auth.*`.
  Never call `betterAuth()`, add an adapter or run Better Auth migrations.
- Use our `getSession()` wrapper (it calls `connection()` first). Never use `export const dynamic`, which Cache Components rejects.
- `GET /api/me` returns the signed-in user or 401.

**3.4 Object storage** (`src/shared/lib/storage.ts`)

- `@aws-sdk/client-s3` with `forcePathStyle: true` against `AWS_ENDPOINT_URL_S3`. Bucket `uploads` is private:
  read with presigned GET URLs, upload from the browser with presigned PUT URLs.
- Store object **keys** in Postgres, never bytes or URLs. Write each image version to a new key.

**3.5 Health and smoke test**

- `/api/health` checks database, auth and storage, and returns 503 if any is down.
- `npm run smoke -- --app <url>` runs a database round trip and transaction rollback; storage put, presigned get/put,
  private-bucket refusal and delete; and auth sign-up, `/api/me`, sign-out, wrong password, sign-in and cleanup.

**3.6 Vercel (do this before merging, or the build fails on purpose)**

Add to Vercel → Settings → Environment Variables, for **Production**, the values from `.env.local`:
`DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET` (use a **different**
random value from local), `AWS_ENDPOINT_URL_S3`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`.

In the Neon Console → Auth → **Trusted domains**, add `https://maxdriveparts.vercel.app` (and the custom domain
later). Localhost is allowed already. Without this, sign-in works locally but is rejected live.

Previews: create a long-lived Neon `dev` branch and use its env for Vercel **Preview**. ⚠️ The branch policy in
`neon.ts` gives new non-default branches `ttl: "7d"`, so exempt `dev` there first or it expires after a week.

✅ **Done when:**

- [ ] `/api/health` on production shows `database`, `auth` and `storage` all `ok`.
- [ ] `npm run smoke -- --app https://maxdriveparts.vercel.app` passes.
- [ ] The migration is applied on the production branch, and the migration files are in git.

---

## Step 4: Authentication UI and guards (2 days) ⚠️ the most important step

The auth _server_ exists (Step 3). This step builds the user-facing flows and the guards. Built and verified locally;
see `PROGRESS.md`.

- **Pages** in the Horizon design, built on `authClient`: `/sign-in`, `/sign-up` (`signIn.email`, `signUp.email`,
  `signIn.social`) and `/forgot-password`. The reset is a single page using an **emailed code**
  (`emailOtp.requestPasswordReset` then `emailOtp.resetPassword`): codes work on Neon's shared sender, while reset
  links would need custom SMTP. No `/reset-password` page is needed.
- **Google sign-in:** returns through `/auth/callback?next=…`, where `src/proxy.ts` runs `auth.middleware()` to exchange
  Neon's one-time verifier for the session cookie. Production needs our own Google OAuth client (Neon's shared keys are
  for development) and the production origin as a **trusted domain**.
- **Email:** Neon's shared sender is fine for testing. Production needs custom SMTP (Neon Auth production checklist).
- **`shared/authz/session.ts`:** `getCurrentUser()` wraps `getSession()` in React `cache()` and upserts the `app_user`
  mirror keyed by the Neon Auth user id (`auth_uid`). Our own profile fields (phone, and later addresses) live there.
- **`shared/authz/can.ts`:** `requireUser()` for server actions (Step 5 adds the staff guards).
- **`src/proxy.ts`:** cookie-exists redirect for `/account/*` and `/admin/*` to `/sign-in?next=…`, plus the OAuth
  callback. Every page, action and route still verifies the session itself.
- **`shared/lib/safe-redirect.ts`:** `?next=` allows only same-site relative paths (no open redirects).
- Header user menu, `/account` (profile: name and phone through the `updateProfile` server action), and
  `/account/security` (change password, sessions list, sign out one device, other devices, or everywhere). Auth pages are `noindex`.
- **Session cache:** the SDK trusts a signed session cookie for `sessionDataTtl` seconds without asking Neon. We set it
  to 60, so a session revoked from another device keeps working for up to a minute. Staff guards in server actions
  bypass it (`getSession({ fresh: true })`).

**Test checklist (production URL, then a phone):**

- [ ] Sign up, sign out, and sign back in with email and Google. An `app_user` row appears for the new user.
- [ ] `/account` while signed out goes to sign-in and returns there afterwards. `?next=//evil.example` stays on-site.
- [ ] Session cookies are HttpOnly, Secure and SameSite=Lax. Tampering with them logs you out cleanly (no 500).
- [ ] "Sign out everywhere" logs out a second browser (within a minute, because of the session cache).
- [ ] The password-reset code arrives and the reset works.
- [ ] A server action called while signed out returns "You must be signed in."

---

## Step 5: Staff roles and the admin gate

Built and verified locally; see `PROGRESS.md`.

- **Permission matrix** in `shared/authz/permissions.ts`: the **6 roles and 19 permissions** (from the old app),
  role descriptions, and `canAssignRole()` (only an Owner grants, changes or removes Owner). It's plain data, so the
  UI can import the types and labels.
- **Schema** `schema/staff.ts` (migration `0001_staff_roles`): `role`, `permission`, `role_permission`,
  `staff_member` (one per `app_user`), `invitation`, and `audit_log`. Invitations store only the **SHA-256 of the
  token**, so a database leak can't be turned into working invite links. Audit rows keep the actor's id and email as
  plain data, so the trail survives a user's deletion.
- **`npm run db:seed`** syncs the tables to the matrix (upserts, replaces each role's grants in one transaction). It
  runs on every Vercel build after `drizzle-kit migrate`, so the matrix in code is always what production enforces.
- **`npm run db:grant-owner -- <email>`** makes the first Owner: sign up on the site first, open any page while
  signed in, then run it. It's recorded in `audit_log`.
- **Guards:**
  - `getStaffContext()` (cached per request): role and permission set, or null. Staff means "has a
    `staff_member` row", nothing else.
  - `requireStaffPage(returnTo, permission?)` for pages: signed out goes to sign-in; non-staff or a missing
    permission gets a 404, so the admin doesn't reveal itself.
  - `requireStaff()` and `requireCan(permission)` for server actions check the session with Neon directly (no cookie
    cache). `can()` is for show/hide decisions only.
- **Layouts aren't the security boundary.** Next renders a layout and its page in parallel and doesn't re-run layouts
  on navigation, so the `/admin` layout gate is for the shell only. Every admin page section that reads data, and
  every action, checks permissions itself. Fixed headings may reach a non-staff browser in the stream; data never does.
- **Admin shell:** sidebar nav filtered by permission (`features/admin/shell/nav.ts`); items for later steps show as
  "Soon". Staff get an "Admin dashboard" link in the user menu.
- **Team page** `/admin/team` (`users.invite`): invite by email and role (the link is shown once to copy; emailing
  it comes with Step 14), change roles and remove members (`users.remove`), revoke invitations, recent activity. Rules:
  no changing or removing yourself, never fewer than one Owner (serialised with an advisory lock).
- **`/invite/[token]`:** signed out it offers sign-up or sign-in with the invited email; signed in with that email and
  verified, a **Join the team** button (a POST, so link previews can't accept it). Claiming the invitation is atomic,
  and an existing staff member's role is never changed by an invitation.

✅ **Done when** (verified locally on a production build):

- [x] The owner can open `/admin`. A customer gets a 404 even by typing the URL, and their direct calls to team
      actions are refused.
- [x] An invited staff member joins with the right role and only sees their nav items.
- [x] Invitations, joins, role changes and removals are written to `audit_log`.

**Test checklist (production URL):**

- [ ] `npm run db:grant-owner -- <your email>` against production, then `/admin` opens.
- [ ] Invite a second address as Cashier, accept it from another browser, and check the nav.
- [ ] Change that person's role and see it in Recent activity.

---

## Later steps (we'll expand each one when we get there)

6. **Store settings:** the `store_settings` singleton, the settings page, and `siteConfig`.
7. **Catalog:** categories, products (part/OEM numbers, condition, warranty), **image uploads to Neon Object Storage**
   (presigned PUT from the browser; consider a `public_read` bucket plus a CDN for product images), vehicles and fitment.
8. **Inventory:** stock levels, adjustments and the movements log. All changes go through `applyStockChange()`.
9. **Storefront:** home, shop, category and product pages, the vehicle finder, ⌘K search and filters.
10. **Cart and checkout:** a server cart for guests and users (merged on sign-in), server-side pricing, atomic stock,
    Paystack with an idempotent webhook, pay-on-pickup, rate limiting, and an expiry job for unpaid orders.
11. **Orders:** customer order pages and `/track`, plus admin fulfilment and recording sales.
12. **Workshop:** the services catalog, the booking wizard with an advisory lock, and the admin bookings view.
13. **Back office:** customers, suppliers, purchases, finance (income, expenses, invoices, coupons), reviews.
14. **Notifications:** Resend email and WhatsApp.
15. **Analytics and reports, plus SEO:** sitemap, robots, JSON-LD, OG images.
16. **Quality:** Sentry, PostHog, background jobs (Neon Functions triggers or Inngest), Upstash rate limits, and tests for checkout, stock and auth.
17. **Launch checklist.**
