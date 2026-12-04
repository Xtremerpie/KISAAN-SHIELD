-- ============================================================================
-- KISAAN BAZAAR (By KISAAN SHIELD) — Normalized Marketplace Schema & RLS
-- Compatible with existing KISAAN SHIELD Supabase Auth & public.profiles
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE OR REPLACE FUNCTION public.kb_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. PROFILES (Extends or creates public.profiles safely alongside KISAAN SHIELD)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT 'User',
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi', 'pa')),
  state TEXT NOT NULL DEFAULT 'Punjab',
  district TEXT NOT NULL DEFAULT 'Ludhiana',
  avatar_url TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS village_city TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS mobile_number TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN NOT NULL DEFAULT FALSE;

-- 2. USER ROLES (Normalized role table; users may have buyer and/or seller; never self-grant admin)
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('buyer', 'seller', 'admin')),
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, role)
);

CREATE OR REPLACE FUNCTION public.kb_is_admin(check_uid UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = check_uid AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- 3. SELLER PROFILES
CREATE TABLE IF NOT EXISTS public.seller_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  farmer_business_name TEXT NOT NULL,
  profile_photo TEXT,
  state TEXT NOT NULL,
  district TEXT NOT NULL,
  village_city TEXT,
  public_contact_note TEXT,
  short_description TEXT,
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi', 'pa')),
  available_delivery_regions TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  verification_status TEXT NOT NULL DEFAULT 'unverified'
    CHECK (verification_status IN ('unverified', 'pending', 'verified', 'rejected')),
  verification_notes TEXT,
  avg_rating NUMERIC(3, 2) NOT NULL DEFAULT 0.00,
  review_count INT NOT NULL DEFAULT 0,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Guard against sellers self-approving verification status
CREATE OR REPLACE FUNCTION public.kb_guard_seller_verification()
RETURNS TRIGGER AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.kb_is_admin(auth.uid()) THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.verification_status NOT IN ('unverified', 'pending') THEN
        NEW.verification_status := 'unverified';
      END IF;
    ELSIF TG_OP = 'UPDATE' THEN
      IF NEW.verification_status <> OLD.verification_status AND NEW.verification_status IN ('verified', 'rejected') THEN
        RAISE EXCEPTION 'Only administrators may verify or reject seller accounts';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_kb_seller_verification ON public.seller_profiles;
CREATE TRIGGER trg_kb_seller_verification
  BEFORE INSERT OR UPDATE ON public.seller_profiles
  FOR EACH ROW EXECUTE FUNCTION public.kb_guard_seller_verification();

-- 4. BUYER ADDRESSES (Strictly private to buyer)
CREATE TABLE IF NOT EXISTS public.buyer_addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label TEXT NOT NULL DEFAULT 'Home',
  recipient_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address_line TEXT NOT NULL,
  village_city TEXT NOT NULL,
  district TEXT NOT NULL,
  state TEXT NOT NULL,
  pincode TEXT NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. CATEGORIES (Admin editable)
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  name_pa TEXT NOT NULL,
  description TEXT,
  display_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. PRODUCTS
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  seller_id UUID NOT NULL REFERENCES public.seller_profiles(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  crop_type TEXT NOT NULL,
  variety TEXT,
  description TEXT NOT NULL,
  quality_grade TEXT,
  moisture_pct NUMERIC(4, 1),
  harvest_date DATE,
  production_year INT,
  organic_status TEXT NOT NULL DEFAULT 'conventional'
    CHECK (organic_status IN ('conventional', 'natural_unverified', 'certified_with_evidence')),
  organic_evidence_url TEXT,
  farming_method TEXT,
  packaging_type TEXT,
  storage_conditions TEXT,
  unit TEXT NOT NULL CHECK (unit IN ('kg', 'quintal', 'tonne', 'bag', 'piece')),
  price_per_unit NUMERIC(12, 2) NOT NULL CHECK (price_per_unit > 0),
  min_order_qty NUMERIC(10, 2) NOT NULL DEFAULT 1 CHECK (min_order_qty > 0),
  max_order_qty NUMERIC(10, 2),
  pricing_mode TEXT NOT NULL DEFAULT 'fixed' CHECK (pricing_mode IN ('fixed', 'negotiable')),
  bulk_available BOOLEAN NOT NULL DEFAULT FALSE,
  state TEXT NOT NULL,
  district TEXT NOT NULL,
  village_city TEXT,
  pickup_location_label TEXT,
  delivery_available BOOLEAN NOT NULL DEFAULT FALSE,
  availability_status TEXT NOT NULL DEFAULT 'in_stock'
    CHECK (availability_status IN ('in_stock', 'limited_stock', 'out_of_stock', 'seasonal')),
  expected_available_date DATE,
  listing_status TEXT NOT NULL DEFAULT 'draft'
    CHECK (listing_status IN ('draft', 'pending_review', 'published', 'paused', 'rejected', 'archived')),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_kb_products_status_state_cat
  ON public.products (listing_status, state, district, category_id, created_at DESC);

-- 7. PRODUCT IMAGES
CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  display_order INT NOT NULL DEFAULT 0,
  is_cover BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. PRODUCT INVENTORY (Transaction-safe stock tracking)
CREATE TABLE IF NOT EXISTS public.product_inventory (
  product_id UUID PRIMARY KEY REFERENCES public.products(id) ON DELETE CASCADE,
  available_qty NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (available_qty >= 0),
  reserved_qty NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (reserved_qty >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION public.kb_reserve_inventory(p_product_id UUID, p_qty NUMERIC)
RETURNS BOOLEAN AS $$
DECLARE
  curr_avail NUMERIC;
BEGIN
  SELECT available_qty INTO curr_avail
  FROM public.product_inventory
  WHERE product_id = p_product_id
  FOR UPDATE;

  IF curr_avail IS NULL OR curr_avail < p_qty THEN
    RETURN FALSE;
  END IF;

  UPDATE public.product_inventory
  SET available_qty = available_qty - p_qty,
      reserved_qty = reserved_qty + p_qty,
      updated_at = NOW()
  WHERE product_id = p_product_id;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 9. CARTS & 10. CART ITEMS
CREATE TABLE IF NOT EXISTS public.carts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id UUID NOT NULL REFERENCES public.carts(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  quantity NUMERIC(12, 2) NOT NULL CHECK (quantity > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (cart_id, product_id)
);
-- Existing KISAAN SHIELD installations may already have a cart_items table
-- with a different schema. Add the Bazaar relationship column before RLS
-- policies reference it; never drop or overwrite existing cart data.
ALTER TABLE public.cart_items
  ADD COLUMN IF NOT EXISTS cart_id UUID REFERENCES public.carts(id) ON DELETE CASCADE;


-- 11. ORDERS (Checkout Parent) & 12. SELLER ORDERS (1 Sub-Order per Seller)
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  fulfillment_type TEXT NOT NULL CHECK (fulfillment_type IN ('pickup', 'delivery')),
  delivery_address_snapshot JSONB,
  subtotal_amount NUMERIC(12, 2) NOT NULL CHECK (subtotal_amount >= 0),
  delivery_fee NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
  platform_fee NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (platform_fee >= 0),
  tax_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
  total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount >= 0),
  is_sandbox BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.seller_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  seller_id UUID NOT NULL REFERENCES public.seller_profiles(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'order_placed' CHECK (status IN (
    'order_placed', 'payment_pending', 'payment_confirmed',
    'accepted_by_farmer', 'preparing', 'ready_for_pickup',
    'shipped', 'delivered', 'completed',
    'cancelled', 'refund_pending', 'refunded', 'disputed'
  )),
  subtotal_amount NUMERIC(12, 2) NOT NULL CHECK (subtotal_amount >= 0),
  delivery_fee NUMERIC(12, 2) NOT NULL DEFAULT 0,
  platform_fee NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount >= 0),
  buyer_notes TEXT,
  is_sandbox BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_order_id UUID NOT NULL REFERENCES public.seller_orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_title TEXT NOT NULL,
  unit TEXT NOT NULL,
  quantity NUMERIC(12, 2) NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
  line_total NUMERIC(12, 2) NOT NULL CHECK (line_total >= 0)
);

CREATE TABLE IF NOT EXISTS public.order_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_order_id UUID NOT NULL REFERENCES public.seller_orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. PAYMENTS & 14. PAYMENT EVENTS (Webhook idempotency)
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('razorpay_sandbox', 'cashfree_sandbox', 'razorpay_live', 'cashfree_live')),
  provider_order_id TEXT UNIQUE,
  provider_payment_id TEXT,
  amount_paise BIGINT NOT NULL CHECK (amount_paise >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'authorized', 'captured', 'failed', 'refunded')),
  signature_verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_sandbox BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.payment_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_event_id TEXT NOT NULL UNIQUE,
  payment_id UUID REFERENCES public.payments(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. SELLER PAYMENT ACCOUNTS & 16. SETTLEMENTS & 17. REFUNDS
CREATE TABLE IF NOT EXISTS public.seller_payment_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id UUID NOT NULL UNIQUE REFERENCES public.seller_profiles(id) ON DELETE CASCADE,
  provider TEXT NOT NULL DEFAULT 'razorpay_route',
  linked_account_id TEXT,
  kyc_status TEXT NOT NULL DEFAULT 'not_started' CHECK (kyc_status IN ('not_started', 'pending', 'verified', 'rejected')),
  payouts_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.settlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_order_id UUID NOT NULL REFERENCES public.seller_orders(id) ON DELETE CASCADE,
  seller_id UUID NOT NULL REFERENCES public.seller_profiles(id) ON DELETE RESTRICT,
  gross_amount NUMERIC(12, 2) NOT NULL,
  commission_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  net_payout_amount NUMERIC(12, 2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'sandbox_pending' CHECK (status IN ('sandbox_pending', 'pending', 'settled', 'failed')),
  provider_transfer_id TEXT,
  is_sandbox BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.refunds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_order_id UUID NOT NULL REFERENCES public.seller_orders(id) ON DELETE CASCADE,
  payment_id UUID REFERENCES public.payments(id) ON DELETE SET NULL,
  requested_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'approved', 'processed', 'rejected')),
  is_sandbox BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 18. CONVERSATIONS & 19. MESSAGES (Authorized buyer-seller messaging)
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_order_id UUID REFERENCES public.seller_orders(id) ON DELETE SET NULL,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  seller_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_blocked BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (buyer_id, seller_user_id, product_id)
);

CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 2000),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 20. FAVOURITES
CREATE TABLE IF NOT EXISTS public.favourites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (buyer_id, product_id)
);

-- 21. REVIEWS (1 review per eligible completed seller_order)
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_order_id UUID NOT NULL UNIQUE REFERENCES public.seller_orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  seller_id UUID NOT NULL REFERENCES public.seller_profiles(id) ON DELETE CASCADE,
  buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  photo_url TEXT,
  is_hidden BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 22. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  link TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 23. COMPLAINTS
CREATE TABLE IF NOT EXISTS public.complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (target_type IN ('product', 'seller', 'order', 'review', 'message')),
  target_id UUID NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'investigating', 'resolved', 'dismissed')),
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 24. AUDIT LOGS
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata JSONB DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seller_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.buyer_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seller_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seller_payment_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favourites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Policies (using IF NOT EXISTS-safe DROP POLICY first)
DROP POLICY IF EXISTS "kb_user_roles_select" ON public.user_roles;
CREATE POLICY "kb_user_roles_select" ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id OR public.kb_is_admin(auth.uid()));

DROP POLICY IF EXISTS "kb_user_roles_insert_non_admin" ON public.user_roles;
CREATE POLICY "kb_user_roles_insert_non_admin" ON public.user_roles FOR INSERT
  WITH CHECK (auth.uid() = user_id AND role IN ('buyer', 'seller'));

