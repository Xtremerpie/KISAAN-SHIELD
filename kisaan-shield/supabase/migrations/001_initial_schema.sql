-- ============================================================================
-- KISAAN SHIELD — Initial PostgreSQL / Supabase Schema & Row Level Security
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper function for updated_at timestamps
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi', 'pa')),
  state TEXT NOT NULL DEFAULT 'Punjab',
  district TEXT NOT NULL DEFAULT 'Ludhiana',
  block_tehsil TEXT,
  roles TEXT[] NOT NULL DEFAULT ARRAY['farmer']::TEXT[],
  avatar_url TEXT,
  major_crops TEXT[] DEFAULT ARRAY[]::TEXT[],
  phone_private TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT valid_roles CHECK (roles <@ ARRAY['farmer', 'buyer', 'moderator', 'admin']::TEXT[])
);

-- Prevent non-admin users from granting themselves admin/moderator roles
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS TRIGGER AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    IF TG_OP = 'INSERT' THEN
      -- New users can only start as farmer and/or buyer
      NEW.roles := ARRAY(
        SELECT r FROM unnest(NEW.roles) AS r WHERE r IN ('farmer', 'buyer')
      );
      IF array_length(NEW.roles, 1) IS NULL THEN
        NEW.roles := ARRAY['farmer']::TEXT[];
      END IF;
    ELSIF TG_OP = 'UPDATE' THEN
      IF NOT ('admin' = ANY(OLD.roles)) THEN
        -- Preserve any existing moderator/admin only if already present, block adding them
        IF ('admin' = ANY(NEW.roles) AND NOT ('admin' = ANY(OLD.roles)))
           OR ('moderator' = ANY(NEW.roles) AND NOT ('moderator' = ANY(OLD.roles))) THEN
          RAISE EXCEPTION 'Unauthorized role escalation';
        END IF;
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_profiles_role_guard ON public.profiles;
CREATE TRIGGER trg_profiles_role_guard
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_escalation();

DROP TRIGGER IF EXISTS trg_profiles_updated ON public.profiles;
CREATE TRIGGER trg_profiles_updated
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Auto-create profile when a user signs up via Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, preferred_language, state, district, roles)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'Farmer User'),
    COALESCE(NEW.raw_user_meta_data->>'preferred_language', 'en'),
    COALESCE(NEW.raw_user_meta_data->>'state', 'Punjab'),
    COALESCE(NEW.raw_user_meta_data->>'district', 'Ludhiana'),
    CASE
      WHEN NEW.raw_user_meta_data->>'role' = 'buyer' THEN ARRAY['buyer']::TEXT[]
      ELSE ARRAY['farmer']::TEXT[]
    END
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. REGIONAL COMMUNITIES (Structured geo key prevents duplicate communities)
CREATE TABLE IF NOT EXISTS public.regional_communities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  state TEXT NOT NULL,
  district TEXT NOT NULL,
  block_tehsil TEXT NOT NULL DEFAULT '',
  display_name TEXT NOT NULL,
  description TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (state, district, block_tehsil)
);

-- 3. COMMUNITY MEMBERS
CREATE TABLE IF NOT EXISTS public.community_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id UUID NOT NULL REFERENCES public.regional_communities(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_blocked BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE (community_id, user_id)
);

-- 4. COMMUNITY MESSAGES (Realtime Group Chat)
CREATE TABLE IF NOT EXISTS public.community_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id UUID NOT NULL REFERENCES public.regional_communities(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 2000),
  is_flagged BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_community_messages_comm_time
  ON public.community_messages (community_id, created_at DESC);

-- 5. COMMUNITY POSTS
CREATE TABLE IF NOT EXISTS public.community_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id UUID NOT NULL REFERENCES public.regional_communities(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  crop_tag TEXT,
  title TEXT,
  content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 4000),
  image_url TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_community_posts_comm_time
  ON public.community_posts (community_id, created_at DESC);

-- 6. POST COMMENTS
CREATE TABLE IF NOT EXISTS public.post_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 1500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. POST LIKES
CREATE TABLE IF NOT EXISTS public.post_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (post_id, user_id)
);

-- 8. FARMER SURVEYS (30-day periodic crop survey header)
CREATE TABLE IF NOT EXISTS public.farmer_surveys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farmer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  community_id UUID REFERENCES public.regional_communities(id) ON DELETE SET NULL,
  state TEXT NOT NULL,
  district TEXT NOT NULL,
  reporting_period TEXT NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  next_due_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days'),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE INDEX IF NOT EXISTS idx_farmer_surveys_farmer
  ON public.farmer_surveys (farmer_id, submitted_at DESC);

