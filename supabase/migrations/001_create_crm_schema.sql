-- Supabase CRM Schema Migration
-- This migration creates all tables needed for the restaurant CRM system

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- PROFILES TABLE (auto-created from auth.users via trigger)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT,
  email TEXT UNIQUE,
  email_verified BOOLEAN DEFAULT FALSE,
  image TEXT,
  role TEXT DEFAULT 'staff',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.prfofiles ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Users can view their own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- ============================================================================
-- RESTAURANTS TABLE (multi-tenant)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.restaurants (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  address TEXT,
  phone TEXT,
  email TEXT,
  cuisine_type TEXT,
  timezone TEXT DEFAULT 'UTC',
  operating_hours TEXT,
  max_capacity INTEGER,
  tax_rate DECIMAL(6, 4) DEFAULT 0.08875,
  currency TEXT DEFAULT 'USD',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own restaurants" ON public.restaurants
  FOR SELECT USING (auth.uid() = owner_id);

CREATE POLICY "Users can update their own restaurants" ON public.restaurants
  FOR UPDATE USING (auth.uid() = owner_id);

CREATE POLICY "Users can delete their own restaurants" ON public.restaurants
  FOR DELETE USING (auth.uid() = owner_id);

CREATE POLICY "Users can insert restaurants" ON public.restaurants
  FOR INSERT WITH CHECK (auth.uid() = owner_id);

-- ============================================================================
-- STAFF ASSIGNMENTS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.staff_assignments (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  permissions TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.staff_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view staff assignments for their restaurants" ON public.staff_assignments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = staff_assignments.restaurant_id
      AND r.owner_id = auth.uid()
    )
    OR user_id = auth.uid()
  );

CREATE POLICY "Restaurant owners can manage staff" ON public.staff_assignments
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = staff_assignments.restaurant_id
      AND r.owner_id = auth.uid()
    )
  );

-- ============================================================================
-- CUSTOMERS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.customers (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT,
  phone TEXT NOT NULL,
  status TEXT DEFAULT 'active',
  lifetime_value DECIMAL(10, 2) DEFAULT 0,
  total_visits INTEGER DEFAULT 0,
  last_visit TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view customers from their restaurants" ON public.customers
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = customers.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid()
        AND sa.restaurant_id = r.id
      ))
    )
  );

CREATE POLICY "Restaurant staff can manage customers" ON public.customers
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = customers.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid()
        AND sa.restaurant_id = r.id
      ))
    )
  );

-- ============================================================================
-- CUSTOMER INTERACTIONS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.customer_interactions (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  customer_id TEXT NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.customer_interactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can view interactions for their restaurants" ON public.customer_interactions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = customer_interactions.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid()
        AND sa.restaurant_id = r.id
      ))
    )
  );

CREATE POLICY "Staff can manage interactions" ON public.customer_interactions
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = customer_interactions.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid()
        AND sa.restaurant_id = r.id
      ))
    )
  );

-- ============================================================================
-- RESTAURANT TABLES (seating)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.restaurant_tables (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  table_number INTEGER NOT NULL,
  capacity INTEGER NOT NULL,
  status TEXT DEFAULT 'available',
  section TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.restaurant_tables ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can view tables for their restaurants" ON public.restaurant_tables
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = restaurant_tables.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid()
        AND sa.restaurant_id = r.id
      ))
    )
  );

CREATE POLICY "Staff can manage tables" ON public.restaurant_tables
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = restaurant_tables.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid()
        AND sa.restaurant_id = r.id
      ))
    )
  );

-- ============================================================================
-- RESERVATIONS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.reservations (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  customer_id TEXT NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  table_id TEXT REFERENCES public.restaurant_tables(id),
  reservation_date TIMESTAMP WITH TIME ZONE NOT NULL,
  party_size INTEGER NOT NULL,
  status TEXT DEFAULT 'confirmed',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can view reservations" ON public.reservations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = reservations.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid()
        AND sa.restaurant_id = r.id
      ))
    )
  );

CREATE POLICY "Staff can manage reservations" ON public.reservations
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = reservations.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid()
        AND sa.restaurant_id = r.id
      ))
    )
  );

-- ============================================================================
-- WAITLIST TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.waitlist (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  customer_id TEXT NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  party_size INTEGER NOT NULL,
  status TEXT DEFAULT 'waiting',
  position INTEGER NOT NULL,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.waitlist ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can view waitlist" ON public.waitlist
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = waitlist.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid()
        AND sa.restaurant_id = r.id
      ))
    )
  );

CREATE POLICY "Staff can manage waitlist" ON public.waitlist
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = waitlist.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid()
        AND sa.restaurant_id = r.id
      ))
    )
  );

-- ============================================================================
-- MENU ITEMS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.menu_items (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  cost DECIMAL(10, 2),
  prep_time INTEGER,
  is_available BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can view menu items" ON public.menu_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = menu_items.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid()
        AND sa.restaurant_id = r.id
      ))
    )
  );

CREATE POLICY "Staff can manage menu items" ON public.menu_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = menu_items.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid()
        AND sa.restaurant_id = r.id
      ))
    )
  );

-- ============================================================================
-- ORDERS TABLE (replaced stripePaymentId with paystackPaymentId)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.orders (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  order_number SERIAL NOT NULL UNIQUE,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  reservation_id TEXT REFERENCES public.reservations(id),
  customer_id TEXT REFERENCES public.customers(id),
  table_id TEXT REFERENCES public.restaurant_tables(id),
  staff_id UUID REFERENCES auth.users(id),
  total DECIMAL(10, 2) NOT NULL,
  tax DECIMAL(10, 2) DEFAULT 0,
  status TEXT DEFAULT 'pending',
  payment_status TEXT DEFAULT 'unpaid',
  payment_method TEXT,
  paystack_payment_id TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can view orders" ON public.orders
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = orders.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid()
        AND sa.restaurant_id = r.id
      ))
    )
  );

