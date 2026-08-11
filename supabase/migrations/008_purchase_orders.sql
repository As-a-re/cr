-- Purchase orders: connects suppliers to inventory so reorder suggestions
-- become trackable orders, and receiving one updates stock automatically.
-- This is PO management for restaurant staff, not a separate supplier login
-- portal — a real supplier-facing login system is a materially bigger
-- scope (its own auth, its own UI) that would need its own dedicated pass.

CREATE TABLE IF NOT EXISTS public.purchase_orders (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  supplier_id TEXT REFERENCES public.suppliers(id),
  supplier_name TEXT NOT NULL,
  status TEXT DEFAULT 'draft', -- 'draft' | 'sent' | 'received' | 'cancelled'
  total_cost DECIMAL(10, 2) DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  sent_at TIMESTAMP WITH TIME ZONE,
  received_at TIMESTAMP WITH TIME ZONE
);

ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can manage purchase orders for their restaurants" ON public.purchase_orders
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = purchase_orders.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid() AND sa.restaurant_id = r.id
      ))
    )
  );

CREATE TABLE IF NOT EXISTS public.purchase_order_items (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  purchase_order_id TEXT NOT NULL REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
  inventory_item_id TEXT REFERENCES public.inventory(id),
  item_name TEXT NOT NULL,
  quantity DECIMAL(10, 2) NOT NULL,
  unit TEXT,
  cost_per_unit DECIMAL(10, 2) DEFAULT 0
);

ALTER TABLE public.purchase_order_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can manage PO items for their restaurants" ON public.purchase_order_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.purchase_orders po
      JOIN public.restaurants r ON r.id = po.restaurant_id
      WHERE po.id = purchase_order_items.purchase_order_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid() AND sa.restaurant_id = r.id
      ))
    )
  );
