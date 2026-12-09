# CodeWax Web (Next.js)

This directory is reserved for the new CodeWax Next.js App Router application.

## Target runtime

- Next.js + TypeScript on Vercel
- Supabase PostgreSQL, Auth, and Storage
- Server-only access for privileged operations
- Row Level Security (RLS) and server-side role checks

## Migration contract

Do not replace the legacy QloApps storefront or admin until the matching Next.js routes pass visual and functional parity checks. The existing PHP/Smarty implementation at the repository root remains the reference during migration.

The app scaffold and dependencies will be added in the next implementation step after route, module, and asset inventory. Do not deploy this directory as a public production app while it is only a placeholder.

See [the migration plan](../../MIGRATION_PLAN_NEXT_SUPABASE.md).
