import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { DEFAULT_CATEGORIES, SHOWCASE_PRODUCTS, isDemoModeEnabled } from '@/lib/demo-data';
import type { CategoryItem, ProductListing } from '@/lib/types';

export interface ProductQueryFilters {
  search?: string;
  category?: string;
  state?: string;
  district?: string;
  minPrice?: number;
  maxPrice?: number;
  minQty?: number;
  grade?: string;
  organic?: string;
  verifiedOnly?: boolean;
  deliveryOnly?: boolean;
  pricingMode?: string;
  sort?: 'newest' | 'price_asc' | 'price_desc';
  page?: number;
  pageSize?: number;
}

export async function fetchCategories(): Promise<CategoryItem[]> {
  const supabase = createClient();
  if (supabase) {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('is_active', true)
      .order('display_order', { ascending: true });
    if (!error && data && data.length > 0) return data as CategoryItem[];
  }
  return DEFAULT_CATEGORIES;
}

function mapDbRowToProduct(row: Record<string, unknown>): ProductListing {
  const images = ((row.product_images as Array<Record<string, unknown>>) ?? [])
    .map((img) => ({
      id: String(img.id),
      image_url: String(img.image_url),
      is_cover: Boolean(img.is_cover),
      display_order: Number(img.display_order ?? 0),
    }))
    .sort((a, b) => a.display_order - b.display_order);

  const inv = row.product_inventory as { available_qty?: number } | Array<{ available_qty?: number }> | null;
  const availableQty = Array.isArray(inv) ? Number(inv[0]?.available_qty ?? 0) : Number(inv?.available_qty ?? 0);

  const sellerRaw = row.seller_profiles as Record<string, unknown> | null;
  const catRaw = row.categories as Record<string, unknown> | null;

  return {
    id: String(row.id),
    slug: String(row.slug),
    seller_id: String(row.seller_id),
    category_id: (row.category_id as string | null) ?? null,
    category_slug: (catRaw?.slug as string) ?? undefined,
    category_name: (catRaw?.name_en as string) ?? undefined,
    title: String(row.title),
    crop_type: String(row.crop_type),
    variety: (row.variety as string | null) ?? null,
    description: String(row.description),
    quality_grade: (row.quality_grade as string | null) ?? null,
    moisture_pct: row.moisture_pct !== null && row.moisture_pct !== undefined ? Number(row.moisture_pct) : null,
    harvest_date: (row.harvest_date as string | null) ?? null,
    production_year: row.production_year ? Number(row.production_year) : null,
    organic_status: row.organic_status as ProductListing['organic_status'],
    organic_evidence_url: (row.organic_evidence_url as string | null) ?? null,
    farming_method: (row.farming_method as string | null) ?? null,
    packaging_type: (row.packaging_type as string | null) ?? null,
    storage_conditions: (row.storage_conditions as string | null) ?? null,
    unit: row.unit as ProductListing['unit'],
    price_per_unit: Number(row.price_per_unit),
    min_order_qty: Number(row.min_order_qty ?? 1),
    max_order_qty: row.max_order_qty ? Number(row.max_order_qty) : null,
    pricing_mode: row.pricing_mode as ProductListing['pricing_mode'],
    bulk_available: Boolean(row.bulk_available),
    state: String(row.state),
    district: String(row.district),
    village_city: (row.village_city as string | null) ?? null,
    pickup_location_label: (row.pickup_location_label as string | null) ?? null,
    delivery_available: Boolean(row.delivery_available),
    availability_status: row.availability_status as ProductListing['availability_status'],
    expected_available_date: (row.expected_available_date as string | null) ?? null,
    listing_status: row.listing_status as ProductListing['listing_status'],
    available_qty: availableQty,
    images,
    seller: {
      id: String(sellerRaw?.id ?? row.seller_id),
      user_id: String(sellerRaw?.user_id ?? ''),
      farmer_business_name: String(sellerRaw?.farmer_business_name ?? 'Farmer Seller'),
      profile_photo: (sellerRaw?.profile_photo as string | null) ?? null,
      state: String(sellerRaw?.state ?? row.state),
      district: String(sellerRaw?.district ?? row.district),
      village_city: (sellerRaw?.village_city as string | null) ?? null,
      short_description: (sellerRaw?.short_description as string | null) ?? null,
      preferred_language: (sellerRaw?.preferred_language as ProductListing['seller']['preferred_language']) ?? 'en',
      available_delivery_regions: (sellerRaw?.available_delivery_regions as string[]) ?? [],
      verification_status: (sellerRaw?.verification_status as ProductListing['seller']['verification_status']) ?? 'unverified',
      avg_rating: Number(sellerRaw?.avg_rating ?? 0),
      review_count: Number(sellerRaw?.review_count ?? 0),
    },
    is_demo: Boolean(row.is_demo),
    created_at: String(row.created_at),
  };
}