-- 9. FARMER CROP RECORDS (Multiple crops per survey with standardized acres)
CREATE TABLE IF NOT EXISTS public.farmer_crop_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  survey_id UUID NOT NULL REFERENCES public.farmer_surveys(id) ON DELETE CASCADE,
  farmer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  crop_name TEXT NOT NULL,
  season TEXT NOT NULL CHECK (season IN ('Kharif', 'Rabi', 'Zaid', 'Perennial')),
  area_value NUMERIC(10, 3) NOT NULL CHECK (area_value > 0),
  area_unit TEXT NOT NULL,
  standardized_acres NUMERIC(12, 4) NOT NULL CHECK (standardized_acres > 0),
  sowing_month TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. CROP CATALOG
CREATE TABLE IF NOT EXISTS public.crop_catalog (
  id TEXT PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  name_pa TEXT NOT NULL,
  category TEXT NOT NULL,
  season TEXT NOT NULL,
  major_states TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  sowing_window TEXT NOT NULL,
  harvest_window TEXT NOT NULL,
  duration_days INT NOT NULL,
  soil_type TEXT NOT NULL,
  ph_min NUMERIC(3, 1) NOT NULL,
  ph_max NUMERIC(3, 1) NOT NULL,
  temp_min_c INT NOT NULL,
  temp_max_c INT NOT NULL,
  npk_n INT NOT NULL,
  npk_p INT NOT NULL,
  npk_k INT NOT NULL,
  msp_inr_quintal INT,
  msp_year TEXT,
  msp_source TEXT,
  details_json JSONB NOT NULL DEFAULT '{}'::JSONB,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. CROP TREND SNAPSHOTS (Aggregated anonymized regional estimates)
CREATE TABLE IF NOT EXISTS public.crop_trend_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  state TEXT NOT NULL,
  district TEXT NOT NULL,
  reporting_period TEXT NOT NULL,
  crop_name TEXT NOT NULL,
  total_area_acres NUMERIC(14, 2) NOT NULL,
  farmer_count INT NOT NULL,
  area_share_pct NUMERIC(6, 2) NOT NULL,
  farmer_share_pct NUMERIC(6, 2) NOT NULL,
  popularity_index NUMERIC(6, 2) NOT NULL,
  current_rank INT NOT NULL,
  previous_rank INT,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. AGRICULTURAL APP DIRECTORY (Verified Gov Services)
CREATE TABLE IF NOT EXISTS public.agricultural_app_directory (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  main_purpose TEXT NOT NULL,
  official_url TEXT NOT NULL,
  relevant_problem TEXT NOT NULL,
  instructions TEXT NOT NULL,
  verification_status TEXT NOT NULL CHECK (verification_status IN ('verified', 'unverified')),
  last_verified DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. FIELDS (Field Monitor)
CREATE TABLE IF NOT EXISTS public.fields (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  crop_name TEXT NOT NULL,
  location_label TEXT NOT NULL,
  area_acres NUMERIC(8, 2),
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. SENSOR DEVICES (Future ESP32/Arduino integration)
CREATE TABLE IF NOT EXISTS public.sensor_devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  field_id UUID NOT NULL REFERENCES public.fields(id) ON DELETE CASCADE,
  device_label TEXT NOT NULL,
  hardware_type TEXT NOT NULL DEFAULT 'ESP32',
  status TEXT NOT NULL DEFAULT 'demo' CHECK (status IN ('online', 'offline', 'demo')),
  last_seen_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. SENSOR READINGS
CREATE TABLE IF NOT EXISTS public.sensor_readings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  field_id UUID NOT NULL REFERENCES public.fields(id) ON DELETE CASCADE,
  device_id UUID REFERENCES public.sensor_devices(id) ON DELETE SET NULL,
  temperature_c NUMERIC(5, 2) NOT NULL,
  soil_moisture_pct NUMERIC(5, 2) NOT NULL,
  humidity_pct NUMERIC(5, 2) NOT NULL,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sensor_readings_field_time
  ON public.sensor_readings (field_id, recorded_at DESC);

-- 16. MARKETPLACE LISTINGS (Farm2Fork)
CREATE TABLE IF NOT EXISTS public.marketplace_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  crop_name TEXT NOT NULL,
  variety TEXT,
  category TEXT NOT NULL DEFAULT 'Grains',
  total_quantity NUMERIC(12, 2) NOT NULL CHECK (total_quantity >= 0),
  available_quantity NUMERIC(12, 2) NOT NULL CHECK (available_quantity >= 0),
  price_per_unit NUMERIC(12, 2) NOT NULL CHECK (price_per_unit > 0),
  unit TEXT NOT NULL DEFAULT 'kg',
  state TEXT NOT NULL,
  district TEXT NOT NULL,
  harvest_date DATE,
  description TEXT,
  image_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_listings_active_created
  ON public.marketplace_listings (is_active, created_at DESC);

-- 17. MARKETPLACE ORDERS (Demonstration orders only)
CREATE TABLE IF NOT EXISTS public.marketplace_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  seller_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'rejected', 'preparing', 'ready_for_collection', 'completed', 'cancelled')),
  total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount >= 0),
  buyer_notes TEXT,
  is_demo_order BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 18. MARKETPLACE ORDER ITEMS
