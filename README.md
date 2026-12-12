# MAXDRIVE

Auto parts store, inventory and workshop bookings. Next.js 16, rebuilt step by step and
deployed after every step.

- Plan: [`docs/REBUILD_GUIDE.md`](docs/REBUILD_GUIDE.md)
- Progress: [`docs/PROGRESS.md`](docs/PROGRESS.md)
- Notes for coding agents: [`AGENTS.md`](AGENTS.md)

## Local development

Requires Node 22 or newer.

```bash
npm install
cp .env.example .env.local   # Windows: copy .env.example .env.local
npm run dev
```

Before every push:

```bash
npm run check   # typecheck + lint + prettier
npm run build
```

Health check: <http://localhost:3000/api/health>