CREATE POLICY "Staff can manage orders" ON public.orders
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = orders.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid()
        AND sa.restaurant_id = r.id
      ))
    )
  );

-- ============================================================================
-- ORDER ITEMS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.order_items (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  order_id TEXT NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  menu_item_id TEXT NOT NULL REFERENCES public.menu_items(id),
  quantity INTEGER NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  status TEXT DEFAULT 'pending',
  special_instructions TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can view order items" ON public.order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      JOIN public.restaurants r ON r.id = o.restaurant_id
      WHERE o.id = order_items.order_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid()
        AND sa.restaurant_id = r.id
      ))
    )
  );

CREATE POLICY "Staff can manage order items" ON public.order_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      JOIN public.restaurants r ON r.id = o.restaurant_id
      WHERE o.id = order_items.order_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid()
        AND sa.restaurant_id = r.id
      ))
    )
  );

-- ============================================================================
-- INVENTORY TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.inventory (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  item_name TEXT NOT NULL,
  category TEXT,
  supplier TEXT,
  quantity DECIMAL(10, 2) NOT NULL,
  unit TEXT NOT NULL,
  cost_per_unit DECIMAL(10, 2),
  reorder_level DECIMAL(10, 2),
  last_restocked TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can view inventory" ON public.inventory
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = inventory.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid()
        AND sa.restaurant_id = r.id
      ))
    )
  );

CREATE POLICY "Staff can manage inventory" ON public.inventory
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = inventory.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid()
        AND sa.restaurant_id = r.id
      ))
    )
  );

-- ============================================================================
-- SUPPLIERS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.suppliers (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT,
  contact_name TEXT,
  phone TEXT,
  email TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can view suppliers" ON public.suppliers
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = suppliers.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid()
        AND sa.restaurant_id = r.id
      ))
    )
  );

CREATE POLICY "Staff can manage suppliers" ON public.suppliers
  FOR UPDATE, DELETE USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = suppliers.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid()
        AND sa.restaurant_id = r.id
      ))
    )
  );
CREATE POLICY "Staff can add suppliers"
ON public.suppliers
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.restaurants r
    WHERE r.id = suppliers.restaurant_id
      AND (
        r.owner_id = auth.uid()
        OR EXISTS (
          SELECT 1
          FROM public.staff_assignments sa
          WHERE sa.user_id = auth.uid()
            AND sa.restaurant_id = r.id
        )
      )
  )
);

-- ============================================================================
-- WASTE LOGS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.waste_logs (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  inventory_item_id TEXT REFERENCES public.inventory(id),
  item_name TEXT NOT NULL,
  quantity TEXT NOT NULL,
  unit TEXT,
  reason TEXT NOT NULL,
  cost DECIMAL(10, 2) DEFAULT 0,
  logged_by_user_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.waste_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can view waste logs" ON public.waste_logs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = waste_logs.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid()
        AND sa.restaurant_id = r.id
      ))
    )
  );

CREATE POLICY "Staff can manage waste logs" ON public.waste_logs
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = waste_logs.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid()
        AND sa.restaurant_id = r.id
      ))
    )
  );

-- ============================================================================
-- FEEDBACK ENTRIES TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.feedback_entries (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  customer_id TEXT REFERENCES public.customers(id),
  order_id TEXT REFERENCES public.orders(id),
  guest_name TEXT,
  rating INTEGER NOT NULL,
  comment TEXT,
  status TEXT DEFAULT 'new',
  logged_by_user_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.feedback_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can view feedback" ON public.feedback_entries
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = feedback_entries.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid()
        AND sa.restaurant_id = r.id
      ))
    )
  );

CREATE POLICY "Staff can manage feedback" ON public.feedback_entries
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = feedback_entries.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid()
        AND sa.restaurant_id = r.id
      ))
    )
  );

-- ============================================================================
-- ROLE PERMISSIONS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.role_permissions (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  permission_key TEXT NOT NULL,
  allowed BOOLEAN DEFAULT FALSE
);

ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Restaurant owners can manage role permissions" ON public.role_permissions
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = role_permissions.restaurant_id
      AND r.owner_id = auth.uid()
    )
  );

-- ============================================================================
-- AUDIT LOGS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  actor_user_id UUID REFERENCES auth.users(id),
  action TEXT NOT NULL,
  detail TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can view audit logs" ON public.audit_logs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = audit_logs.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid()
        AND sa.restaurant_id = r.id
      ))
    )
  );

-- ============================================================================
-- ANALYTICS EVENTS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.analytics_events (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  data TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can view analytics" ON public.analytics_events
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = analytics_events.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid()
        AND sa.restaurant_id = r.id
      ))
    )
  );

-- ============================================================================
-- FUNCTION: Auto-create profile on user signup
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, name, email, email_verified, role)
  VALUES (
    new.id,
    new.raw_user_meta_data ->> 'name',
    new.email,
    new.email_confirmed_at IS NOT NULL,
    'staff'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create trigger to auto-create profile on signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- INDEXES for Performance
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_restaurants_owner ON public.restaurants(owner_id);
CREATE INDEX IF NOT EXISTS idx_staff_assignments_user ON public.staff_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_staff_assignments_restaurant ON public.staff_assignments(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_customers_restaurant ON public.customers(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_orders_restaurant ON public.orders(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON public.orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_reservations_restaurant ON public.reservations(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_reservations_customer ON public.reservations(customer_id);
CREATE INDEX IF NOT EXISTS idx_menu_items_restaurant ON public.menu_items(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_inventory_restaurant ON public.inventory(restaurant_id);