export async function fetchProducts(filters: ProductQueryFilters = {}): Promise<{
  products: ProductListing[];
  total: number;
  isDemoData: boolean;
}> {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = filters.pageSize ?? 12;
  const supabase = createClient();

  if (supabase && isSupabaseConfigured) {
    let query = supabase
      .from('products')
      .select(
        `*, product_images(*), product_inventory(available_qty), seller_profiles(*), categories(slug, name_en)`,
        { count: 'exact' }
      )
      .eq('listing_status', 'published');

    if (filters.search) {
      const q = filters.search.trim();
      query = query.or(
        `title.ilike.%${q}%,crop_type.ilike.%${q}%,variety.ilike.%${q}%,district.ilike.%${q}%,state.ilike.%${q}%`
      );
    }
    if (filters.state && filters.state !== 'All') query = query.eq('state', filters.state);
    if (filters.district && filters.district !== 'All') query = query.eq('district', filters.district);
    if (filters.minPrice !== undefined) query = query.gte('price_per_unit', filters.minPrice);
    if (filters.maxPrice !== undefined) query = query.lte('price_per_unit', filters.maxPrice);
    if (filters.organic && filters.organic !== 'All') query = query.eq('organic_status', filters.organic);
    if (filters.deliveryOnly) query = query.eq('delivery_available', true);
    if (filters.pricingMode && filters.pricingMode !== 'All') query = query.eq('pricing_mode', filters.pricingMode);

    if (filters.sort === 'price_asc') query = query.order('price_per_unit', { ascending: true });
    else if (filters.sort === 'price_desc') query = query.order('price_per_unit', { ascending: false });
    else query = query.order('created_at', { ascending: false });

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    const { data, count, error } = await query.range(isDemoModeEnabled ? 0 : from, isDemoModeEnabled ? 99 : to);

    if (!error && data && data.length > 0) {
      let mapped = data.map((r) => mapDbRowToProduct(r as Record<string, unknown>));
      if (filters.category && filters.category !== 'All') {
        mapped = mapped.filter((p) => p.category_slug === filters.category);
      }
      if (filters.verifiedOnly) {
        mapped = mapped.filter((p) => p.seller.verification_status === 'verified');
      }
      if (filters.minQty !== undefined) {
        mapped = mapped.filter((p) => p.available_qty >= filters.minQty!);
      }
      if (isDemoModeEnabled) {
        let showcase = [...SHOWCASE_PRODUCTS];
        if (filters.search) {
          const q = filters.search.trim().toLowerCase();
          showcase = showcase.filter((p) =>
            [p.title, p.crop_type, p.variety ?? '', p.district, p.state].some((v) => v.toLowerCase().includes(q))
          );
        }
        if (filters.category && filters.category !== 'All') showcase = showcase.filter((p) => p.category_slug === filters.category);
        if (filters.state && filters.state !== 'All') showcase = showcase.filter((p) => p.state === filters.state);
        if (filters.district && filters.district !== 'All') showcase = showcase.filter((p) => p.district === filters.district);
        if (filters.minPrice !== undefined) showcase = showcase.filter((p) => p.price_per_unit >= filters.minPrice!);
        if (filters.maxPrice !== undefined) showcase = showcase.filter((p) => p.price_per_unit <= filters.maxPrice!);
        if (filters.minQty !== undefined) showcase = showcase.filter((p) => p.available_qty >= filters.minQty!);
        if (filters.organic && filters.organic !== 'All') showcase = showcase.filter((p) => p.organic_status === filters.organic);
        if (filters.deliveryOnly) showcase = showcase.filter((p) => p.delivery_available);
        if (filters.verifiedOnly) showcase = showcase.filter((p) => p.seller.verification_status === 'verified');
        if (filters.pricingMode && filters.pricingMode !== 'All') showcase = showcase.filter((p) => p.pricing_mode === filters.pricingMode);
        const combined = [...mapped, ...showcase];
        if (filters.sort === 'price_asc') combined.sort((a, b) => a.price_per_unit - b.price_per_unit);
        else if (filters.sort === 'price_desc') combined.sort((a, b) => b.price_per_unit - a.price_per_unit);
        const total = combined.length;
        const start = (page - 1) * pageSize;
        return { products: combined.slice(start, start + pageSize), total, isDemoData: true };
      }
      return { products: mapped.slice(0, pageSize), total: count ?? mapped.length, isDemoData: false };
    }
  }

  // Strictly development-only demo data when Supabase is unconfigured & demo mode enabled
  if (isDemoModeEnabled) {
    let list = [...SHOWCASE_PRODUCTS];
    if (filters.search) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.crop_type.toLowerCase().includes(q) ||
          (p.variety ?? '').toLowerCase().includes(q) ||
          p.district.toLowerCase().includes(q) ||
          p.state.toLowerCase().includes(q)
      );
    }
    if (filters.category && filters.category !== 'All') {
      list = list.filter((p) => p.category_slug === filters.category);
    }
    if (filters.state && filters.state !== 'All') {
      list = list.filter((p) => p.state === filters.state);
    }
    if (filters.district && filters.district !== 'All') {
      list = list.filter((p) => p.district === filters.district);
    }
    if (filters.minPrice !== undefined) list = list.filter((p) => p.price_per_unit >= filters.minPrice!);
    if (filters.maxPrice !== undefined) list = list.filter((p) => p.price_per_unit <= filters.maxPrice!);
    if (filters.minQty !== undefined) list = list.filter((p) => p.available_qty >= filters.minQty!);
    if (filters.deliveryOnly) list = list.filter((p) => p.delivery_available);
    if (filters.verifiedOnly) list = list.filter((p) => p.seller.verification_status === 'verified');
    if (filters.pricingMode && filters.pricingMode !== 'All') {
      list = list.filter((p) => p.pricing_mode === filters.pricingMode);
    }
    if (filters.sort === 'price_asc') list.sort((a, b) => a.price_per_unit - b.price_per_unit);
    if (filters.sort === 'price_desc') list.sort((a, b) => b.price_per_unit - a.price_per_unit);

    const total = list.length;
    const start = (page - 1) * pageSize;
    return { products: list.slice(start, start + pageSize), total, isDemoData: true };
  }

  return { products: [], total: 0, isDemoData: false };
}

export async function fetchProductBySlug(slug: string): Promise<ProductListing | null> {
  const supabase = createClient();
  if (supabase && isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('products')
      .select(`*, product_images(*), product_inventory(available_qty), seller_profiles(*), categories(slug, name_en)`)
      .eq('slug', slug)
      .maybeSingle();
    if (!error && data) return mapDbRowToProduct(data as Record<string, unknown>);
  }
  if (isDemoModeEnabled) {
    return SHOWCASE_PRODUCTS.find((p) => p.slug === slug) ?? null;
  }
  return null;
}
