# MAXDRIVE: rebuild guide (from scratch, deployed at every step)

We are rebuilding MAXDRIVE with the same design and features as the old project
(`C:\Users\hp\Desktop\projects\maxdrive`, which we call **"the old app"** below). This time
the app goes live after **every** step. A step is done only when it works on the live URL,
not just on `localhost`.

The old app is a **reference, not a source to copy in bulk**. Bring code over one file at a
time, read it as you go, and only bring what the current step needs.

---

## How we work (every step)

1. **Branch:** `git switch -c step-N-short-name`.
2. **Build** only what the step lists.
3. **Local checks:** `npm run typecheck`, `npm run lint` and `npm run build` must all pass.
4. **Push.** Check the preview deploy, then merge to `main` so production deploys.
5. **Live checks:** go through the step's **✅ Done when** list on the production URL.
6. **Log it:** add a line to `docs/PROGRESS.md` with the date, what landed, and any bugs found.

Rules that carry over from the old app (put them in `AGENTS.md` in Step 1):

- Next.js 16: use `src/proxy.ts` (not `middleware.ts`). `params`, `searchParams`, `cookies()` and `headers()` are async.
- Every mutating server action calls `requireUser()` or `requireCan(permission)` first. Server actions are public HTTP endpoints.
- Logic that must not be callable over the network goes in modules **without** `"use server"`.
- UI uses the design tokens in `globals.css`. No hard-coded colours.
- Secrets never go in `NEXT_PUBLIC_*` variables and are never committed.

---

## Step 0: Accounts, tools and decisions (½ day)

**Tools:** Node 22 LTS (`node -v`), Git, and VS Code.

**Accounts to create now** (the rest can wait until their step):

- GitHub (a private repo, `maxdrive`)
- Hosting: **Vercel** (recommended) or Netlify
- Neon (Postgres): one project with two branches, `main` (production) and `dev`
- Firebase: **two projects**, `maxdrive-dev` and `maxdrive-prod`

**Decide before Step 1:**

| Decision     | Recommendation                                                            | Why                                                                                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hosting      | **Vercel**                                                                | Next.js 16 features such as `proxy.ts`, server actions and image optimisation work without adapters. The old app hit several Netlify build issues (secret scanning flagged public Firebase variables, publish-dir config). |
| Environments | Production plus preview, each with its own DB branch and Firebase project | Testing on preview URLs never touches real customer data.                                                                                                                                                                  |
| Domain       | Connect `maxdrive.com` at Step 1                                          | Then cookies, Firebase authorized domains and server-action origins are right from day one.                                                                                                                                |

✅ **Done when:** you can sign in to every account, and the empty GitHub repo exists.

---

## Step 1: Next.js skeleton, deployed (½ day)

**1.1 Scaffold** (run inside `C:\Users\hp\Desktop\site\md`):

```bash
npx create-next-app@latest . --ts --tailwind --eslint --app --src-dir --import-alias "@/*"
```

Then set `"name": "maxdrive"` in `package.json` and add a `.nvmrc` containing `22`.

**1.2 Project hygiene**

- `tsconfig.json`: keep `"strict": true`.
- Prettier with `prettier-plugin-tailwindcss` (copy `.prettierrc.json` from the old app).
- Scripts: `typecheck` (`tsc --noEmit`), `lint` (`eslint`), `format`.
- `.gitignore` covers `.env*` except `.env.example`.
- Copy `AGENTS.md` from the old app and trim it to what exists so far.

**1.3 Folder layout** (same as the old app, created empty):

```
src/
  app/            routes only, kept thin
  features/       auth/, storefront/, admin/, workshop/ … (feature code)
  shared/         authz/, components/, config/, db/, lib/, utils/
  proxy.ts
```

**1.4 Env validation:** `src/shared/config/env.ts` parses `process.env` with **zod**, with
separate server and client schemas. A missing or bad variable should fail the build with a
clear message, not crash at runtime. Start it with just `NEXT_PUBLIC_APP_URL`.

**1.5 Baseline safety:** copy `securityHeaders` and `poweredByHeader: false` from the old
`next.config.ts`. Leave out the AREA redirects and the hard-coded
`serverActions.allowedOrigins`; add origins only if a proxy or a custom domain needs them.

**1.6 Health check:** `src/app/api/health/route.ts` returns `{ ok: true, commit }`, where
`commit` is the git SHA from the host's env. This shows exactly which build is live.

**1.7 Deploy:** import the repo into Vercel, set `NEXT_PUBLIC_APP_URL` for Production and
Preview, and attach the domain.

✅ **Done when:**

