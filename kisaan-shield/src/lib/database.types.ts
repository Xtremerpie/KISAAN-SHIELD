export type UserRole = 'farmer' | 'buyer' | 'moderator' | 'admin';

export interface UserProfile {
  id: string;
  full_name: string;
  preferred_language: 'en' | 'hi' | 'pa';
  state: string;
  district: string;
  block_tehsil?: string | null;
  roles: UserRole[];
  avatar_url?: string | null;
  major_crops?: string[];
  is_demo?: boolean;
  created_at?: string;
}

export interface RegionalCommunity {
  id: string;
  state: string;
  district: string;
  block_tehsil: string;
  display_name: string;
  description?: string | null;
  is_demo: boolean;
}

export interface CommunityPost {
  id: string;
  community_id: string;
  author_id: string;
  author_name: string;
  author_district: string;
  crop_tag?: string | null;
  title?: string | null;
  content: string;
  image_url?: string | null;
  likes_count: number;
  comments_count: number;
  liked_by_me?: boolean;
  is_demo: boolean;
  created_at: string;
}

export interface PostComment {
  id: string;
  post_id: string;
  author_id: string;
  author_name: string;
  content: string;
  created_at: string;
}

export interface CommunityMessage {
  id: string;
  community_id: string;
  sender_id: string;
  sender_name: string;
  content: string;
  is_demo: boolean;
  created_at: string;
}

export interface FarmerCropRecord {
  id: string;
  crop_name: string;
  season: 'Kharif' | 'Rabi' | 'Zaid' | 'Perennial';
  area_value: number;
  area_unit: string;
  standardized_acres: number;
  sowing_month?: string;
  created_at: string;
}

export interface FarmerSurvey {
  id: string;
  farmer_id: string;
  state: string;
  district: string;
  reporting_period: string;
  submitted_at: string;
  next_due_at: string;
  records: FarmerCropRecord[];
  is_demo?: boolean;
}

export interface CropTrendItem {
  crop_name: string;
  total_area_acres: number;
  farmer_count: number;
  area_share_pct: number;
  farmer_share_pct: number;
  popularity_index: number;
  current_rank: number;
  previous_rank: number | null;
  is_demo: boolean;
}

export interface MarketplaceListing {
  id: string;
  seller_id: string;
  seller_name: string;
  crop_name: string;
  variety?: string | null;
  category: string;
  total_quantity: number;
  available_quantity: number;
  price_per_unit: number;
  unit: string;
  state: string;
  district: string;
  harvest_date?: string | null;
  description?: string | null;
  image_url?: string | null;
  is_active: boolean;
  is_demo: boolean;
  created_at: string;
}

export type OrderStatus =
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'preparing'
  | 'ready_for_collection'
  | 'completed'
  | 'cancelled';

export interface MarketplaceOrderItem {
  id: string;
  listing_id?: string | null;
  crop_name: string;
  quantity: number;
  unit: string;
  unit_price: number;
}

export interface MarketplaceOrder {
  id: string;
  buyer_id: string;
  buyer_name?: string;
  seller_id: string;
  seller_name?: string;
  status: OrderStatus;
  total_amount: number;
  buyer_notes?: string | null;
  is_demo_order: boolean;
  created_at: string;
  items: MarketplaceOrderItem[];
}

export interface GovAgriculturalService {
  id: string;
  name: string;
  category: string;
  description: string;
  main_purpose: string;
  official_url: string;
  relevant_problem: string;
  instructions: string;
  verification_status: 'verified' | 'unverified';
  last_verified?: string;
}

export interface SensorReading {
  id: string;
  field_id: string;
  temperature_c: number;
  soil_moisture_pct: number;
  humidity_pct: number;
  light_pct?: number | null;
  is_demo: boolean;
  recorded_at: string;
}

export interface RegisteredSensorDevice {
  id: string;
  field_id: string;
  device_uid: string;
  device_label: string;
  hardware_type: string;
  assigned_field: string;
  status: 'online' | 'offline' | 'demo';
  last_seen_at?: string | null;
}

export interface DemoField {
  id: string;
  name: string;
  crop_name: string;
  location_label: string;
  area_acres: number;
  device_label: string;
  hardware_type: string;
  is_demo: boolean;
}
