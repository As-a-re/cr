-- Delivery integrations + review aggregation.
-- Additive only. Nothing here activates on its own — it all gates on the
-- relevant env vars (checked at the call site), so it's inert until real
-- credentials are added.

-- ============================================================================
-- DELIVERY: link internal orders back to their source platform + order id,
-- and log every inbound webhook so nothing is silently dropped if a
-- platform's payload shape doesn't match what we expect.
-- ============================================================================

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS external_platform TEXT, -- 'uber_eats' | 'doordash' | NULL (native)
  ADD COLUMN IF NOT EXISTS external_order_id TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS orders_external_order_key
  ON public.orders (restaurant_id, external_platform, external_order_id)
  WHERE external_platform IS NOT NULL AND external_order_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.delivery_webhook_logs (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT REFERENCES public.restaurants(id) ON DELETE CASCADE,
  platform TEXT NOT NULL, -- 'uber_eats' | 'doordash'
  event_type TEXT,
  external_order_id TEXT,
  order_id TEXT REFERENCES public.orders(id),
  status TEXT NOT NULL DEFAULT 'received', -- 'received' | 'processed' | 'error'
  error_message TEXT,
  raw_payload JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.delivery_webhook_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can view delivery logs for their restaurants" ON public.delivery_webhook_logs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = delivery_webhook_logs.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid() AND sa.restaurant_id = r.id
      ))
    )
  );
-- No public insert/update policy: webhook routes write via the admin
-- (service role) client only, since inbound requests come from Uber
-- Eats/DoorDash's servers, not an authenticated browser session.

-- ============================================================================
-- REVIEW AGGREGATION: which external listing maps to this restaurant, and a
-- cache of fetched reviews so the dashboard doesn't hit rate limits.
-- ============================================================================

ALTER TABLE public.restaurants
  ADD COLUMN IF NOT EXISTS google_place_id TEXT,
  ADD COLUMN IF NOT EXISTS tripadvisor_location_id TEXT;

CREATE TABLE IF NOT EXISTS public.external_reviews (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  platform TEXT NOT NULL, -- 'google' | 'tripadvisor'
  external_review_id TEXT,
  author_name TEXT,
  rating DECIMAL(2, 1),
  review_text TEXT,
  review_time TIMESTAMP WITH TIME ZONE,
  fetched_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS external_reviews_unique_key
  ON public.external_reviews (restaurant_id, platform, external_review_id);

ALTER TABLE public.external_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can view external reviews for their restaurants" ON public.external_reviews
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = external_reviews.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid() AND sa.restaurant_id = r.id
      ))
    )
  );
