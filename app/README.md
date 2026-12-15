# codewax.dev — Simplified Hotel Platform

Modern, sellable React + TypeScript + Tailwind + Supabase hotel booking engine and property management console — replacing the complex 100+ tab legacy QloApps admin UI with **7 calm, essential operational screens** plus a **boutique guest booking website**.

## Included Screens

### Guest Website
- `/` — Boutique hero, live search bar, featured suites, properties showcase, and sanctuary highlights.
- `/rooms` — Real-time room search & availability filter (dates, property, guests, room style).
- `/rooms/:id` — Suite photo gallery, amenities, cancellation policy, promo code calculator, instant 1-step booking & printable receipt.
- `/my-bookings` — Self-service booking lookup by email/code, printable receipt, and automatic refund/cancellation requests.

### Admin Staff Console (`/admin`)
- **Overview** — Occupancy %, today's arrivals/departures with 1-click Check-In/Check-Out, live room housekeeping board, 14-day revenue chart, and recent bookings.
- **Bookings** — List view + interactive **14-day Tape Chart calendar**, full create/edit/delete CRUD, room assignment, inline payment recording, and printable invoices.
- **Rooms & Properties** — Room Types (with image presets & amenities), Physical Rooms (including batch creation), Properties, and Amenities CRUD.
- **Guests** — Searchable directory with VIP filter, derived stays & lifetime spend, full CRUD, and stay history drawer.
- **Payments & Refunds** — Revenue summary, payment recording/delete, and guest refund request review (Approve & Refund / Reject).
- **Offers & Rates** — Promo codes, seasonal rate adjustments, and cancellation policy tiers CRUD.
- **Settings** — Single-page Hotel & Brand identity (live-synced to the guest site), currency/tax defaults, staff roster CRUD, and Supabase connection status.

## Running Locally

```bash
cd app
cp .env.example .env   # Fill in VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Connected Supabase Project

Database schema and RLS policies live in the connected Supabase project (`init_hotel_platform_schema` migration). Public guests access catalog data and safe `SECURITY DEFINER` RPCs (`get_room_type_availability`, `create_guest_booking`, `lookup_guest_bookings`, `request_guest_refund`); staff operations require Supabase Auth.

> Production tip: After creating your owner/staff accounts, disable public signup in Supabase Auth settings.
