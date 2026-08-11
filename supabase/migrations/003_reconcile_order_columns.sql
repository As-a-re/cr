-- Reconcile orders/order_items column drift.
--
-- supabase/migrations/001_create_crm_schema.sql defines:
--   orders.total, orders.tax, order_items.price
-- but app/actions/orders.ts (the POS/KDS code) has always written to:
--   orders.total_amount, orders.tax_amount, order_items.unit_price, order_items.subtotal
--
-- Rather than guess which set of columns actually exists in a given
-- deployment's live database (it may have drifted from either file), this
-- migration makes BOTH sets of columns exist and keeps them in sync with a
-- trigger, and app/actions/orders.ts + app/actions/customer-portal.ts have
-- been updated to write to both. This is non-destructive: no column is
-- dropped or renamed, and existing rows are backfilled either direction.

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS total_amount DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS tax_amount DECIMAL(10, 2);

ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS unit_price DECIMAL(10, 2),
  ADD COLUMN IF NOT EXISTS subtotal DECIMAL(10, 2);

-- Backfill whichever side is empty from whichever side has data.
UPDATE public.orders SET total_amount = total WHERE total_amount IS NULL AND total IS NOT NULL;
UPDATE public.orders SET total = total_amount WHERE total IS NULL AND total_amount IS NOT NULL;
UPDATE public.orders SET tax_amount = tax WHERE tax_amount IS NULL AND tax IS NOT NULL;
UPDATE public.orders SET tax = tax_amount WHERE tax IS NULL AND tax_amount IS NOT NULL;

UPDATE public.order_items SET unit_price = price WHERE unit_price IS NULL AND price IS NOT NULL;
UPDATE public.order_items SET price = unit_price WHERE price IS NULL AND unit_price IS NOT NULL;
UPDATE public.order_items SET subtotal = price * quantity WHERE subtotal IS NULL AND price IS NOT NULL;

-- Going forward, keep total/total_amount, tax/tax_amount, and
-- price/unit_price/subtotal in sync automatically no matter which column a
-- given code path writes to, so this class of drift can't reoccur.

CREATE OR REPLACE FUNCTION public.sync_order_amount_columns()
RETURNS TRIGGER AS $$
BEGIN
  -- Whichever of the two columns was written, mirror it into the other.
  -- COALESCE-based (no OLD comparison needed) so this works identically on
  -- INSERT and UPDATE.
  NEW.total := COALESCE(NEW.total, NEW.total_amount);
  NEW.total_amount := COALESCE(NEW.total_amount, NEW.total);
  NEW.tax := COALESCE(NEW.tax, NEW.tax_amount);
  NEW.tax_amount := COALESCE(NEW.tax_amount, NEW.tax);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS orders_sync_amount_columns ON public.orders;
CREATE TRIGGER orders_sync_amount_columns
  BEFORE INSERT OR UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.sync_order_amount_columns();

CREATE OR REPLACE FUNCTION public.sync_order_item_price_columns()
RETURNS TRIGGER AS $$
BEGIN
  NEW.price := COALESCE(NEW.price, NEW.unit_price);
  NEW.unit_price := COALESCE(NEW.unit_price, NEW.price);
  NEW.subtotal := COALESCE(NEW.price, NEW.unit_price, 0) * NEW.quantity;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS order_items_sync_price_columns ON public.order_items;
CREATE TRIGGER order_items_sync_price_columns
  BEFORE INSERT OR UPDATE ON public.order_items
  FOR EACH ROW EXECUTE FUNCTION public.sync_order_item_price_columns();