CREATE TABLE IF NOT EXISTS public.marketplace_order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.marketplace_orders(id) ON DELETE CASCADE,
  listing_id UUID REFERENCES public.marketplace_listings(id) ON DELETE SET NULL,
  crop_name TEXT NOT NULL,
  quantity NUMERIC(12, 2) NOT NULL CHECK (quantity > 0),
  unit TEXT NOT NULL,
  unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0)
);

-- 19. CART ITEMS
CREATE TABLE IF NOT EXISTS public.cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  listing_id UUID NOT NULL REFERENCES public.marketplace_listings(id) ON DELETE CASCADE,
  quantity NUMERIC(12, 2) NOT NULL CHECK (quantity > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, listing_id)
);

-- 20. MODERATION REPORTS
CREATE TABLE IF NOT EXISTS public.moderation_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (target_type IN ('post', 'message', 'listing', 'user')),
  target_id UUID NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewed', 'resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.regional_communities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farmer_surveys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farmer_crop_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crop_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crop_trend_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agricultural_app_directory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fields ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sensor_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sensor_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_reports ENABLE ROW LEVEL SECURITY;

-- Public-safe view of profiles (excludes phone_private)
CREATE OR REPLACE VIEW public.public_profiles AS
SELECT id, full_name, preferred_language, state, district, block_tehsil, roles, avatar_url, major_crops, is_demo, created_at
FROM public.profiles;

-- PROFILES policies
CREATE POLICY "Users can view own full profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR is_demo = TRUE);

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- REGIONAL COMMUNITIES (Readable by everyone, authenticated users can register new district entry)
CREATE POLICY "Anyone can view communities"
  ON public.regional_communities FOR SELECT USING (TRUE);

CREATE POLICY "Authenticated users can create regional community"
  ON public.regional_communities FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- COMMUNITY MEMBERS
CREATE POLICY "Members visible to authenticated users"
  ON public.community_members FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can join community as themselves"
  ON public.community_members FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can leave community"
  ON public.community_members FOR DELETE
  USING (auth.uid() = user_id);

-- COMMUNITY MESSAGES (Accessible only to authorized community members)
CREATE POLICY "Community members can read messages"
  ON public.community_messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.community_members m
      WHERE m.community_id = community_messages.community_id
        AND m.user_id = auth.uid()
        AND m.is_blocked = FALSE
    )
  );

CREATE POLICY "Community members can send messages"
  ON public.community_messages FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
      SELECT 1 FROM public.community_members m
      WHERE m.community_id = community_messages.community_id
        AND m.user_id = auth.uid()
        AND m.is_blocked = FALSE
    )
  );

-- COMMUNITY POSTS, COMMENTS, LIKES
CREATE POLICY "Posts readable by all"
  ON public.community_posts FOR SELECT USING (TRUE);

CREATE POLICY "Authenticated members can create posts"
  ON public.community_posts FOR INSERT
  WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Authors can update own posts"
  ON public.community_posts FOR UPDATE
  USING (auth.uid() = author_id);

CREATE POLICY "Authors can delete own posts"
  ON public.community_posts FOR DELETE
  USING (auth.uid() = author_id);

CREATE POLICY "Comments readable by all"
  ON public.post_comments FOR SELECT USING (TRUE);

CREATE POLICY "Authenticated users can comment"
  ON public.post_comments FOR INSERT
  WITH CHECK (auth.uid() = author_id);

CREATE POLICY "Likes readable by all"
  ON public.post_likes FOR SELECT USING (TRUE);

