-- KISAAN BAZAAR repair migration
-- Safe to run after 001 on databases where KISAAN SHIELD already created
-- overlapping tables with a different shape.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Recreate the admin helper so this repair can also run after a partially
-- applied initial migration.
CREATE OR REPLACE FUNCTION public.kb_is_admin(check_uid UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS 'SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = check_uid AND role = ''admin'')';

-- The main KISAAN SHIELD app may already own a cart_items table. Add the
-- Bazaar cart relationship without replacing or deleting existing user data.
CREATE TABLE IF NOT EXISTS public.carts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id UUID REFERENCES public.carts(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  quantity NUMERIC(12, 2) NOT NULL DEFAULT 1 CHECK (quantity > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.cart_items
  ADD COLUMN IF NOT EXISTS cart_id UUID REFERENCES public.carts(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_kb_cart_items_cart_id
  ON public.cart_items(cart_id);

-- Allow a signed-in user to create/update only their own profile row.
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "kb_profiles_select_own" ON public.profiles;
CREATE POLICY "kb_profiles_select_own" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.kb_is_admin(auth.uid()));

DROP POLICY IF EXISTS "kb_profiles_insert_own" ON public.profiles;
CREATE POLICY "kb_profiles_insert_own" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "kb_profiles_update_own" ON public.profiles;
CREATE POLICY "kb_profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id OR public.kb_is_admin(auth.uid()))
  WITH CHECK (auth.uid() = id OR public.kb_is_admin(auth.uid()));

-- Recreate cart policies against the actual cart_id column.
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "kb_carts_own" ON public.carts;
CREATE POLICY "kb_carts_own" ON public.carts FOR ALL
  USING (auth.uid() = buyer_id)
  WITH CHECK (auth.uid() = buyer_id);

DROP POLICY IF EXISTS "kb_cart_items_own" ON public.cart_items;
CREATE POLICY "kb_cart_items_own" ON public.cart_items FOR ALL
  USING (
    cart_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.carts c
      WHERE c.id = cart_items.cart_id AND c.buyer_id = auth.uid()
    )
  )
  WITH CHECK (
    cart_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.carts c
      WHERE c.id = cart_items.cart_id AND c.buyer_id = auth.uid()
    )
  );

-- Ensure seller onboarding and listing tables have RLS enabled.
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seller_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
