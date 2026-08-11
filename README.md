# Restaurant Management System

A full-stack restaurant operations platform: CRM, reservations & waitlist, floor plan,
touch POS, kitchen display, menu & inventory management, staff & roles, and analytics —
all backed by a real Supabase database. No mock or demo data; every page reads and
writes through server actions to your own database.

## Tech Stack

- **Framework**: Next.js 16 (App Router, Server Actions), React 19, TypeScript
- **Database**: Supabase
- **Auth**: Supabase-auth (email/password)
- **Payments**: Paystack (`PaymentIntent` API), with an offline cash/comp fallback when no Paystack key is configured
- **AI features**: Google Gemini (no-show risk, upsell suggestions, sentiment, demand forecast, chat) — falls back to a simple heuristic if no key is configured
- **UI**: Tailwind CSS v4, shadcn/ui, lucide-react

## Getting Started

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
Copy `.env.example` to `.env.local` and fill in:
```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

PAYSTACK_SECRET_KEY=                     # optional — enables real card payments
NEXT_PUBLIC_PAYSTACK_PUBLISHABLE_KEY=    # optional

GEMINI_API_KEY=            # optional — enables real AI features
```

### 3. Push the database schema
```bash
npm run db:push
```
(`db:generate` / `db:migrate` / `db:studio` are also available for a migration-file
workflow instead of `db:push`.)

### 4. Run it
```bash
npm run dev
```
Visit `http://localhost:3000`, sign up, and you'll be walked through restaurant setup
(`/onboarding/setup` → `/onboarding/menu`), which creates your restaurant, seeds a
starter menu, and a small default floor plan — all real rows in your database.

## What's real vs. what's a placeholder

Everything reachable from the admin sidebar reads/writes real data:

| Area | Backed by |
|---|---|
| Customers, Reservations, Waitlist | `customers`, `reservations`, `waitlist` tables |
| Floor Plan, POS, Kitchen Display | `restaurant_tables`, `orders`, `order_items` |
| Menu, Inventory, Suppliers, Waste | `menu_items`, `inventory`, `suppliers`, `waste_logs` |
| Staff, Roles & Permissions | `staff_assignments`, `role_permissions` |
| Guest Feedback | `feedback_entries` |
| Data Privacy / Audit Trail | `audit_logs` (real customer-export & staff-change events) |
| Analytics | computed live from `orders`, `order_items`, `customers`, `reservations` — no hardcoded figures |
| Payments | real Stripe `PaymentIntent`s when `STRIPE_SECRET_KEY` is set; otherwise an honest offline "mark as paid" flow |

Two admin pages are intentionally **honest placeholders** rather than fake data, since
building them for real means integrating a third party we don't have access to here:
- **Integrations** — shows live, server-checked status (is `STRIPE_SECRET_KEY` /
  `GEMINI_API_KEY` actually set?) for what's built, and clearly labels
  Toast/OpenTable/DoorDash/QuickBooks as not-yet-built rather than pretending to be
  connected.
- **Social Monitor** — there's no live Google/Yelp/Instagram integration, so this
  surfaces your real, staff-logged guest feedback instead of fabricated social mentions.

## Known limitations

- **One active restaurant per account at a time.** The schema supports a user owning
  multiple restaurants (`restaurants.ownerId`), and operational tables — customers,
  reservations, tables, waitlist, menu, orders, inventory — are all scoped by
  `restaurantId`. But server actions that don't take an explicit `restaurantId`
  (most of them, for simplicity) resolve to the account's *oldest* restaurant. If you
  create a second restaurant, its operational data won't show up in the main app yet —
  that would need a location switcher wired through every action call.
- **Only the restaurant owner can use the operational pages** (POS, floor plan, etc.)
  today — the authorization checks in `app/actions/*.ts` are "does this user own this
  restaurant," not "is this user staff at this restaurant." The `staff_assignments` /
  roles infrastructure exists (and `orders.staffId` is tracked for when this is wired
  up), but staff members can't yet act on the owner's behalf.
- **Tip amounts and table turn times aren't tracked** — `orders` doesn't have a tip
  column or seated/cleared timestamps, so Staff Performance shows net sales and order
  count only.

## Project structure

```
app/
  actions/            Server actions — the only way pages touch the database
  admin/              Operator-facing pages (POS, KDS, floor plan, menu, inventory, ...)
  customers/          Customer directory & profile
  reservations/       Reservation list & booking
  waitlist/           Walk-in waitlist
  onboarding/         Restaurant setup wizard (creates real DB rows)
  api/ai/crm/         Gemini-backed AI endpoint (with heuristic fallback)
lib/
  db/schema.ts        Drizzle schema — source of truth for the data model
  db/index.ts         Drizzle/Postgres client
  auth.ts             better-auth config
  current-restaurant.ts / action-helpers.ts   Restaurant-resolution & auth helpers used across actions
  crm-store.tsx        Client-side UI state only (active role, in-app notifications) — no domain data lives here
components/
  admin-shell.tsx      Sidebar/topbar shell for the admin area
  ai-assistant-modal.tsx  AI assistant, fetches live restaurant data on open
  ui/                  shadcn/ui primitives
```

## Deployment

### Vercel (or similar)
1. Push to a Git repo, connect it to Vercel
2. Set the environment variables from `.env.example` in your project settings
3. Run `npm run db:push` against your production database (once, or wire it into your
   deploy pipeline) before first use
4. Deploy

### Self-hosted
```bash
npm run build
npm start
```

## License

MIT