CREATE POLICY "Authenticated users can like"
  ON public.post_likes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove own like"
  ON public.post_likes FOR DELETE
  USING (auth.uid() = user_id);

-- FARMER SURVEYS & CROP RECORDS (Never expose private individual land data publicly)
CREATE POLICY "Farmers read own surveys"
  ON public.farmer_surveys FOR SELECT
  USING (auth.uid() = farmer_id);

CREATE POLICY "Farmers insert own surveys"
  ON public.farmer_surveys FOR INSERT
  WITH CHECK (auth.uid() = farmer_id);

CREATE POLICY "Farmers read own crop records"
  ON public.farmer_crop_records FOR SELECT
  USING (auth.uid() = farmer_id);

CREATE POLICY "Farmers insert own crop records"
  ON public.farmer_crop_records FOR INSERT
  WITH CHECK (auth.uid() = farmer_id);

-- CATALOG, TRENDS, GOV DIRECTORY (Public read)
CREATE POLICY "Public read crop catalog"
  ON public.crop_catalog FOR SELECT USING (TRUE);

CREATE POLICY "Public read anonymized trend snapshots"
  ON public.crop_trend_snapshots FOR SELECT USING (TRUE);

CREATE POLICY "Public read gov app directory"
  ON public.agricultural_app_directory FOR SELECT USING (TRUE);

-- FIELD MONITOR (Demo fields public; user fields private to owner)
CREATE POLICY "View demo or own fields"
  ON public.fields FOR SELECT
  USING (is_demo = TRUE OR auth.uid() = owner_id);

CREATE POLICY "Owners manage own fields"
  ON public.fields FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "View demo or own devices"
  ON public.sensor_devices FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.fields f
      WHERE f.id = sensor_devices.field_id AND (f.is_demo = TRUE OR f.owner_id = auth.uid())
    )
  );

CREATE POLICY "View demo or own readings"
  ON public.sensor_readings FOR SELECT
  USING (
    is_demo = TRUE OR EXISTS (
      SELECT 1 FROM public.fields f
      WHERE f.id = sensor_readings.field_id AND f.owner_id = auth.uid()
    )
  );

-- MARKETPLACE LISTINGS
CREATE POLICY "Anyone can view active listings"
  ON public.marketplace_listings FOR SELECT
  USING (is_active = TRUE OR auth.uid() = seller_id);

CREATE POLICY "Farmers create own listings"
  ON public.marketplace_listings FOR INSERT
  WITH CHECK (auth.uid() = seller_id);

CREATE POLICY "Farmers update own listings"
  ON public.marketplace_listings FOR UPDATE
  USING (auth.uid() = seller_id)
  WITH CHECK (auth.uid() = seller_id);

CREATE POLICY "Farmers delete own listings"
  ON public.marketplace_listings FOR DELETE
  USING (auth.uid() = seller_id);

-- MARKETPLACE ORDERS (Buyers see own orders; Sellers see orders for their listings)
CREATE POLICY "Buyers and sellers view relevant orders"
  ON public.marketplace_orders FOR SELECT
  USING (auth.uid() = buyer_id OR auth.uid() = seller_id);

CREATE POLICY "Buyers create own orders"
  ON public.marketplace_orders FOR INSERT
  WITH CHECK (auth.uid() = buyer_id);

CREATE POLICY "Buyers cancel or sellers update order status"
  ON public.marketplace_orders FOR UPDATE
  USING (auth.uid() = buyer_id OR auth.uid() = seller_id);

CREATE POLICY "View order items for own orders"
  ON public.marketplace_order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.marketplace_orders o
      WHERE o.id = marketplace_order_items.order_id
        AND (o.buyer_id = auth.uid() OR o.seller_id = auth.uid())
    )
  );

CREATE POLICY "Buyers insert order items"
  ON public.marketplace_order_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.marketplace_orders o
      WHERE o.id = marketplace_order_items.order_id
        AND o.buyer_id = auth.uid()
    )
  );

-- CART ITEMS
CREATE POLICY "Users manage own cart"
  ON public.cart_items FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- MODERATION REPORTS
CREATE POLICY "Users create moderation reports"
  ON public.moderation_reports FOR INSERT
  WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Users view own reports"
  ON public.moderation_reports FOR SELECT
  USING (auth.uid() = reporter_id);

-- Enable Realtime on community_messages & marketplace_orders
ALTER PUBLICATION supabase_realtime ADD TABLE public.community_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.marketplace_orders;
