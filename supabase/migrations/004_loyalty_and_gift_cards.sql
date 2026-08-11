-- Loyalty redemption + gift cards.
-- Additive only. The loyalty_points column on customers already exists
-- (002_customer_portal.sql); this adds what's needed to actually spend
-- those points, and a parallel gift card system.

-- ============================================================================
-- LOYALTY REWARDS CATALOG
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.loyalty_rewards (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  points_cost INTEGER NOT NULL CHECK (points_cost > 0),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.loyalty_rewards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can manage loyalty rewards" ON public.loyalty_rewards
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = loyalty_rewards.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid() AND sa.restaurant_id = r.id
      ))
    )
  );

CREATE POLICY "Public can view active rewards for ordering-enabled restaurants" ON public.loyalty_rewards
  FOR SELECT USING (
    is_active = TRUE
    AND EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = loyalty_rewards.restaurant_id AND r.online_ordering_enabled = TRUE
    )
  );

-- ============================================================================
-- LOYALTY REDEMPTIONS (ledger — every points spend is an append-only row)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.loyalty_redemptions (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  customer_id TEXT NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  reward_id TEXT REFERENCES public.loyalty_rewards(id),
  reward_name TEXT NOT NULL,
  points_spent INTEGER NOT NULL,
  status TEXT DEFAULT 'redeemed', -- 'redeemed' | 'fulfilled' | 'cancelled'
  order_id TEXT REFERENCES public.orders(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.loyalty_redemptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can view redemptions for their restaurants" ON public.loyalty_redemptions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = loyalty_redemptions.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid() AND sa.restaurant_id = r.id
      ))
    )
  );

CREATE POLICY "Staff can update redemption status" ON public.loyalty_redemptions
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = loyalty_redemptions.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid() AND sa.restaurant_id = r.id
      ))
    )
  );

-- ============================================================================
-- GIFT CARDS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.gift_cards (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  code TEXT NOT NULL UNIQUE,
  initial_balance DECIMAL(10, 2) NOT NULL CHECK (initial_balance > 0),
  balance DECIMAL(10, 2) NOT NULL,
  purchased_by_customer_id TEXT REFERENCES public.customers(id),
  recipient_name TEXT,
  recipient_email TEXT,
  message TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS gift_cards_code_idx ON public.gift_cards (code);

ALTER TABLE public.gift_cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can manage gift cards for their restaurants" ON public.gift_cards
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = gift_cards.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid() AND sa.restaurant_id = r.id
      ))
    )
  );

CREATE TABLE IF NOT EXISTS public.gift_card_transactions (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  gift_card_id TEXT NOT NULL REFERENCES public.gift_cards(id) ON DELETE CASCADE,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  amount DECIMAL(10, 2) NOT NULL, -- positive = loaded, negative = redeemed
  type TEXT NOT NULL, -- 'issue' | 'redeem' | 'adjustment'
  order_id TEXT REFERENCES public.orders(id),
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.gift_card_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can view gift card transactions" ON public.gift_card_transactions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = gift_card_transactions.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid() AND sa.restaurant_id = r.id
      ))
    )
  );

-- ============================================================================
-- Orders: track gift card + loyalty redemption applied to a sale
-- ============================================================================

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS gift_card_amount_applied DECIMAL(10, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS loyalty_points_redeemed INTEGER DEFAULT 0;
