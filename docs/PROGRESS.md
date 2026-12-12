# MAXDRIVE rebuild: progress log

One entry per step: date, what landed, bugs found. The plan is in `REBUILD_GUIDE.md`.

## Step 1: Next.js skeleton (2026-12-12), local checks done, waiting to deploy

- Next.js **16.5.1**, React 19.3, Tailwind 4, TypeScript strict. **Cache Components** and
  Partial Prefetching are on (the create-next-app default in 16.5), so we follow the
  `"use cache"` model from the start.
- Prettier (with the Tailwind plugin) and `eslint-config-prettier`. Scripts: `typecheck`, `lint`, `format`, `format:check`, `check`.
- `src/shared/config/env.ts`: zod-validated env, loaded from `next.config.ts` so a bad value fails the build.
  `NEXT_PUBLIC_APP_URL` falls back to `NEXT_PUBLIC_VERCEL_URL` on preview deploys.
- Security headers, `poweredByHeader: false`, and `noindex` until launch.
- `GET /api/health` returns `{ ok, env, commit, time }` and runs per request (`connection()`).
- `.nvmrc` = 22. Local machine runs Node 26, which is fine; production uses 22+.
- Verified locally: typecheck, lint, Prettier and build all pass. `/api/health` responds, the headers are
  present, and a malformed `NEXT_PUBLIC_APP_URL` stops the build with a clear message.

**Still to do:** push to GitHub, connect Vercel, attach the domain, and tick the live checks in the guide.
