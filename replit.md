# Spendly — Personal Spending Tracker

A full-stack personal spending tracker that helps users log expenses, visualise spending patterns, and export data to CSV/Excel.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/spending-tracker run dev` — run the frontend (port 23640)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind + shadcn/ui + Recharts + Wouter
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Export: xlsx (Excel), CSV

## Where things live

- `lib/api-spec/openapi.yaml` — API contract (source of truth)
- `lib/db/src/schema/` — DB tables: categories, transactions, budgets
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/spending-tracker/src/` — React frontend

## Architecture decisions

- Contract-first: OpenAPI spec drives all types, generated hooks go to `@workspace/api-client-react`, Zod schemas to `@workspace/api-zod`
- Numeric amounts stored as `DECIMAL` strings in DB, converted to `number` in API responses
- Month param convention: `YYYY-MM` format; internally converted to `YYYY-MM-01` date for DB queries
- Export routes stream file downloads directly (CSV as text, Excel as buffer via `xlsx`)
- Categories are seeded as defaults; users can add custom ones

## Product

- Dashboard with total spent, budget progress, daily spend chart, category donut, and 6-month trend
- Quick-entry floating action button (FAB) + "N" keyboard shortcut for adding expenses
- Transaction history with search, filters (category, date, payment method, tags, amount), pagination, edit/delete
- Budget management: set overall monthly budget and per-category limits with progress bars
- Category management: rename, hide, or add custom categories with emoji icons
- Settings: currency, dark/light mode, data export (CSV + Excel)

## User preferences

- Default currency: INR (₹)

## Gotchas

- After changing `openapi.yaml`, always run codegen before touching frontend or backend
- `pnpm --filter @workspace/db run push` required after schema changes
- Never run `pnpm dev` at workspace root

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
