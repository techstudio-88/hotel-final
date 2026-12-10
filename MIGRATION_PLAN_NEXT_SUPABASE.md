# CodeWax Next.js + Supabase Migration Plan

## Decision

The target production platform is **Next.js on Vercel + Supabase (PostgreSQL, Auth, Storage)**. The PHP/MySQL QloApps runtime will not be part of the final production architecture.

## Non-negotiable migration principles

1. Preserve the existing QloApps storefront, admin, and booking UI as the visual reference. Rebuild screens in Next.js to match their layout, typography, spacing, assets, responsive behavior, and interaction states before replacing each route.
2. Keep the current QloApps PHP implementation intact as a read-only reference during migration. Do not delete or overwrite it while parity is incomplete.
3. Migrate functionality incrementally. A screen is not considered migrated merely because it renders; its permissions, validation, business rules, persistence, emails, files, and error states must work.
4. Never copy PHP/MySQL credentials or customer data into Git. Use Vercel environment variables and Supabase secrets.
5. Preserve upstream QloApps/PrestaShop/Webkul notices and every applicable component license. Rewriting the runtime does not transfer ownership of upstream code or assets.
6. Do not connect the unfinished migration branch to the existing production domain or replace any existing Vercel project until build, security, and parity checks pass.

## Repository findings (initial)

- The current default branch is `develop`.
- The repository is a QloApps fork and the root entry point `index.php` loads `config/config.inc.php`, then dispatches through QloApps' PHP dispatcher.
- The application uses PHP classes/controllers, Smarty `.tpl` templates, JavaScript/jQuery, a hook-based module system, and MySQL through QloApps data-access classes.
- `composer.json` requires PHP >=8.2 <8.6 and PHP extensions including PDO_MySQL, cURL, OpenSSL, SOAP, GD, DOM, SimpleXML, Phar, Zip, and mcrypt.
- Important legacy areas include `classes/`, `controllers/`, `admin-dev/`, `modules/`, `override/`, `themes/`, `mails/`, `pdf/`, `translations/`, and `webservice/`.
- No configured MySQL database credentials were found in the tracked `config/settings.inc.php` path; that file is not present in the repository response. Do not assume production data is available.
- This is an initial structural audit, not a complete feature-by-feature parity audit.

## Target architecture

- **Web application:** Next.js App Router + TypeScript, deployed on Vercel.
- **Data:** Supabase PostgreSQL with versioned SQL migrations.
- **Identity:** Supabase Auth; application roles and hotel/property membership enforced by database policies and server-side authorization.
- **Files:** Supabase Storage with private buckets by default and signed URLs for protected documents.
- **Server boundary:** Next.js Route Handlers / Server Actions for trusted operations. Supabase service-role credentials are server-only and must never be exposed to the browser.
- **Background work:** Vercel Cron or an external queue/worker for scheduled tasks, retries, emails, and integrations where execution duration requires it.
- **Observability:** structured server logs, audit events, error monitoring, and migration health checks.

## Migration phases

### Phase 0 — Baseline and inventory
- Capture screenshots and route maps for storefront, booking flow, customer account, admin, and module screens.
- Inventory every QloApps module, hook, controller, database table, scheduled task, email template, PDF, webservice, and external integration.
- Record the source file(s), business rules, permissions, and acceptance tests for each feature.
- Identify licensed third-party modules and their migration/replacement constraints.

### Phase 1 — Next.js foundation
- Create an isolated Next.js application under `apps/web/`.
- Add TypeScript, linting, formatting, environment validation, Supabase SSR clients, and a safe health route.
- Establish shared typography, spacing, colors, assets, responsive breakpoints, and visual regression tests from the existing UI.
- Keep the production site on its current deployment until the replacement is verified.

### Phase 2 — Identity and tenant foundation
- Design hotel/property, user, membership, role, permission, and audit-event tables.
- Configure Supabase Auth and row-level security (RLS).
- Add server-side authorization checks; never rely on hidden UI controls as access control.
- Test cross-hotel data isolation before importing real records.

### Phase 3 — Read-only core and visual parity
- Port the storefront shell and public hotel/property pages first.
- Rebuild the search and room-availability read paths.
- Port admin navigation and dashboard shell while matching the existing UI.
- Add visual screenshot comparisons at desktop and mobile sizes.

### Phase 4 — Transactional workflows
- Migrate booking creation, room inventory locking, price/tax calculation, cancellation, refunds, and payment-provider callbacks.
- Use database transactions/constraints and idempotency keys to prevent double bookings and duplicate payment events.
- Add integration and concurrency tests before enabling real transactions.

### Phase 5 — Operations and modules
- Migrate guests, staff, housekeeping, room status, reports, notifications, invoices/PDFs, localization, and each supported module in dependency order.
- Replace each legacy hook with an explicit typed event/service contract.
- Track unsupported or third-party features instead of silently dropping them.

### Phase 6 — Data migration and cutover
- Map the actual QloApps MySQL schema to PostgreSQL with repeatable import scripts.
- Validate row counts, relationships, totals, date/time zones, translations, files, and booking history.
- Run a controlled rehearsal and reconciliation.
- Cut over only after acceptance tests and rollback planning are complete.

## Definition of done for each migrated feature

- UI matches the reference at supported screen sizes.
- User roles and hotel boundaries are enforced server-side and by RLS where applicable.
- Validation, loading, empty, success, and error states are implemented.
- Data persists correctly and is covered by tests.
- Emails, documents, payment callbacks, and integrations work where relevant.
- No secret is exposed to client bundles or committed to Git.
- A feature parity note records what is migrated, partial, or not yet supported.

## Current status

- [x] Migration branch created: `migration/nextjs-supabase`
- [x] Initial repository architecture inspected
- [ ] Complete screen and route inventory
- [ ] Complete module, hook, and integration inventory
- [x] Next.js application scaffold, shared workspace shell, responsive navigation, Supabase SSR client, and health route
- [x] Core hotel/member/room/guest/reservation/payment/restaurant schema and initial RLS migrations
- [~] Core operations screens: dashboard, reservations, rooms, guests, housekeeping, restaurant, employees, taxes, reports, invoices, payments, rate plans, room features, and audit log
- [ ] Complete screen and route inventory (public storefront, guest account, admin, every QloApps module)
- [ ] Complete module, hook, scheduled-task, email, PDF, webservice, and integration inventory
- [ ] Visual parity implementation against captured QloApps screenshots at desktop and mobile sizes
- [ ] Complete remaining modules, permissions, persistence, email/document flows, and acceptance tests
- [ ] Data migration and reconciliation from the actual QloApps MySQL database
- [ ] Production build, security, end-to-end, and cross-tenant isolation verification
- [ ] Production cutover and rollback rehearsal

Recent frontend work on `migration/nextjs-supabase` includes the CodeWax hospitality palette, dashboard booking CTA, sign-out, accurate data-readiness indicator, rate-plan management, room-feature management, and read-only audit log. These additions have not yet passed a production build or end-to-end test.

**Release gate:** the existing QloApps implementation remains intact. Do not attach this migration branch to the production domain or replace the current site until parity and verification gates pass. Vercel API access for the known `codewax` project/team currently returns `403 Forbidden`, so deployment access must be restored before a release can be created.
