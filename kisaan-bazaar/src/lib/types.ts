export type SupportedLang = 'en' | 'hi' | 'pa';
export type UserRole = 'buyer' | 'seller' | 'admin';
export type ProductUnit = 'kg' | 'quintal' | 'tonne' | 'bag' | 'piece';
export type PricingMode = 'fixed' | 'negotiable';
export type OrganicStatus = 'conventional' | 'natural_unverified' | 'certified_with_evidence';
export type AvailabilityStatus = 'in_stock' | 'limited_stock' | 'out_of_stock' | 'seasonal';
export type ListingStatus = 'draft' | 'pending_review' | 'published' | 'paused' | 'rejected' | 'archived';
export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';

export type SellerOrderStatus =
  | 'order_placed'
  | 'payment_pending'
  | 'payment_confirmed'
  | 'accepted_by_farmer'
  | 'preparing'
  | 'ready_for_pickup'
  | 'shipped'
  | 'delivered'
  | 'completed'
  | 'cancelled'
  | 'refund_pending'
  | 'refunded'
  | 'disputed';

export interface CategoryItem {
  id: string;
  slug: string;
  name_en: string;
  name_hi: string;
  name_pa: string;
  description?: string | null;
  display_order: number;
  is_active: boolean;
}

export interface SellerPublicInfo {
  id: string;
  user_id: string;
  farmer_business_name: string;
  profile_photo?: string | null;
  state: string;
  district: string;
  village_city?: string | null;
  short_description?: string | null;
  preferred_language: SupportedLang;
  available_delivery_regions: string[];
  verification_status: VerificationStatus;
  avg_rating: number;
  review_count: number;
}

export interface ProductListing {
  id: string;
  slug: string;
  seller_id: string;
  category_id?: string | null;
  category_slug?: string;
  category_name?: string;
  title: string;
  crop_type: string;
  variety?: string | null;
  description: string;
  quality_grade?: string | null;
  moisture_pct?: number | null;
  harvest_date?: string | null;
  production_year?: number | null;
  organic_status: OrganicStatus;
  organic_evidence_url?: string | null;
  farming_method?: string | null;
  packaging_type?: string | null;
  storage_conditions?: string | null;
  unit: ProductUnit;
  price_per_unit: number;
  min_order_qty: number;
  max_order_qty?: number | null;
  pricing_mode: PricingMode;
  bulk_available: boolean;
  state: string;
  district: string;
  village_city?: string | null;
  pickup_location_label?: string | null;
  delivery_available: boolean;
  availability_status: AvailabilityStatus;
  expected_available_date?: string | null;
  listing_status: ListingStatus;
  available_qty: number;
  images: Array<{ id: string; image_url: string; is_cover: boolean; display_order: number }>;
  seller: SellerPublicInfo;
  is_demo: boolean;
  created_at: string;
}

export interface CartItemEntry {
  product: ProductListing;
  quantity: number;
}

export interface OrderLifecycleEvent {
  id: string;
  status: SellerOrderStatus;
  note?: string | null;
  created_at: string;
}

export interface SellerSubOrder {
  id: string;
  order_id: string;
  buyer_id: string;
  seller_id: string;
  seller_name: string;
  status: SellerOrderStatus;
  subtotal_amount: number;
  delivery_fee: number;
  platform_fee: number;
  total_amount: number;
  buyer_notes?: string | null;
  is_sandbox: boolean;
  created_at: string;
  items: Array<{
    id: string;
    product_id?: string | null;
    product_title: string;
    unit: string;
    quantity: number;
    unit_price: number;
    line_total: number;
  }>;
  history: OrderLifecycleEvent[];
}