- [ ] The production URL serves the default page over HTTPS on `maxdrive.com`.
- [ ] `/api/health` shows the latest commit SHA.
- [ ] A PR creates a working preview URL.
- [ ] Security headers show in DevTools → Network → Response headers.

---

## Step 2: Design foundation (1 day)

We need the look in place before the auth pages, so we build it next.

- Copy `src/app/globals.css` (the **Horizon tokens** plus light and dark themes) from the old app.
- Set up fonts with `next/font` and the theme with `next-themes`, using the `data-theme` attribute to match the CSS.
- Run `npx shadcn@latest init`, then add only these primitives: button, input, card,
  dialog, separator, skeleton, tooltip. Restyle them to the tokens using the old app's
  `src/shared/components/ui/*` as reference.
- App pieces: `logo.tsx`, `theme-toggle.tsx`, `providers.tsx` (from `shared/components/app`).
- `design/maxdrive-themes.html` is the visual reference.
- Build a temporary `/styleguide` page that shows every token and primitive in both themes.
  Delete it before launch, or hide it behind staff auth.

✅ **Done when:**

- [ ] `/styleguide` looks right in light and dark on desktop and phone, live.
- [ ] Switching themes doesn't flash the wrong theme on reload.
- [ ] No hex colours appear outside `globals.css` (`grep -r "#[0-9a-fA-F]\{6\}" src --include=*.tsx` finds nothing).

---

## Step 3: Database foundation (½ day)

- Install `drizzle-orm`, `drizzle-kit`, `@neondatabase/serverless`, `ws` and `dotenv`.
- `src/shared/db/index.ts`: use the **`neon-serverless`** driver, because it supports transactions, which checkout and stock need later.
- Schema for **this step only:** `app_user` (id, auth_uid unique, email, name, phone, photo_url, timestamps, last_sign_in_at).
- Workflow:
  - `db:generate` creates SQL migrations, which are committed to git.
  - `db:migrate` applies them.
  - Never use `db:push` against production.
- `DATABASE_URL`: the Neon `dev` branch for local and Preview, the `main` branch for Production.
- Extend `/api/health` to run `select 1` and report `db: "ok"`.

✅ **Done when:**

- [ ] `/api/health` shows `db: "ok"` on production and on a preview, each pointing at its own DB branch.
- [ ] The migration has been applied to both branches, and the migration files are in git.

---

## Step 4: Authentication (2–3 days) ⚠️ the most important step

Same design as the old app: **Firebase Auth on the client, and an httpOnly session cookie
verified on the server.** Port the files one by one and read each.

### 4.1 Firebase setup (do this for both the dev and prod projects)

- Enable the providers: **Email/Password** and **Google**.
- **Authorized domains:** `localhost`, your Vercel preview domain and `maxdrive.com`
  (plus `www`). Leaving one out is the classic "Google sign-in works locally but not live" bug.
- Create a service account key (Project settings → Service accounts). Its values go into
  `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY`.
- Turn on email enumeration protection.

### 4.2 Environment variables (add them to `env.ts` and `.env.example`)

```
NEXT_PUBLIC_FIREBASE_API_KEY / _AUTH_DOMAIN / _PROJECT_ID / _APP_ID   (public config, which is fine to expose)
FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY      (secret)
SESSION_COOKIE_DAYS=7
```

⚠️ **`FIREBASE_PRIVATE_KEY`:** in `admin.ts`, convert literal `\n` to real newlines
(`.replace(/\\n/g, "\n")`). Paste the key into Vercel **without** surrounding quotes.
Broken newlines are the most common cause of a deploy that works locally and fails live.

### 4.3 Server side

| File                            | What it does                                                                                                                                                                                                                                                                                                                                                                                      | Old-app reference                       |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `shared/lib/firebase/client.ts` | Initialises the client SDK once                                                                                                                                                                                                                                                                                                                                                                   | same path                               |
| `shared/lib/firebase/admin.ts`  | Initialises `firebase-admin` once (`import "server-only"`)                                                                                                                                                                                                                                                                                                                                        | same path                               |
| `app/api/auth/session/route.ts` | `POST`: checks for a same-origin request, then `verifyIdToken(token, true)`, rejects if `auth_time` is more than 5 minutes old, then `createSessionCookie`, sets the `__session` cookie (httpOnly, Secure in production, SameSite=Lax) and upserts `app_user`. `DELETE`: clears the cookie; `?everywhere=1` also calls `revokeRefreshTokens`. **Leave out the cart merge until the cart exists.** | same path                               |
| `shared/authz/session.ts`       | `getSession()` calls `verifySessionCookie(value, true)`. `getCurrentUser()` loads or upserts `app_user`. Both are wrapped in React `cache()`.                                                                                                                                                                                                                                                     | same path, minus the staff part for now |
| `shared/authz/can.ts`           | `requireUser()` for now; `requireStaff` and `requireCan` come in Step 5                                                                                                                                                                                                                                                                                                                           | same path                               |
| `src/proxy.ts`                  | Optimistic redirect to `/sign-in?next=…` when the cookie is **missing**, on `/account/*` and `/admin/*`. It is **not** the security check.                                                                                                                                                                                                                                                        | same file                               |

