-- Customer Portal Migration
-- Adds everything needed for a customer-facing side: public restaurant
-- pages, customer accounts (separate from staff/Supabase auth), QR/online
-- ordering, and self-service reservations. Additive only — nothing here
-- drops or renames existing columns, so existing staff-side features keep
-- working unchanged.

-- ============================================================================
-- RESTAURANTS: public slug + ordering/reservation toggles
-- ============================================================================

ALTER TABLE public.restaurants
  ADD COLUMN IF NOT EXISTS slug TEXT,
  ADD COLUMN IF NOT EXISTS online_ordering_enabled BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS online_reservations_enabled BOOLEAN DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS description TEXT;

-- Backfill a slug for any existing restaurants that don't have one yet,
-- derived from the name with a short unique suffix to avoid collisions.
UPDATE public.restaurants
SET slug = lower(regexp_replace(regexp_replace(name, '[^a-zA-Z0-9]+', '-', 'g'), '(^-|-$)', '', 'g'))
           || '-' || substr(id, 1, 6)
WHERE slug IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS restaurants_slug_key ON public.restaurants (slug);

-- ============================================================================
-- CUSTOMERS: portal login fields + loyalty points
-- ============================================================================

ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS password_hash TEXT,
  ADD COLUMN IF NOT EXISTS loyalty_points INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS marketing_opt_in BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS churn_risk TEXT DEFAULT 'unknown',
  ADD COLUMN IF NOT EXISTS churn_reason TEXT,
  ADD COLUMN IF NOT EXISTS churn_score INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS churn_updated_at TIMESTAMP WITH TIME ZONE;

-- A customer can only self-register once per restaurant/phone combination.
CREATE UNIQUE INDEX IF NOT EXISTS customers_restaurant_phone_key
  ON public.customers (restaurant_id, phone);

-- ============================================================================
-- CUSTOMER SESSIONS (portal login tokens — not Supabase auth.users)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.customer_sessions (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  customer_id TEXT NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS customer_sessions_token_idx ON public.customer_sessions (token);

-- RLS enabled with no public policies: this table holds session secrets and
-- is only ever touched via the server-side admin (service role) client from
-- 'use server' actions, never from the browser directly.
ALTER TABLE public.customer_sessions ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- ORDERS: track how/where an order originated
-- ============================================================================

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS order_type TEXT DEFAULT 'dine_in',
  ADD COLUMN IF NOT EXISTS placed_via TEXT DEFAULT 'staff';

-- ============================================================================
-- CUSTOMER FAVORITES (used by the portal's reorder/favorites UI)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.customer_favorites (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  customer_id TEXT NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  menu_item_id TEXT NOT NULL REFERENCES public.menu_items(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE (customer_id, menu_item_id)
);

ALTER TABLE public.customer_favorites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can view favorites for their restaurants" ON public.customer_favorites
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = customer_favorites.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid()
        AND sa.restaurant_id = r.id
      ))
    )
  );

-- ============================================================================
-- Public read access to menu items for the ordering page.
-- The existing "Staff can view menu items" policy stays intact; this adds
-- an additional, narrower policy so unauthenticated diners can see only
-- available items on restaurants that have ordering enabled.
-- ============================================================================

CREATE POLICY "Public can view available items for ordering-enabled restaurants"
  ON public.menu_items
  FOR SELECT
  USING (
    is_available = TRUE
    AND EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = menu_items.restaurant_id
      AND r.online_ordering_enabled = TRUE
    )
  );

CREATE POLICY "Public can view ordering-enabled restaurants"
  ON public.restaurants
  FOR SELECT
  USING (online_ordering_enabled = TRUE OR online_reservations_enabled = TRUE);
