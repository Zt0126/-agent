# CLAUDE.md — JobRadar AI

## Project Overview

JobRadar AI is a recruitment platform: job aggregation + AI resume optimization. Users upload resumes (Word/PDF), the system parses and optimizes them using AI, then matches users to aggregated job listings. Includes user dashboards and admin controls.

**Current phase:** Migrating from Vite+React+Express+SQLite prototype to Next.js+Supabase+PostgreSQL production app.

## Tech Stack

- **Framework:** Next.js 15+ (App Router) with TypeScript (strict)
- **Styling:** Tailwind CSS v4 + shadcn/ui
- **Auth:** Supabase Auth (email/password)
- **Database:** Supabase PostgreSQL with RLS
- **Storage:** Supabase Storage
- **Testing:** Playwright (E2E)
- **Deployment:** Vercel
- **Package manager:** pnpm

## Commands

```bash
pnpm dev              # Next.js dev server
pnpm dev:api          # Legacy Express API (being deprecated)
pnpm dev:all          # Both frontend + legacy API
pnpm build            # Production build
pnpm lint             # ESLint
pnpm exec tsc --noEmit # TypeScript typecheck
pnpm test             # Playwright E2E
```

## Directory Structure

```
app/                # Next.js App Router
  (marketing)/      # Public pages (no auth)
  (dashboard)/      # Auth-required user pages
  (admin)/          # Admin-only pages (role check)
  auth/             # Login, register, OAuth callback
  api/              # Route handlers + Vercel Cron
components/         # shadcn/ui primitives + custom components
lib/
  supabase/         # client.ts (browser), server.ts (SSR), admin.ts (service role)
  db/               # Supabase query functions (CRUD wrappers)
  services/         # AI analysis, parsing, export, crawler
  auth/             # Middleware, guards
  utils/            # format, dedupe, cn, constants
hooks/              # React hooks (useJobs, useResumes, etc.)
types/              # TypeScript interfaces + generated Supabase types
supabase/
  migrations/       # SQL migration files (numbered, idempotent)
tests/              # Playwright E2E specs
```

## Key Architecture Rules

1. **RLS everywhere** — Row Level Security on all tables. Users only see their own data. Admin bypass via `is_admin()` function.
2. **Server Components by default** — Only add `'use client'` when you need interactivity (forms, state, effects).
3. **Server Actions for mutations** — Use `"use server"` functions in `lib/db/` for data writes.
4. **Port, don't rewrite** — The old `src/utils/` files contain proven business logic (resume analysis, parsers, export). Port to TS preserving all logic.
5. **Supabase type safety** — Always use generated `Database` types from `supabase gen types`.

## Admin Access

- Set via database: `UPDATE public.profiles SET role = 'admin' WHERE id = '<uuid>';`
- Middleware blocks `/(admin)/*` for non-admin users
- RLS `is_admin()` function bypasses user-scoped policies
- Admin pages use service-role client (`lib/supabase/admin.ts`) for full data access

## Agent Guidelines

- **Schema changes**: Always create a new numbered migration in `supabase/migrations/`. Never modify the database directly.
- **Components**: Check shadcn/ui first before creating custom components. Use `npx shadcn@latest add <name>`.
- **Business logic**: Reuse from old `src/utils/` and `server/parsers/` — port to TypeScript, don't rewrite.
- **No dead code**: Don't generate placeholder code, TODO comments, or features not asked for.
- **Every step runnable**: After each change, `pnpm dev` must work, `pnpm build` must succeed.