DROP POLICY IF EXISTS "kb_seller_profiles_public_read" ON public.seller_profiles;
CREATE POLICY "kb_seller_profiles_public_read" ON public.seller_profiles FOR SELECT
  USING (TRUE);

DROP POLICY IF EXISTS "kb_seller_profiles_manage_own" ON public.seller_profiles;
CREATE POLICY "kb_seller_profiles_manage_own" ON public.seller_profiles FOR ALL
  USING (auth.uid() = user_id OR public.kb_is_admin(auth.uid()))
  WITH CHECK (auth.uid() = user_id OR public.kb_is_admin(auth.uid()));

DROP POLICY IF EXISTS "kb_buyer_addresses_private" ON public.buyer_addresses;
CREATE POLICY "kb_buyer_addresses_private" ON public.buyer_addresses FOR ALL
  USING (auth.uid() = buyer_id)
  WITH CHECK (auth.uid() = buyer_id);

DROP POLICY IF EXISTS "kb_categories_public_read" ON public.categories;
CREATE POLICY "kb_categories_public_read" ON public.categories FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "kb_categories_admin_write" ON public.categories;
CREATE POLICY "kb_categories_admin_write" ON public.categories FOR ALL
  USING (public.kb_is_admin(auth.uid()))
  WITH CHECK (public.kb_is_admin(auth.uid()));

DROP POLICY IF EXISTS "kb_products_read" ON public.products;
CREATE POLICY "kb_products_read" ON public.products FOR SELECT
  USING (
    listing_status = 'published'
    OR EXISTS (SELECT 1 FROM public.seller_profiles s WHERE s.id = products.seller_id AND s.user_id = auth.uid())
    OR public.kb_is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "kb_products_seller_write" ON public.products;
CREATE POLICY "kb_products_seller_write" ON public.products FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.seller_profiles s WHERE s.id = products.seller_id AND s.user_id = auth.uid())
    OR public.kb_is_admin(auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.seller_profiles s WHERE s.id = products.seller_id AND s.user_id = auth.uid())
    OR public.kb_is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "kb_product_images_read" ON public.product_images;
