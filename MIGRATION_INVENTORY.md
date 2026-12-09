# CodeWax Migration Inventory — Initial Pass

Branch: `migration/nextjs-supabase`
Baseline ref: `develop`
Audit type: GitHub tree / entry-point inspection; not a complete runtime or database audit.

## Structural counts observed

| Area | Observed contents | Migration implication |
|---|---:|---|
| Root | PHP application with Composer manifest and QloApps directories | The current root is not a Next.js app |
| `modules/` | 63 entries (including `.htaccess` and `index.php`; 61 module directories) | Each module needs a capability, hook, dependency, and license inventory |
| `controllers/admin/` | 102 entries (101 PHP controller files plus index guard) | Admin routes need route-by-route parity mapping |
| `controllers/front/` | 43 entries (42 PHP controller files plus index guard) | Guest storefront/account/booking routes need parity mapping |
| `classes/` | 127 entries | Core models/services and booking rules need mapping |
| `themes/` | 6 entries including the hotel reservation theme | Smarty templates/assets are the visual source of truth |
| `tests/` | 7 entries | Existing tests are limited; new automated parity and workflow tests are required |

## Confirmed architectural details

- `index.php` includes `config/config.inc.php` and invokes `Dispatcher::getInstance()->dispatch()`.
- The front home controller calls Smarty hooks such as `displayHome`, `displayHomeTab`, and `displayHomeTabContent`, then renders the theme's `index.tpl`.
- Admin entry is routed through `admin-dev/index.php` and the same dispatcher system.
- `AGENTS.md` documents PHP 8.2–8.5, Smarty 3.x, JavaScript/jQuery, MySQL/MariaDB, MVC, modules/hooks, and overrides.
- `composer.json` confirms PHP and MySQL-specific extension dependencies such as `ext-pdo_mysql`; these are not directly portable to Vercel's Node.js runtime.
- The existing tracked repository does not include `config/settings.inc.php` at the expected path, so no database connection values were inspected or copied.

## Module groups spotted

- Hotel booking core: `hotelreservationsystem`
- Hotel room/search/theme blocks: `wkhotelroom`, `wkroomsearchblock`, `wkhotelfilterblock`, `wkhotelfeaturesblock`, `wkabouthotelblock`
- Payment integrations: `bankwire`, `cheque`, `qloduitkupayment`, `qlopaypalcommerce`
- External/operations integrations: `qlocmconnector`, `qlogooglehotelconnector`, `qlocrontaskmanager`
- Hotel reporting/reviews: `qlohotelreports`, `qlohotelreview`
- Dashboard/statistics: multiple `dash*` and `stats*` modules
- Storefront/customer blocks: cart, account, language, currency, newsletter, social, navigation, and footer modules

This list is representative, not exhaustive. It must not be treated as a final feature inventory.

## Next audit tasks

1. Enumerate all Smarty templates and static assets for storefront, booking, login/account, and admin.
2. Read the hotel reservation system module's main class, controllers, classes, templates, hooks, and SQL install/upgrade scripts.
3. Identify all booking/room/rate/availability tables and their relationships from module install SQL and model definitions.
4. Enumerate payment, email, PDF, cron, webservice, localization, and external connector behavior.
5. Create a traceable parity matrix: legacy file/module -> Next.js route/service -> Supabase table/RLS -> tests -> status.
6. Capture UI screenshots at desktop and mobile widths before implementing visual replacements.

## Guardrails

- No legacy PHP/Smarty files were deleted or rewritten in this audit.
- No Vercel project, domain, deployment, Supabase schema, or production data was changed by this inventory.
- No claim of feature parity or production readiness is made.
