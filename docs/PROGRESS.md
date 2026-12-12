# MAXDRIVE rebuild: progress log

One entry per step: date, what landed, bugs found. The plan is in `REBUILD_GUIDE.md`.

## Step 2: Design foundation (2026-12-12), local checks done, waiting to deploy

Branch `step-2-design`.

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

**Still to do:** push, check the preview, merge, and tick the live checks.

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
