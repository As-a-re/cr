-- Promotions (discount codes) + marketing campaigns.
-- Additive only.

-- ============================================================================
-- PROMOTIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.promotions (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  description TEXT,
  discount_type TEXT NOT NULL, -- 'percentage' | 'fixed'
  discount_value DECIMAL(10, 2) NOT NULL CHECK (discount_value > 0),
  min_order_amount DECIMAL(10, 2) DEFAULT 0,
  usage_limit INTEGER, -- NULL = unlimited
  usage_count INTEGER DEFAULT 0,
  starts_at TIMESTAMP WITH TIME ZONE,
  expires_at TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS promotions_restaurant_code_key ON public.promotions (restaurant_id, code);

ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can manage promotions for their restaurants" ON public.promotions
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = promotions.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid() AND sa.restaurant_id = r.id
      ))
    )
  );

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS promo_code TEXT,
  ADD COLUMN IF NOT EXISTS promo_discount_amount DECIMAL(10, 2) DEFAULT 0;

-- ============================================================================
-- MARKETING CAMPAIGNS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.marketing_campaigns (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  segment_id TEXT NOT NULL,
  segment_name TEXT NOT NULL,
  campaign_type TEXT NOT NULL,
  offer_details TEXT,
  email_subject TEXT,
  email_body TEXT,
  sms_copy TEXT,
  audience_count INTEGER DEFAULT 0,
  status TEXT DEFAULT 'draft', -- 'draft' | 'sent' | 'failed'
  sent_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  sent_at TIMESTAMP WITH TIME ZONE
);

ALTER TABLE public.marketing_campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can manage campaigns for their restaurants" ON public.marketing_campaigns
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = marketing_campaigns.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid() AND sa.restaurant_id = r.id
      ))
    )
  );

-- Birthday tracking, referenced by the marketing "Upcoming Birthday Diners" segment.
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS birthday DATE;