Also validate `?next=` on the client: allow only relative paths that start with a single
`/`, so the sign-in page can't be used as an open redirect.

### 4.4 UI

- `(auth)` route group: `/sign-in`, `/sign-up`, `/forgot-password` (port `features/auth/client/auth-form.tsx`).
- `AuthProvider` in `providers.tsx`: listens to `onIdTokenChanged` and keeps the cookie in sync.
- User menu in the header: shows **Sign in** when signed out, and your name and **Sign out** when signed in.
- `/account`: a simple page showing the signed-in user from `getCurrentUser()`.
- `/account/security`: change password, linked providers, and "sign out everywhere" (port `security-panel.tsx`).
- Mark auth pages `noindex`.

### 4.5 Test checklist (run on the **production URL**, then on a phone)

- [ ] Sign up with email and password. An `app_user` row appears in the Neon `main` branch.
- [ ] Sign out, then sign back in. Google sign-in works.
- [ ] Visiting `/account` while signed out goes to `/sign-in?next=/account`, and you come back there after signing in.
- [ ] `/sign-in?next=https://evil.com` does **not** redirect off-site.
- [ ] The `__session` cookie is HttpOnly, Secure and SameSite=Lax (DevTools → Application → Cookies).
- [ ] Deleting or changing the cookie by hand logs you out cleanly, without a 500 error.
- [ ] "Sign out everywhere" logs out a second browser on its next request.
- [ ] The forgot-password email arrives and the reset works.
- [ ] `POST /api/auth/session` from another origin returns 403.
- [ ] A server action called while signed out returns "You must be signed in." (add a tiny test action and remove it after).

✅ **Done when** every box above is ticked, live.

---

## Step 5: Staff roles and the admin gate (1–2 days)

- Schema: `role`, `permission`, `role_permission`, `staff_member`, `invitation`, `audit_log` (copy from the old `schema/users.ts`).
- Seed script: the **6 roles and 19 permissions** from the old `seed.ts`. It must be safe to run twice.
- `db:grant-owner <email>` script to make the first owner.
- `getStaffContext()`, `requireStaff()`, `requireCan(permission)` and `can()` (port the rest of `session.ts` and `can.ts`).
- `/admin` layout: no staff membership gives 404 or a redirect. Show an empty admin shell with a nav that only lists what your permissions allow.
- Invitations: `/invite/[token]` lets someone sign in with the invited email and creates their `staff_member` row.

✅ **Done when:**

- [ ] The owner can open `/admin`. A normal customer account gets turned away, even by typing the URL directly.
- [ ] An invited staff member joins with the right role and only sees their nav items.
- [ ] Role changes are written to `audit_log`.

---

## Later steps (we'll expand each one when we get there)

Each of these is its own deploy-and-verify step, in this order:

6. **Store settings:** the `store_settings` singleton, the settings page, and `siteConfig`.
7. **Catalog:** categories, products (part/OEM numbers, condition, warranty), R2 image uploads, vehicles and fitment.
8. **Inventory:** stock levels, adjustments and the movements log. All changes go through `applyStockChange()`.
9. **Storefront:** home, shop, category and product pages, the vehicle finder, ⌘K search and filters.
10. **Cart and checkout:** a server cart for guests and users (merged on sign-in, so add the merge to the session route here), server-side pricing, atomic stock, Paystack with an idempotent webhook, pay-on-pickup, rate limiting, and an expiry job for unpaid orders.
11. **Orders:** customer order pages and `/track`, plus admin fulfilment and recording sales.
12. **Workshop:** the services catalog, the booking wizard with an advisory lock, and the admin bookings view.
13. **Back office:** customers, suppliers, purchases, finance (income, expenses, invoices, coupons), reviews.
14. **Notifications:** Resend email and WhatsApp.
15. **Analytics and reports, plus SEO:** sitemap, robots, JSON-LD, OG images.
16. **Quality:** Sentry, PostHog, Inngest, Upstash rate limits, and tests for checkout, stock and auth.
17. **Launch checklist.**
