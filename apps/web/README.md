# CodeWax Web (Next.js)

This directory contains the CodeWax Next.js App Router application.

## Target runtime

- Next.js + TypeScript on Vercel
- Supabase PostgreSQL and Auth
- Tenant-scoped access through RLS and server-side role checks

## Local verification

Run from this directory:

```bash
npm install
npm run lint
npm run typecheck
npm run build
```

The Vercel project root is `apps/web`. Configure the Supabase project URL and publishable key in Vercel environment variables before testing authentication and tenant data.

## Migration contract

Keep the legacy QloApps storefront and admin intact as read-only references until each matching Next.js route passes visual and functional parity checks. A page is not migrated merely because it renders: permissions, validation, business rules, persistence, emails, files and error states must work.

See [the migration plan](../../MIGRATION_PLAN_NEXT_SUPABASE.md).