CREATE POLICY "kb_product_images_read" ON public.product_images FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "kb_product_images_write" ON public.product_images;
CREATE POLICY "kb_product_images_write" ON public.product_images FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.seller_profiles s ON s.id = p.seller_id
      WHERE p.id = product_images.product_id AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "kb_inventory_read" ON public.product_inventory;
CREATE POLICY "kb_inventory_read" ON public.product_inventory FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "kb_inventory_seller_write" ON public.product_inventory;
CREATE POLICY "kb_inventory_seller_write" ON public.product_inventory FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      JOIN public.seller_profiles s ON s.id = p.seller_id
      WHERE p.id = product_inventory.product_id AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "kb_carts_own" ON public.carts;
CREATE POLICY "kb_carts_own" ON public.carts FOR ALL
  USING (auth.uid() = buyer_id)
  WITH CHECK (auth.uid() = buyer_id);

DROP POLICY IF EXISTS "kb_cart_items_own" ON public.cart_items;
CREATE POLICY "kb_cart_items_own" ON public.cart_items FOR ALL
  USING (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_items.cart_id AND c.buyer_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_items.cart_id AND c.buyer_id = auth.uid()));

DROP POLICY IF EXISTS "kb_orders_own" ON public.orders;
CREATE POLICY "kb_orders_own" ON public.orders FOR SELECT
  USING (auth.uid() = buyer_id OR public.kb_is_admin(auth.uid()));

DROP POLICY IF EXISTS "kb_seller_orders_access" ON public.seller_orders;
CREATE POLICY "kb_seller_orders_access" ON public.seller_orders FOR SELECT
  USING (
    auth.uid() = buyer_id
    OR EXISTS (SELECT 1 FROM public.seller_profiles s WHERE s.id = seller_orders.seller_id AND s.user_id = auth.uid())
    OR public.kb_is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "kb_order_items_access" ON public.order_items;
CREATE POLICY "kb_order_items_access" ON public.order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.seller_orders so
      LEFT JOIN public.seller_profiles s ON s.id = so.seller_id
      WHERE so.id = order_items.seller_order_id
        AND (so.buyer_id = auth.uid() OR s.user_id = auth.uid() OR public.kb_is_admin(auth.uid()))
    )
  );

DROP POLICY IF EXISTS "kb_conversations_participants" ON public.conversations;
CREATE POLICY "kb_conversations_participants" ON public.conversations FOR ALL
  USING (auth.uid() = buyer_id OR auth.uid() = seller_user_id OR public.kb_is_admin(auth.uid()))
  WITH CHECK (auth.uid() = buyer_id OR auth.uid() = seller_user_id);

DROP POLICY IF EXISTS "kb_messages_participants" ON public.messages;
CREATE POLICY "kb_messages_participants" ON public.messages FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = messages.conversation_id
        AND (c.buyer_id = auth.uid() OR c.seller_user_id = auth.uid() OR public.kb_is_admin(auth.uid()))
    )
  )
  WITH CHECK (
    auth.uid() = sender_id AND EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = messages.conversation_id AND c.is_blocked = FALSE
        AND (c.buyer_id = auth.uid() OR c.seller_user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "kb_favourites_own" ON public.favourites;
CREATE POLICY "kb_favourites_own" ON public.favourites FOR ALL
  USING (auth.uid() = buyer_id)
  WITH CHECK (auth.uid() = buyer_id);

DROP POLICY IF EXISTS "kb_reviews_public_read" ON public.reviews;
CREATE POLICY "kb_reviews_public_read" ON public.reviews FOR SELECT
  USING (is_hidden = FALSE OR public.kb_is_admin(auth.uid()));

DROP POLICY IF EXISTS "kb_notifications_own" ON public.notifications;
CREATE POLICY "kb_notifications_own" ON public.notifications FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "kb_complaints_own_or_admin" ON public.complaints;
CREATE POLICY "kb_complaints_own_or_admin" ON public.complaints FOR SELECT
  USING (auth.uid() = reporter_id OR public.kb_is_admin(auth.uid()));

DROP POLICY IF EXISTS "kb_complaints_insert" ON public.complaints;
CREATE POLICY "kb_complaints_insert" ON public.complaints FOR INSERT
  WITH CHECK (auth.uid() = reporter_id);

DROP POLICY IF EXISTS "kb_audit_logs_admin" ON public.audit_logs;
CREATE POLICY "kb_audit_logs_admin" ON public.audit_logs FOR SELECT
  USING (public.kb_is_admin(auth.uid()));
