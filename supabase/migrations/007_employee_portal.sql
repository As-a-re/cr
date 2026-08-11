-- Employee portal: scheduling + time tracking. Additive only.

ALTER TABLE public.staff_assignments
  ADD COLUMN IF NOT EXISTS hourly_rate DECIMAL(10, 2);

CREATE TABLE IF NOT EXISTS public.shifts (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT,
  starts_at TIMESTAMP WITH TIME ZONE NOT NULL,
  ends_at TIMESTAMP WITH TIME ZONE NOT NULL,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.shifts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can view shifts for their restaurants" ON public.shifts
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = shifts.restaurant_id
      AND (r.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.staff_assignments sa
        WHERE sa.user_id = auth.uid() AND sa.restaurant_id = r.id
      ))
    )
  );

CREATE POLICY "Owners can manage shifts" ON public.shifts
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = shifts.restaurant_id AND r.owner_id = auth.uid())
  );

CREATE TABLE IF NOT EXISTS public.time_entries (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  restaurant_id TEXT NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  shift_id TEXT REFERENCES public.shifts(id) ON DELETE SET NULL,
  clock_in TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  clock_out TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.time_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can view time entries for their restaurants" ON public.time_entries
  FOR SELECT USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = time_entries.restaurant_id AND r.owner_id = auth.uid()
    )
  );

CREATE POLICY "Staff can manage their own time entries" ON public.time_entries
  FOR ALL USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.restaurants r
      WHERE r.id = time_entries.restaurant_id AND r.owner_id = auth.uid()
    )
  );
