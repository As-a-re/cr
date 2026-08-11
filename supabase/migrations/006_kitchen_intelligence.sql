-- Kitchen intelligence: real prep-time tracking.
-- order_items previously only had created_at, so there was no way to know
-- how long an item actually spent in prep vs. its menu estimate. Additive.

ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS started_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS ready_at TIMESTAMP WITH TIME ZONE;
